const T = window.THREE;

const skies = {
  Rain:     {sky:0x566778, fog:0x6d8292, sun:0xc4d4ee, density:.014, intensity:.69, water:.71},
  Fog:      {sky:0x899eab, fog:0x9cafb6, sun:0xe6e8e3, density:.035, intensity:.76, water:.91},
  Snow:     {sky:0xacbccc, fog:0xbacddd, sun:0xdceeff, density:.023, intensity:.83, water:.88},
  Sandstorm:{sky:0x9d6f45, fog:0xbb8854, sun:0xffcd84, density:.033, intensity:.73, water:.81},
};

const count = 220;
const fraction = (n: number) => n - Math.floor(n);

export class WeatherView {
  group;
  rain;
  drifting;
  fog;
  puddles;
  sky;
  fogColor;
  sunlight;
  dummy;
  puddleStamp = '';
  puddleState;

  constructor(scene) {
    this.group = new T.Group();
    this.group.name = 'Weather effects';
    scene.add(this.group);
    const particles = (vertices: number) => new T.BufferGeometry().setAttribute('position',
      new T.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(T.DynamicDrawUsage));
    this.rain = new T.LineSegments(particles(2 * count), new T.LineBasicMaterial({
      color:0xbcd5eb, transparent:true, opacity:.54, depthWrite:false,
    }));
    this.drifting = new T.Points(particles(count), new T.PointsMaterial({
      color:0xffffff, size:.07, transparent:true, opacity:.8, depthWrite:false,
    }));
    this.fog = new T.Mesh(new T.PlaneGeometry(56, 56), new T.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{time:{value:0}},
      vertexShader:`varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p; uniform float time; void main(){
        float v=.5+.25*sin(p.x*25.+p.y*19.+time*.29)+.25*sin(p.y*36.-p.x*10.+time*.48);
        float edge=1.-smoothstep(.33,.5,length(p-.5));
        gl_FragColor=vec4(.67,.75,.77,v*edge*.28);
      }`,
    }));
    this.puddles = new T.InstancedMesh(new T.CircleGeometry(1, 9), new T.MeshStandardMaterial({
      color:0x415f72, transparent:true, opacity:.55, roughness:.17, depthWrite:false,
    }), 96);
    this.fog.rotation.x = -Math.PI / 2;
    this.dummy = new T.Object3D();
    this.dummy.rotation.x = -Math.PI / 2;
    this.sky = new T.Color();
    this.fogColor = new T.Color();
    this.sunlight = new T.Color();
    for (const effect of [this.rain,this.drifting,this.fog,this.puddles]) effect.frustumCulled = false;
    this.group.add(this.rain,this.drifting,this.fog,this.puddles);
  }

  update(view, state, weather, time, night, enabled) {
    const preset = skies[weather];
    view.scene.background.setHex(night ? 0x536479 : 0x7896a0);
    view.scene.fog.color.setHex(0x64858a);
    view.scene.fog.density = preset?.density ?? .0035;
    view.sun.color.setHex(night ? 0x9ab8df : 0xffe1ae);
    if (preset) {
      const strength = night ? .55 : 1;
      view.scene.background.lerp(this.sky.setHex(preset.sky), strength);
      view.scene.fog.color.lerp(this.fogColor.setHex(preset.fog), strength);
      view.sun.color.lerp(this.sunlight.setHex(preset.sun), strength);
      view.sun.intensity *= preset.intensity;
    }
    for (const mesh of view.waterMeshes) {
      const material = mesh.material;
      material.userData.dryColor ??= material.color.clone();
      material.color.copy(material.userData.dryColor).multiplyScalar(preset?.water ?? 1);
    }
    this.group.visible = !!preset && enabled;
    if (!this.group.visible) return;
    const rain = weather === 'Rain', haze = weather === 'Fog', snow = weather === 'Snow';
    this.rain.visible = this.puddles.visible = rain;
    this.fog.visible = haze;
    this.drifting.visible = !rain && !haze;
    if (haze) {
      this.fog.position.set(view.focus.x,.38,view.focus.z);
      this.fog.material.uniforms.time.value = time;
      return;
    }
    if (rain) this.layPuddles(state,view.focus);
    const particle = rain ? this.rain : this.drifting;
    if (!rain) {
      particle.material.color.setHex(snow ? 0xeaf6ff : 0xd7a36c);
      particle.material.size = snow ? .085 : .065;
      particle.material.opacity = snow ? .88 : .62;
    }
    const positions = particle.geometry.attributes.position;
    const drift = rain ? .9 : snow ? 1.1 : 5.6;
    const fall = rain ? 7.9 : snow ? 1.1 : .55;
    for (let i = 0; i < count; i++) {
      const x = view.focus.x + 38 * (fraction(i*.618+time*drift/38)-.5);
      const z = view.focus.z + 38 * (fraction(i*.414+time*drift/86)-.5);
      const y = 12 * fraction(i*.739-time*fall/12);
      if (rain) {
        positions.setXYZ(i*2,x,y,z);
        positions.setXYZ(i*2+1,x-.13,y+.86,z-.08);
      } else positions.setXYZ(i,x,y,z);
    }
    positions.needsUpdate = true;
  }

  layPuddles(s, focus) {
    const x0 = 4 * Math.floor(focus.x/4), z0 = 4 * Math.floor(focus.z/4);
    const stamp = x0+','+z0+':'+s.navVersion;
    if (this.puddleState === s && this.puddleStamp === stamp) return;
    this.puddleState = s;
    this.puddleStamp = stamp;
    let index = 0;
    for (let z = Math.max(1,z0-15); z < Math.min(s.size-1,z0+16); z++) {
      for (let x = Math.max(1,x0-15); x < Math.min(s.size-1,x0+16); x++) {
        const id = x+','+z, hash = (x*31+z*47+x*z*9) % 29;
        if (index >= 96 || hash > 3 || s.terrain[z*s.size+x] !== 'grass' || s.navgrid[id] || s.roads?.[id]) continue;
        this.dummy.position.set(x,.026,z);
        this.dummy.scale.set(.19+hash*.08,.18+hash*.035,1);
        this.dummy.updateMatrix();
        this.puddles.setMatrixAt(index++,this.dummy.matrix);
      }
    }
    this.puddles.count = index;
    this.puddles.instanceMatrix.needsUpdate = true;
  }
}
