import { Vec } from './core.js';
import { isVillagerRole, isDevoteeRole, isFemaleVillagerRole, isElfMageRole, isEngineerRole } from './roles.js';
import { ITEM, gearForItem } from './items.js';
import { TERRAIN, TERRAIN_DEFS } from './terrain.js';
import { STRUCTURE_DEFS, STRUCTURE, BASE_SQUARE_HALF, BASE_GATE_HALF, palisadeNearestPoint } from './structures.js';

const THREE = window.THREE;

// 6. THREE.JS 2.5D RENDERER
  // ==========================================================================
  class Renderer3D {
    constructor(container, overlayCanvas, world, sfx) {
      this.container = container;
      this.overlay = overlayCanvas;
      this.ctx2d = overlayCanvas.getContext('2d');
      this.world = world;
      this.sfx = sfx;

      this.zoom = 1.05;
      this.camTarget = new THREE.Vector3(0, 0, 0);
      this.followEntityId = null;
      this.selectedEntityId = null;
      this.selectedSmartObjId = null;
      this.gizmos = { vision: false, squad: true, paths: false, slots: true };

      this.entityMeshes = new Map();
      this.smartObjMeshes = new Map();
      this.projectileMeshes = [];
      this.particles = [];
      this.floatingTexts = [];

      this.initScene();
      this.buildTerrain();
      this.initGizmos();
      this.resize();
    }

    initScene() {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0f1520);
      this.scene.fog = new THREE.FogExp2(0x0f1520, 0.008);
      const aspect = this.container.clientWidth / Math.max(1, this.container.clientHeight);
      this.camera = new THREE.OrthographicCamera(-28 * aspect, 28 * aspect, 28, -28, 1, 200);
      this.updateCameraPosition();

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.container.appendChild(this.renderer.domElement);

      this.scene.add(new THREE.HemisphereLight(0x88b4e8, 0x2a241b, 0.78));
      const sun = new THREE.DirectionalLight(0xffdfb0, 1.1);
      sun.position.set(-28, 42, 22); sun.castShadow = true;
      sun.shadow.mapSize.width = 1024; sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.left = -55; sun.shadow.camera.right = 55;
      sun.shadow.camera.top = 55; sun.shadow.camera.bottom = -55;
      this.scene.add(sun);
      this.raycaster = new THREE.Raycaster();
    }

    buildTerrain() {
      if (this.terrainGroup) {
        this.scene.remove(this.terrainGroup);
        this.terrainGroup.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
      }
      const group = new THREE.Group();
      // The ground is exactly the playable square: no fake margin outside it.
      const size = this.world.bounds * 2;
      const segments = this.world.gridSize;
      const geo = new THREE.PlaneGeometry(size, size, segments, segments);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = [];

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const y = this.world.getTerrainHeight(x, z);
        pos.setY(i, y);
        const type = this.world.terrain.typeAt(x, z);
        const color = TERRAIN_DEFS[type]?.color ?? TERRAIN_DEFS[TERRAIN.GRASS].color;
        const c = new THREE.Color(color);
        if (type === TERRAIN.GRASS || type === TERRAIN.FOREST) {
          const shade = Math.min(1, y / 2);
          if (shade > 0.15) c.lerp(new THREE.Color(0x475538), (shade - 0.15) * 0.55);
          c.offsetHSL(0, 0, Math.sin(x * 0.35) * Math.cos(z * 0.35) * 0.03);
        }
        colors.push(c.r, c.g, c.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      this.groundMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
      this.groundMesh.receiveShadow = true;
      group.add(this.groundMesh);

      // No grid overlay: it only ever showed up on flat water and made the
      // playable area look like it had a special zone. The outline below marks
      // the real world boundary instead.

      // Playable-boundary outline that hugs the terrain.
      const b = this.world.bounds;
      const edgePoints = [];
      const steps = 64;
      const edge = (ax, az, bx, bz) => {
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          edgePoints.push(new THREE.Vector3(x, this.world.getTerrainHeight(x, z) + 0.16, z));
        }
      };
      edge(-b, -b, b, -b);
      edge(b, -b, b, b);
      edge(b, b, -b, b);
      edge(-b, b, -b, -b);
      const edgeLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(edgePoints),
        new THREE.LineBasicMaterial({ color: 0x0b1220, transparent: true, opacity: 0.9 })
      );
      group.add(edgeLine);

      this.terrainGroup = group;
      this.terrainRevision = this.world.terrain.revision;
      this.scene.add(group);
    }

    initGizmos() {
      this.gizmoGroup = new THREE.Group();
      this.scene.add(this.gizmoGroup);
      const selGeo = new THREE.RingGeometry(0.95, 1.22, 24);
      selGeo.rotateX(-Math.PI / 2);
      this.selectionRing = new THREE.Mesh(selGeo, new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide }));
      this.selectionRing.visible = false;
      this.scene.add(this.selectionRing);
    }

    updateCameraPosition() {
      const dist = 48;
      this.camera.position.set(this.camTarget.x + dist * 0.65, this.camTarget.y + dist * 0.82, this.camTarget.z + dist * 0.65);
      this.camera.lookAt(this.camTarget);
      this.camera.zoom = this.zoom;
      this.camera.updateProjectionMatrix();
    }

    resize() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const aspect = w / Math.max(1, h);
      this.camera.left = -28 * aspect; this.camera.right = 28 * aspect;
      this.camera.top = 28; this.camera.bottom = -28;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.overlay.width = w; this.overlay.height = h;
    }

    createUnitRig(entity) {
      const group = new THREE.Group();
      const isHuman = entity.faction === 'human';
      const isSheep = entity.faction === 'sheep';
      const isWolf = entity.faction === 'wolf';
      const isDevotee = isDevoteeRole(entity.role);
      const isVillager = isVillagerRole(entity.role);
      const isSpawn = entity.role === 'spawn';
      const isMage = isElfMageRole(entity.role);
      const isBonded = entity.bonded === true && !isDevotee;
      const isBoss = entity.role === 'leader' || entity.role === 'chieftain';
      const isEngineer = isEngineerRole(entity.role);

      if (isSheep) {
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), new THREE.MeshStandardMaterial({ color: entity.role === 'boar' ? 0x79553e : 0xf1f5f9, roughness: 1, transparent: true, opacity: 1 }));
        body.scale.set(1, 0.8, 1.35); body.position.y = 0.6; body.castShadow = true;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 8, 6), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, transparent: true, opacity: 1 }));
        head.position.set(0, 0.72, 0.62); head.castShadow = true;
        const heldMesh = new THREE.Mesh(new THREE.SphereGeometry(0.01, 4, 4), new THREE.MeshBasicMaterial());
        heldMesh.visible = false;
        group.add(body, head, heldMesh);
        group.scale.setScalar(0.95);
        group.userData = { body, head, weapon: null, heldMesh };
        this.scene.add(group);
        return group;
      }
      if (isWolf) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 1.3), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, transparent: true, opacity: 1 }));
        body.position.y = 0.62; body.castShadow = true;
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, transparent: true, opacity: 1 }));
        head.rotation.x = Math.PI / 2; head.position.set(0, 0.82, 0.82); head.castShadow = true;
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.8, 5), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
        tail.rotation.x = -Math.PI / 2.4; tail.position.set(0, 0.78, -0.8);
        const heldMesh = new THREE.Mesh(new THREE.SphereGeometry(0.01, 4, 4), new THREE.MeshBasicMaterial());
        heldMesh.visible = false;
        group.add(body, head, tail, heldMesh);
        group.scale.setScalar(1.0);
        group.userData = { body, head, weapon: null, heldMesh };
        this.scene.add(group);
        return group;
      }

      const scale = isDevotee ? 0.94 : (isMage ? 0.98 : (isBoss ? 1.22 : (isHuman ? (isVillager ? 0.94 : 1.0) : (isSpawn ? 0.6 : 0.84))));
      const humanCol = isDevotee ? 0xffffff
        : isBonded ? 0x9d174d
        : isMage ? 0x7c3aed
        : isVillager ? (isFemaleVillagerRole(entity.role) ? 0xdb2777 : 0xa16207)
        : entity.role === 'medic' ? 0xe2e8f0
        : isBoss ? 0x1d4ed8
        : 0x2563eb;
      const col = isHuman ? humanCol : (isEngineer ? 0xca8a04 : (isSpawn ? 0x86efac : (isBoss ? 0x15803d : 0x22c55e)));

      const body = new THREE.Mesh(
        isHuman ? new THREE.CylinderGeometry(0.32, 0.42, 1.15, 8) : new THREE.ConeGeometry(0.42, 1.0, 7),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.65, metalness: isHuman ? 0.35 : 0.1, transparent: true, opacity: 1 })
      );
      body.position.y = 0.65; body.castShadow = true;
      group.add(body);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(isHuman ? 0.26 : 0.24, 10, 8),
        new THREE.MeshStandardMaterial({ color: isDevotee ? 0xffffff : (isHuman ? 0xf3cfb6 : 0x4ade80), roughness: 0.7, transparent: true, opacity: 1 })
      );
      head.position.y = isHuman ? 1.42 : 1.12; head.castShadow = true;
      group.add(head);

      const extraMeshes = [];
      if (isMage) {
        const earGeo = new THREE.ConeGeometry(0.08, 0.34, 4);
        const earMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.7 });
        for (const side of [-1, 1]) {
          const ear = new THREE.Mesh(earGeo, earMat);
          ear.position.set(side * 0.24, 1.5, 0);
          ear.rotation.z = side * Math.PI / 2.6;
          group.add(ear);
          extraMeshes.push(ear);
        }
      }

      if (entity.equipment?.armor) {
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.52, 0.16),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.4 })
        );
        plate.position.set(0, 0.86, -0.32);
        group.add(plate);
        extraMeshes.push(plate);
      }

      if (entity.equipment?.shield) {
        const shield = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.72, 0.52),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.4, roughness: 0.5 })
        );
        shield.position.set(0.35, 0.78, 0.25);
        group.add(shield);
        extraMeshes.push(shield);
      }

      const weaponItem = entity.equipment?.weapon;
      const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.14), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75 }));
      if (weaponItem === ITEM.SPEAR) {
        weapon.geometry.dispose();
        weapon.geometry = new THREE.CylinderGeometry(0.04, 0.04, 1.55, 6);
        weapon.position.set(0.5, 0.95, -0.2);
        weapon.rotation.z = 0.22;
      } else if (weaponItem === ITEM.BOW) {
        weapon.geometry.dispose();
        weapon.geometry = new THREE.TorusGeometry(0.42, 0.045, 6, 12, Math.PI);
        weapon.material.color.setHex(0x92400e);
        weapon.position.set(0.52, 0.88, -0.2);
        weapon.rotation.y = Math.PI / 2;
      } else if (weaponItem === ITEM.STAFF) {
        weapon.geometry.dispose();
        weapon.geometry = new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6);
        weapon.material.color.setHex(0xc084fc);
        weapon.position.set(0.5, 0.92, -0.2);
        weapon.rotation.z = -0.18;
      } else {
        weapon.position.set(0.5, 0.82, -0.22);
      }
      weapon.visible = Boolean(weaponItem) && !isDevotee;
      group.add(weapon);

      const heldMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0x9ca3af }));
      heldMesh.position.set(0.32, 1.22, 0.28); heldMesh.visible = false;
      group.add(heldMesh);

      group.scale.setScalar(scale);
      group.userData = { body, head, weapon, heldMesh, extraMeshes };
      this.scene.add(group);
      return group;
    }

    createSmartObjectMesh(obj) {
      const group = new THREE.Group();
      group.position.set(obj.pos.x, obj.pos.y, obj.pos.z);
      group.rotation.y = obj.rotation;

      if (obj.type === 'tree') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.8, 7), new THREE.MeshStandardMaterial({ color: 0x5b3a21, roughness: 1 }));
        trunk.position.y = 0.9; trunk.castShadow = true; group.add(trunk);
        const leaves = new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 1 });
        for (let i = 0; i < 3; i++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05 - i * 0.18, 1.5, 8), leaves);
          cone.position.y = 1.7 + i * 0.65; cone.castShadow = true; group.add(cone);
        }
      } else if (obj.type === ITEM.WOOD) {
        const logMat = new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 1 });
        for (let i = 0; i < 3; i++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 7), logMat);
          log.rotation.z = Math.PI / 2; log.position.set(0, 0.18 + i * 0.18, (i - 1) * 0.18);
          log.castShadow = true; group.add(log);
        }
      } else if (obj.buildSite) {
        const frameMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.9 });
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.9, 0.12), frameMat);
          post.position.set(sx * obj.radius * 0.8, 0.95, sz * obj.radius * 0.8);
          group.add(post);
        }
        const progress = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 0.2), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
        progress.position.set(0, 2.05, 0);
        progress.scale.x = 0.01;
        group.add(progress);
        group.userData.progressMesh = progress;
      } else if (obj.type === 'campfire') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.18, 6, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.12;
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.25, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
        flame.position.y = 0.65;
        const light = new THREE.PointLight(0xff7b29, 1.5, 14); light.position.y = 1.6;
        group.add(ring, flame, light);
        group.userData.flame = flame;
      } else if (obj.type === 'tall_grass') {
        const mat = new THREE.MeshStandardMaterial({ color: 0x1e5631 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const b = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 5), mat);
          b.position.set(Math.cos(a) * obj.radius * 0.55, 0.65, Math.sin(a) * obj.radius * 0.55);
          group.add(b);
        }
      } else if (obj.type === 'rocks') {
        const rm = new THREE.MeshStandardMaterial({ color: 0x78716c });
        for (let i = 0; i < 4; i++) {
          const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), rm);
          r.position.set(Math.cos(i * 1.6) * 0.65, 0.25, Math.sin(i * 1.6) * 0.65);
          group.add(r);
        }
      } else if (obj.type === 'totem') {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 3.2, 7), new THREE.MeshStandardMaterial({ color: 0x5c3a21 }));
        pole.position.y = 1.6;
        const aura = new THREE.Mesh(new THREE.RingGeometry(13.6, 14.0, 36), new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
        aura.rotation.x = -Math.PI / 2; aura.position.y = 0.08;
        group.add(pole, aura);
      } else if (obj.type === 'loot') {
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.35 }));
        s.position.y = 0.4; group.add(s);
      } else if (STRUCTURE_DEFS[obj.type]?.mesh.kind === 'palisade') {
        const def = STRUCTURE_DEFS[obj.type];
        const wood = new THREE.MeshStandardMaterial({ color: def.mesh.color, roughness: 0.95 });
        const darkWood = new THREE.MeshStandardMaterial({ color: 0x5b3a21, roughness: 1 });
        const half = BASE_SQUARE_HALF;
        const gateHalf = BASE_GATE_HALF;
        const groundAt = (x, z) => this.world.getTerrainHeight(obj.pos.x + x, obj.pos.z + z) - obj.pos.y;
        const sides = [
          { x0: -half, z0: -half, x1: half, z1: -half, gated: true },
          { x0: half, z0: -half, x1: half, z1: half, gated: false },
          { x0: half, z0: half, x1: -half, z1: half, gated: true },
          { x0: -half, z0: half, x1: -half, z1: -half, gated: false }
        ];
        const postGeo = new THREE.CylinderGeometry(0.16, 0.2, def.mesh.height, 6);
        const gatePostGeo = new THREE.CylinderGeometry(0.24, 0.28, def.mesh.height + 0.8, 6);
        for (const side of sides) {
          const len = Math.hypot(side.x1 - side.x0, side.z1 - side.z0);
          const steps = Math.max(1, Math.round(len / 2.0));
          const points = [];
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            points.push({ x: side.x0 + (side.x1 - side.x0) * t, z: side.z0 + (side.z1 - side.z0) * t });
          }
          const inGate = (p) => side.gated && Math.abs(p.x) < gateHalf;
          for (let i = 0; i < points.length; i++) {
            const p = points[i];
            if (!inGate(p)) {
              const post = new THREE.Mesh(postGeo, wood);
              post.position.set(p.x, groundAt(p.x, p.z) + def.mesh.height * 0.5, p.z);
              post.castShadow = true;
              group.add(post);
            }
            const q = points[i + 1];
            if (!q || inGate(p) || inGate(q)) continue;
            const mx = (p.x + q.x) * 0.5, mz = (p.z + q.z) * 0.5;
            for (const railY of [0.8, 1.6]) {
              const rail = new THREE.Mesh(
                new THREE.BoxGeometry(Math.abs(q.x - p.x) + 0.18, 0.14, Math.abs(q.z - p.z) + 0.18),
                darkWood
              );
              rail.position.set(mx, groundAt(mx, mz) + railY, mz);
              rail.castShadow = true;
              group.add(rail);
            }
          }
          if (side.gated) {
            for (const gx of [-gateHalf, gateHalf]) {
              const gy = groundAt(gx, side.z0);
              const gatePost = new THREE.Mesh(gatePostGeo, darkWood);
              gatePost.position.set(gx, gy + (def.mesh.height + 0.8) * 0.5, side.z0);
              gatePost.castShadow = true;
              group.add(gatePost);
            }
            const lintel = new THREE.Mesh(new THREE.BoxGeometry(gateHalf * 2, 0.2, 0.2), darkWood);
            lintel.position.set(0, groundAt(0, side.z0) + def.mesh.height + 0.7, side.z0);
            group.add(lintel);
            // Gate leaves: the ring reads as sealed unless goblin-kind walks it.
            const leafW = gateHalf;
            const leafH = def.mesh.height * 0.78;
            for (const dir of [-1, 1]) {
              const cx = dir * gateHalf * 0.5;
              const gy = groundAt(cx, side.z0);
              const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.16, leafH, 0.16), wood);
              leaf.position.set(cx, gy + leafH * 0.5 + 0.12, side.z0);
              leaf.castShadow = true;
              group.add(leaf);
              for (const by of [0.35, 0.75]) {
                const brace = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.3, 0.13, 0.22), darkWood);
                brace.position.set(cx, gy + leafH * by + 0.1, side.z0);
                group.add(brace);
              }
              const stile = new THREE.Mesh(new THREE.BoxGeometry(0.14, leafH, 0.22), darkWood);
              stile.position.set(cx + dir * (leafW * 0.5 - 0.24), gy + leafH * 0.5 + 0.12, side.z0);
              group.add(stile);
            }
          }
        }
      } else if (STRUCTURE_DEFS[obj.type]?.mesh.kind === 'wall') {
        const def = STRUCTURE_DEFS[obj.type];
        const mat = new THREE.MeshStandardMaterial({ color: def.mesh.color, roughness: 0.95 });
        const beam = new THREE.Mesh(new THREE.BoxGeometry(def.mesh.width, def.mesh.height, 0.45), mat);
        beam.position.y = def.mesh.height * 0.5; beam.castShadow = true; beam.receiveShadow = true; group.add(beam);
        for (let i = -1; i <= 1; i++) {
          const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, def.mesh.height * 1.05, 0.62), mat);
          brace.position.set(i * def.mesh.width * 0.36, def.mesh.height * 0.5, 0);
          brace.rotation.z = i * 0.12;
          group.add(brace);
        }
      } else if (STRUCTURE_DEFS[obj.type]?.mesh.kind === 'tower') {
        const def = STRUCTURE_DEFS[obj.type];
        const wood = new THREE.MeshStandardMaterial({ color: def.mesh.color, roughness: 0.95 });
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, def.mesh.height, 6), wood);
          leg.position.set(sx * def.mesh.width * 0.38, def.mesh.height * 0.5, sz * def.mesh.width * 0.38);
          leg.castShadow = true; group.add(leg);
        }
        const deck = new THREE.Mesh(new THREE.BoxGeometry(def.mesh.width + 0.4, 0.22, def.mesh.width + 0.4), wood);
        deck.position.y = def.mesh.height * 0.72; deck.castShadow = true; group.add(deck);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(def.mesh.width * 0.85, 1.0, 4), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9 }));
        roof.position.y = def.mesh.height + 0.35; roof.rotation.y = Math.PI / 4; group.add(roof);
      } else if (['hall', 'hut'].includes(STRUCTURE_DEFS[obj.type]?.mesh.kind)) {
        const { kind, width, height, color } = STRUCTURE_DEFS[obj.type].mesh;
        const hall = kind === 'hall';
        const wood = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
        const roofMat = new THREE.MeshStandardMaterial({ color: hall ? 0x6f2825 : 0x615239, roughness: 0.95 });
        const walls = new THREE.Mesh(new THREE.BoxGeometry(width, height, width * 0.73), wood);
        walls.position.y = height / 2;
        const roofHeight = hall ? 1.65 : 0.9;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(width * 0.77, roofHeight, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = height + roofHeight / 2;
        const trim = new THREE.MeshStandardMaterial({ color: 0x32231c, roughness: 1 });
        const door = new THREE.Mesh(new THREE.BoxGeometry(width * 0.23, height * 0.76, 0.14), trim);
        door.position.set(0, height * 0.38, width * 0.37);
        group.add(walls, roof, door);
        if (hall) {
          const banner = new THREE.Mesh(
            new THREE.BoxGeometry(width * 0.13, height * 0.67, 0.08),
            new THREE.MeshStandardMaterial({ color: 0x73994f, roughness: 0.9 })
          );
          for (const side of [-1, 1]) {
            const copy = banner.clone();
            copy.position.set(side * width * 0.31, height * 0.59, width * 0.38);
            group.add(copy);
          }
        }
        walls.castShadow = walls.receiveShadow = roof.castShadow = true;
      } else if (STRUCTURE_DEFS[obj.type]?.mesh.kind === 'farm') {
        const { width, color } = STRUCTURE_DEFS[obj.type].mesh;
        const earth = new THREE.MeshStandardMaterial({ color, roughness: 1 });
        const crops = new THREE.MeshStandardMaterial({ color: 0xa9be55, roughness: 0.94 });
        const plot = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, width), earth);
        plot.position.y = 0.08; plot.receiveShadow = true; group.add(plot);
        for (let row = -2; row <= 2; row++) {
          const plants = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, width * 0.83), crops);
          plants.position.set(row * width / 6, 0.25, 0);
          plants.castShadow = true; group.add(plants);
        }
      } else if (gearForItem(obj.item || obj.type)) {
        const item = obj.item || obj.type;
        const gearColors = { sword: 0xe2e8f0, spear: 0xd6d3d1, bow: 0x92400e, arrow: 0xfbbf24, shield: 0x38bdf8, armor: 0x64748b, staff: 0xc084fc, hammer: 0xa16207, wood: 0x9a6b3f };
        const mat = new THREE.MeshStandardMaterial({ color: gearColors[item] || 0xfde047, metalness: 0.55, roughness: 0.4 });
        const shape = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), mat);
        shape.rotation.z = item === ITEM.BOW || item === ITEM.STAFF ? 0.4 : 0.9;
        shape.position.y = 0.35;
        shape.castShadow = true;
        group.add(shape);
      } else if (obj.type === ITEM.RAW_MEAT) {
        const meat = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.85 }));
        meat.scale.set(1.2, 0.7, 0.9); meat.position.y = 0.34; meat.castShadow = true; group.add(meat);
      } else if (obj.type === 'goblin_den') {
        const mound = new THREE.Mesh(
          new THREE.SphereGeometry(obj.radius, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 1 })
        );
        mound.position.y = 0.02; mound.castShadow = true; mound.receiveShadow = true;
        const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.72, 12), new THREE.MeshBasicMaterial({ color: 0x050505 }));
        mouth.rotation.x = -Math.PI / 2; mouth.position.set(0, 0.36, obj.radius * 0.66);
        const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 5), new THREE.MeshStandardMaterial({ color: 0xd6d3d1 }));
        bone.rotation.z = 0.5; bone.position.set(0.7, 0.9, obj.radius * 0.5);
        group.add(mound, mouth, bone);
      } else if (obj.type === 'prison') {
        const metal = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.45 });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), metal);
          bar.position.set(Math.cos(a) * obj.radius, 1.1, Math.sin(a) * obj.radius);
          bar.castShadow = true;
          group.add(bar);
        }
        const topRing = new THREE.Mesh(new THREE.TorusGeometry(obj.radius, 0.09, 6, 22), metal);
        topRing.rotation.x = Math.PI / 2; topRing.position.y = 2.2;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(obj.radius, obj.radius, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.9 }));
        base.position.y = 0.06;
        group.add(topRing, base);
      }

      if (obj.tags.has('Flammable')) {
        const fireMesh = new THREE.Mesh(new THREE.ConeGeometry(obj.radius * 0.65, 1.8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.85 }));
        fireMesh.position.y = 0.9; fireMesh.visible = false;
        group.add(fireMesh);
        group.userData.fireMesh = fireMesh;
      }
      this.scene.add(group);
      return group;
    }

    screenToGround(clientX, clientY) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObject(this.groundMesh);
      return hits.length > 0 ? hits[0].point : null;
    }

    pickAt(clientX, clientY) {
      const pt = this.screenToGround(clientX, clientY);
      if (!pt) return { entity: null, smartObj: null, pt: null };
      let bestE = null, bestED = 2.0;
      for (const e of this.world.entities) {
        if (!e.alive) continue;
        const d = Math.hypot(e.pos.x - pt.x, e.pos.z - pt.z);
        if (d < bestED) { bestED = d; bestE = e; }
      }
      let bestO = null, bestOD = 2.2;
      for (const o of this.world.smartObjects) {
        if (o.destroyed) continue;
        const d = Math.hypot(o.pos.x - pt.x, o.pos.z - pt.z);
        if (d < bestOD) { bestOD = d; bestO = o; }
      }
      if (bestE && bestO) {
        if (bestOD < bestED) bestE = null;
        else bestO = null;
      }
      return { entity: bestE, smartObj: bestO, pt };
    }

    sync(dt) {
      if (this.world.terrain.revision !== this.terrainRevision) this.buildTerrain();
      const now = performance.now() * 0.001;
      if (this.followEntityId !== null) {
        const t = this.world.getEntityById(this.followEntityId);
        if (t && t.alive) {
          this.camTarget.x = Vec.lerp(this.camTarget.x, t.pos.x, Math.min(1, dt * 6));
          this.camTarget.z = Vec.lerp(this.camTarget.z, t.pos.z, Math.min(1, dt * 6));
        } else this.followEntityId = null;
      }
      this.updateCameraPosition();

      const activeObjIds = new Set();
      for (const obj of this.world.smartObjects) {
        if (obj.destroyed) continue;
        activeObjIds.add(obj.id);
        let mesh = this.smartObjMeshes.get(obj.id);
        if (!mesh) { mesh = this.createSmartObjectMesh(obj); this.smartObjMeshes.set(obj.id, mesh); }
        if (mesh.userData.flame) mesh.userData.flame.scale.setScalar(0.9 + Math.sin(now * 16 + obj.id) * 0.15);
        if (mesh.userData.fireMesh) mesh.userData.fireMesh.visible = obj.isOnFire;
        if (mesh.userData.progressMesh) {
          const ratio = obj.workRequired > 0 ? Vec.clamp(obj.workDone / obj.workRequired, 0, 1) : 0;
          mesh.userData.progressMesh.scale.x = Math.max(0.01, ratio);
        }
      }
      for (const [id, mesh] of this.smartObjMeshes.entries()) {
        if (!activeObjIds.has(id)) { this.scene.remove(mesh); this.smartObjMeshes.delete(id); }
      }

      const activeEntIds = new Set();
      for (const e of this.world.entities) {
        if (!e.alive && e.deathTimer > 3.2) continue;
        activeEntIds.add(e.id);
        const gearKey = `${e.equipment?.weapon || ''}|${e.equipment?.shield || ''}|${e.equipment?.armor || ''}`;
        let mesh = this.entityMeshes.get(e.id);
        if (mesh && (mesh.userData.role !== e.role || mesh.userData.bonded !== e.bonded || mesh.userData.gearKey !== gearKey)) {
          this.scene.remove(mesh);
          this.entityMeshes.delete(e.id);
          mesh = null;
        }
        if (!mesh) {
          mesh = this.createUnitRig(e);
          mesh.userData.role = e.role;
          mesh.userData.bonded = e.bonded;
          mesh.userData.gearKey = gearKey;
          this.entityMeshes.set(e.id, mesh);
        }
        const spd = Math.hypot(e.vel.x, e.vel.z);
        const bob = e.alive && spd > 0.3 ? Math.abs(Math.sin(now * 11 + e.id)) * 0.18 : 0;
        mesh.position.set(e.pos.x, e.pos.y + bob, e.pos.z);
        mesh.rotation.y = -e.facing;
        mesh.rotation.z = e.alive ? 0 : Math.min(Math.PI / 2, e.deathTimer * 4);
        if (mesh.userData.weapon) mesh.userData.weapon.rotation.y = e.attackAnim > 0 ? Math.sin(e.attackAnim * 22) * 1.1 : 0;

        const opacity = e.isStealthed ? 0.36 : (e.alive ? 1.0 : Math.max(0.1, 1 - e.deathTimer / 3.2));
        mesh.userData.body.material.opacity = opacity;
        mesh.userData.head.material.opacity = opacity;
        for (const part of mesh.userData.extraMeshes || []) part.material.opacity = opacity;
        mesh.userData.body.material.emissive.setHex(e.hitFlash > 0 ? 0xaa2222 : (e.onFireTimer > 0 ? 0xb45309 : 0x000000));

        const hm = mesh.userData.heldMesh;
        hm.visible = e.alive && e.heldItem !== 'none';
        if (hm.visible) hm.material.color.setHex(e.heldItem === ITEM.ROCK ? 0x9ca3af : (e.heldItem === ITEM.TORCH ? 0xf97316 : (e.heldItem === ITEM.RAW_MEAT ? 0xbe123c : 0xfbbf24)));
      }
      for (const [id, mesh] of this.entityMeshes.entries()) {
        if (!activeEntIds.has(id)) { this.scene.remove(mesh); this.entityMeshes.delete(id); }
      }

      const sel = this.world.getEntityById(this.selectedEntityId);
      const selObj = this.world.getSmartObjectById(this.selectedSmartObjId);
      this.selectionRing.visible = Boolean((sel && sel.alive) || (selObj && !selObj.destroyed));
      if (sel && sel.alive) {
        this.selectionRing.scale.setScalar(1);
        this.selectionRing.position.set(sel.pos.x, sel.pos.y + 0.12, sel.pos.z);
      } else if (selObj && !selObj.destroyed) {
        this.selectionRing.scale.setScalar(Math.max(0.7, selObj.radius));
        this.selectionRing.position.set(selObj.pos.x, selObj.pos.y + 0.12, selObj.pos.z);
      }

      while (this.projectileMeshes.length < this.world.projectiles.length) {
        const pm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        this.scene.add(pm); this.projectileMeshes.push(pm);
      }
      for (let i = 0; i < this.projectileMeshes.length; i++) {
        const pm = this.projectileMeshes[i], p = this.world.projectiles[i];
        if (!p) { pm.visible = false; continue; }
        pm.visible = true; pm.position.set(p.pos.x, p.pos.y, p.pos.z);
        pm.scale.setScalar(p.type === 'fireball' ? 2.8 : (p.type === 'arcane' ? 1.5 : (p.type === 'torch' ? 1.15 : 0.85)));
        pm.material.color.setHex(p.type === 'fireball' ? 0xff4500 : (p.type === 'arcane' ? 0xa855f7 : (p.type === 'torch' || p.type === 'fire_arrow' ? 0xf97316 : (p.type === 'arrow' ? 0xfbbf24 : 0x9ca3af))));
      }

      while (this.world.vfxEvents.length > 0) {
        const ev = this.world.vfxEvents.shift();
        if (ev.type === 'explosion') {
          this.sfx.playExplosion();
          const ring = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.75 }));
          ring.position.set(ev.pos.x, ev.pos.y + 0.5, ev.pos.z);
          this.scene.add(ring);
          this.particles.push({ mesh: ring, age: 0, maxAge: 0.45, maxScale: ev.radius });
        } else if (ev.type === 'damage_text' || ev.type === 'callout') {
          this.floatingTexts.push({ pos: { ...ev.pos }, text: ev.text, color: ev.color, age: 0, maxAge: 1.05 });
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.age += dt;
        const p = pt.age / pt.maxAge;
        pt.mesh.scale.setScalar(0.5 + p * pt.maxScale);
        pt.mesh.material.opacity = Math.max(0, 0.75 * (1 - p));
        if (pt.age >= pt.maxAge) { this.scene.remove(pt.mesh); this.particles.splice(i, 1); }
      }

      this.renderGizmos();
      this.renderer.render(this.scene, this.camera);
      this.render2DOverlay(dt);
    }

    renderGizmos() {
      while (this.gizmoGroup.children.length > 0) {
        const c = this.gizmoGroup.children.pop();
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      }
      if (this.gizmos.slots) {
        for (const e of this.world.entities) {
          if (!e.alive || e.faction !== 'human') continue;
          if (isVillagerRole(e.role) || isDevoteeRole(e.role)) continue;
          for (let s = 0; s < 3; s++) {
            const sp = e.getMeleeSlotWorldPos(s, true);
            const occ = e.meleeSlots[s] !== null;
            const ring = new THREE.Mesh(
              new THREE.RingGeometry(0.28, 0.42, 12),
              new THREE.MeshBasicMaterial({ color: occ ? 0xef4444 : 0x22c55e, transparent: true, opacity: occ ? 0.85 : 0.45, side: THREE.DoubleSide })
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(sp.x, this.world.getTerrainHeight(sp.x, sp.z) + 0.14, sp.z);
            this.gizmoGroup.add(ring);
          }
        }
      }
      if (this.gizmos.squad) {
        const hLeader = this.world.entities.find(u => u.alive && u.faction === 'human' && u.role === 'leader');
        const gChief = this.world.entities.find(u => u.alive && u.faction === 'goblin' && u.role === 'chieftain');
        const link = (leader, faction, hex) => {
          if (!leader) return;
          const pts = [];
          for (const e of this.world.entities) {
            if (!e.alive || e.faction !== faction || e.id === leader.id || Vec.dist2D(e.pos, leader.pos) > 18) continue;
            pts.push(new THREE.Vector3(e.pos.x, e.pos.y + 0.35, e.pos.z), new THREE.Vector3(leader.pos.x, leader.pos.y + 0.35, leader.pos.z));
          }
          if (pts.length > 0) this.gizmoGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.4 })));
        };
        link(hLeader, 'human', 0x38bdf8);
        link(gChief, 'goblin', 0x34d399);
      }
      if (this.gizmos.vision) {
        for (const e of this.world.entities) {
          if (!e.alive) continue;
          const geo = new THREE.CircleGeometry(e.visionRange * 0.42, 14, -0.55, 1.1);
          geo.rotateX(-Math.PI / 2);
          const coneColor = e.faction === 'human' ? 0x38bdf8 : (e.faction === 'goblin' ? 0x4ade80 : (e.faction === 'sheep' ? 0xe2e8f0 : 0x94a3b8));
          const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: coneColor, transparent: true, opacity: 0.08, side: THREE.DoubleSide }));
          cone.position.set(e.pos.x, e.pos.y + 0.16, e.pos.z); cone.rotation.y = -e.facing;
          this.gizmoGroup.add(cone);
        }
      }
      if (this.gizmos.paths) {
        for (const e of this.world.entities) {
          if (!e.alive || e.path.length === 0) continue;
          const pts = [new THREE.Vector3(e.pos.x, e.pos.y + 0.3, e.pos.z)];
          for (const wp of e.path) pts.push(new THREE.Vector3(wp.x, this.world.getTerrainHeight(wp.x, wp.z) + 0.3, wp.z));
          this.gizmoGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: e.faction === 'human' ? 0x7dd3fc : 0xfbbf24, transparent: true, opacity: 0.65 })));
        }
        const gs = this.world.gridSize;
        for (let gz = 0; gz < gs; gz++) {
          for (let gx = 0; gx < gs; gx++) {
            if (this.world.fireCostGrid[gz * gs + gx] > 2) {
              const wp = this.world.gridToWorld(gx, gz);
              const tile = new THREE.Mesh(
                new THREE.PlaneGeometry(this.world.cellSize * 0.9, this.world.cellSize * 0.9),
                new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
              );
              tile.rotation.x = -Math.PI / 2;
              tile.position.set(wp.x, this.world.getTerrainHeight(wp.x, wp.z) + 0.16, wp.z);
              this.gizmoGroup.add(tile);
            }
          }
        }
      }
    }

    projectToScreen(x, y, z) {
      const v = new THREE.Vector3(x, y, z).project(this.camera);
      return { x: (v.x * 0.5 + 0.5) * this.overlay.width, y: (-v.y * 0.5 + 0.5) * this.overlay.height, visible: v.z < 1 };
    }

    render2DOverlay(dt) {
      const ctx = this.ctx2d;
      ctx.clearRect(0, 0, this.overlay.width, this.overlay.height);
      ctx.textAlign = 'center';

      // Tethers: den captives are leashed to the den, prison captives are caged.
      for (const e of this.world.entities) {
        if (!e.alive || !e.detained) continue;
        const obj = this.world.getSmartObjectById(e.homeSmartObjId);
        if (!obj || !e.captive) continue;
        const a = this.projectToScreen(obj.pos.x, obj.pos.y + 0.7, obj.pos.z);
        const b = this.projectToScreen(e.pos.x, e.pos.y + 0.9, e.pos.z);
        ctx.strokeStyle = obj.hasTag('Prison') ? 'rgba(148,163,184,0.30)' : 'rgba(251,191,36,0.55)';
        ctx.lineWidth = obj.hasTag('Prison') ? 1 : 2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }

      for (const e of this.world.entities) {
        if (!e.alive || !e.captive || e.detained || e.captiveBy == null) continue;
        const escort = this.world.getEntityById(e.captiveBy);
        if (!escort || !escort.alive) continue;
        const a = this.projectToScreen(escort.pos.x, escort.pos.y + 0.85, escort.pos.z);
        const b = this.projectToScreen(e.pos.x, e.pos.y + 0.85, e.pos.z);
        ctx.strokeStyle = 'rgba(251,191,36,0.92)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 4]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('🪢', (a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - 4);
      }

      for (const e of this.world.entities) {
        if (!e.alive) continue;
        const p = this.projectToScreen(e.pos.x, e.pos.y + 2.15, e.pos.z);
        if (!p.visible || p.x < -40 || p.x > this.overlay.width + 40) continue;
        const w = 34, x = p.x - w / 2, y = p.y;
        ctx.font = '11px Inter, sans-serif';
        ctx.fillStyle = e.id === this.selectedEntityId ? '#fde68a' : '#e2e8f0';
        ctx.fillText(e.getActionMeta().icon + (e.isStealthed ? ' (Hidden)' : ''), p.x, y - 5);

        const barColor = e.faction === 'human' ? '#38bdf8' : (e.faction === 'goblin' ? '#4ade80' : (e.faction === 'sheep' ? '#f1f5f9' : '#94a3b8'));
        ctx.fillStyle = 'rgba(0,0,0,0.68)'; ctx.fillRect(x - 1, y - 1, w + 2, 5);
        ctx.fillStyle = barColor;
        ctx.fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), 3);

        ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(x - 1, y + 4, w + 2, 3.5);
        const mp = Math.max(0, e.morale / e.maxMorale);
        ctx.fillStyle = mp < 0.3 ? '#f87171' : '#fbbf24';
        ctx.fillRect(x, y + 4.5, w * mp, 2);
      }

      // Damaged structures show their integrity; full-health ones stay clean.
      for (const obj of this.world.smartObjects) {
        if (obj.destroyed || obj.buildSite || obj.hp >= obj.maxHp || obj.hp <= 0) continue;
        const def = STRUCTURE_DEFS[obj.type];
        if (!def) continue;
        const isRing = obj.type === STRUCTURE.PALISADE;
        const anchor = isRing ? palisadeNearestPoint(obj.pos, this.camTarget) : obj.pos;
        const gy = this.world.getTerrainHeight(anchor.x, anchor.z);
        const p = this.projectToScreen(anchor.x, gy + def.mesh.height + 0.5, anchor.z);
        if (!p.visible) continue;
        const ratio = Math.max(0, obj.hp / obj.maxHp);
        const w = isRing ? 74 : 48, x = p.x - w / 2, y = p.y;
        ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x - 1, y - 1, w + 2, 6);
        ctx.fillStyle = ratio > 0.6 ? '#a3e635' : (ratio > 0.3 ? '#fbbf24' : '#f87171');
        ctx.fillRect(x, y, w * ratio, 4);
        ctx.font = '10px Inter, sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`${Math.ceil(obj.hp)}/${obj.maxHp}`, p.x, y - 4);
      }

      ctx.font = 'bold 12px JetBrains Mono, monospace';
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i]; ft.age += dt; ft.pos.y += dt * 1.5;
        const p = this.projectToScreen(ft.pos.x, ft.pos.y, ft.pos.z);
        ctx.globalAlpha = Math.max(0, 1 - ft.age / ft.maxAge);
        ctx.fillStyle = '#000'; ctx.fillText(ft.text, p.x + 1, p.y + 1);
        ctx.fillStyle = ft.color; ctx.fillText(ft.text, p.x, p.y);
        if (ft.age >= ft.maxAge) this.floatingTexts.splice(i, 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  // ==========================================================================

export { Renderer3D };
