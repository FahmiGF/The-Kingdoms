const T = window.THREE;
const pieces = 7;
const dustPerTile = 10;
const collapseSeconds = .72;

export class RubbleView {
  scene;
  rock;
  debrisMaterial;
  dust;
  debris;
  source;
  version;
  visibleCells;
  rows = [];
  capacity = 0;
  settling = false;
  dummy;
  color;
  dustCapacity = 180;

  constructor(scene, rock) {
    this.scene = scene;
    this.rock = rock;
    this.debrisMaterial = new T.MeshStandardMaterial({color:0xffffff,roughness:.91});
    this.dummy = new T.Object3D();
    this.color = new T.Color();
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(
      new Float32Array(this.dustCapacity * 3),3).setUsage(T.DynamicDrawUsage));
    geometry.setDrawRange(0,0);
    this.dust = new T.Points(geometry,new T.PointsMaterial({
      color:0xd0ba96,size:.13,transparent:true,opacity:.53,depthWrite:false,
    }));
    this.dust.frustumCulled = false;
    scene.add(this.dust);
  }

  render(state, visibleCells, effects) {
    const changed = state !== this.source || state.rubbleVersion !== this.version;
    if (changed) {
      this.source = state;
      this.version = state.rubbleVersion;
      this.rows = Object.values(state.rubble || {});
    }
    if (!changed && !this.settling && this.visibleCells === visibleCells) return;
    this.visibleCells = visibleCells;
    const needed = this.rows.length * pieces;
    if (needed > this.capacity) {
      this.capacity = 2 ** Math.ceil(Math.log2(needed));
      if (this.debris) {
        this.scene.remove(this.debris);
        this.debris.dispose();
      }
      this.debris = new T.InstancedMesh(this.rock,this.debrisMaterial,this.capacity);
      this.debris.castShadow = this.debris.receiveShadow = true;
      this.debris.frustumCulled = false;
      this.debris.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.scene.add(this.debris);
    }
    let rockIndex=0, dustIndex=0;
    const particles = this.dust.geometry.attributes.position;
    this.settling = false;
    for (const tile of this.rows) {
      if (visibleCells && !visibleCells[tile.z * state.size + tile.x]) continue;
      const phase = Math.min(1,Math.max(0,(state.time-tile.at)/collapseSeconds));
      if (phase < 1) this.settling = true;
      const material = tile.wall === 'Wooden Wall' ? 0x806348 : tile.wall.includes('Concrete') ? 0x98948b : 0x847c6c;
      for (let i=0; i<pieces; i++) {
        const angle=i*2.4+tile.x*.1+tile.z*.12;
        const radius=(i?(.15+i*.039):.03)*(.6+.4*phase);
        this.dummy.position.set(tile.x+Math.cos(angle)*radius,.075+(1-phase)**2*(.53+i*.10),tile.z+Math.sin(angle)*radius);
        this.dummy.rotation.set(.13*i+phase*.54,angle,phase*.28*i);
        this.dummy.scale.set(.115+(i%3)*.044,.073+i*.009,.14+(i%2)*.05);
        this.dummy.updateMatrix();
        this.debris.setMatrixAt(rockIndex,this.dummy.matrix);
        this.color.setHex(material).multiplyScalar(.86+(i%5)*.068);
        this.debris.setColorAt(rockIndex++,this.color);
      }
      if (effects && phase<1) {
        for(let i=0;i<dustPerTile&&dustIndex<this.dustCapacity;i++){
          const angle=i*2.17+tile.x;
          const radius=.12+.56*phase+(i%3)*.08;
          particles.setXYZ(dustIndex++,tile.x+Math.cos(angle)*radius,.12+phase*(.45+(i%4)*.13),tile.z+Math.sin(angle)*radius);
        }
      }
    }
    if (this.debris) {
      this.debris.count=rockIndex;
      this.debris.instanceMatrix.needsUpdate=true;
      if (this.debris.instanceColor) this.debris.instanceColor.needsUpdate=true;
    }
    this.dust.geometry.setDrawRange(0,dustIndex);
    particles.needsUpdate=true;
  }
}
