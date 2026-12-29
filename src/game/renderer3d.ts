import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  BiomeTheme,
  BossShieldState,
  DelayedBomb,
  JobDef,
  LootDrop,
  MapDef,
  MonsterEntity,
  Particle,
  PlayerState,
  Projectile,
  SlashEffect,
} from './types';
import type { AmbientMote, PetVisualState } from './renderer';
import {
  buildBounceMushroom3D,
  buildDelayedBomb3D,
  buildExplosiveBarrel3D,
  buildHero3D,
  buildLootDrop3D,
  buildMonster3D,
  buildNpc3D,
  buildPet3D,
  buildPortal3D,
  buildProp3D,
  disposeObject3D,
  disposeSharedTextures,
  getSharedTextures,
  WORLD_UNIT,
  type ArticulatedHero3D,
  type ArticulatedMonster3D,
} from './models3d';

export interface Render3DInput {
  viewW: number;
  viewH: number;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  biome: BiomeTheme;
  map: MapDef;
  player: PlayerState;
  job: JobDef;
  pet: PetVisualState | null;
  monsters: MonsterEntity[];
  bossShield: BossShieldState | null;
  projectiles: Projectile[];
  slashes: SlashEffect[];
  drops: LootDrop[];
  particles: Particle[];
  ambient: AmbientMote[];
  delayedBombs: DelayedBomb[];
  zoomScale: number;
}

const _projVec = new THREE.Vector3();
const _whiteColor = new THREE.Color(0xffffff);
const _warmFlash = new THREE.Color(0xfef08a);

export function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class Chibi3DRenderer {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private envRT: THREE.WebGLRenderTarget;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private skyMesh: THREE.Mesh;
  private skyUniforms: { uTop: { value: THREE.Color }; uMid: { value: THREE.Color }; uBottom: { value: THREE.Color } };

  private mapGroup: THREE.Group;
  private cloudsGroup: THREE.Group;
  private actorGroup: THREE.Group;
  private fxGroup: THREE.Group;
  private shieldGroup: THREE.Group;

  private builtMapId = '';
  private builtBiomeId = '';
  private builtJobKey = '';
  private builtPetKey = '';

  private movingPlatMeshes = new Map<string, THREE.Object3D>();
  private bounceMeshes = new Map<string, THREE.Group>();
  private barrelMeshes = new Map<number, THREE.Group>();
  private portalRefs: Array<{ ring: THREE.Mesh; core: THREE.Mesh }> = [];
  private npcGroups: THREE.Group[] = [];
  private windRings: Array<{ mesh: THREE.Mesh; baseY: number; h: number; phase: number }> = [];
  private telegraphGroup: THREE.Group;
  private telegraphPool: THREE.Mesh[] = [];
  private contextLost = false;
  private boundCtxLost: (e: Event) => void;
  private boundCtxRestored: () => void;

  private heroRig: ArticulatedHero3D | null = null;
  private petMesh: THREE.Group | null = null;
  private monsterRigs = new Map<number, ArticulatedMonster3D>();
  private dropMeshes = new Map<number, THREE.Group>();
  private bombMeshes = new Map<number, THREE.Group>();
  private projMeshes = new Map<number, THREE.Object3D>();
  private slashGroups: Array<{ group: THREE.Group; kind: string }> = [];

  private particleInst: THREE.InstancedMesh;
  private ambientInst: THREE.InstancedMesh;
  private dummyObj = new THREE.Object3D();
  private tempColor = new THREE.Color();

  private shieldDome: THREE.Mesh;
  private shieldRingA: THREE.Mesh;
  private shieldRingB: THREE.Mesh;
  private orbMeshes: THREE.Group[] = [];

  private viewW = 1280;
  private viewH = 720;
  private mapHeightPx = 720;
  private maxAniso = 4;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.boundCtxLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.boundCtxRestored = () => {
      this.contextLost = false;
      this.builtMapId = '';
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundCtxLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.boundCtxRestored);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xdbeafe, 24, 68);

    // Zero-dependency studio PMREM environment reflection for rich PBR metallic/crystal highlights
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.5, 160);

    // Balanced 3-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x6b4f3a, 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.keyLight.position.set(10, 16, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 48;
    const d = 16;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.72);
    this.rimLight.position.set(-10, 8, -12);
    this.scene.add(this.rimLight);

    // Procedural Sky Dome Shader
    this.skyUniforms = {
      uTop: { value: new THREE.Color('#3b82f6') },
      uMid: { value: new THREE.Color('#93c5fd') },
      uBottom: { value: new THREE.Color('#fef3c7') },
    };
    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(95, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uBottom;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            vec3 col = h >= 0.0
              ? mix(uMid, uTop, pow(clamp(h * 1.4, 0.0, 1.0), 0.75))
              : mix(uMid, uBottom, clamp(-h * 2.2, 0.0, 1.0));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    );
    this.scene.add(this.skyMesh);

    this.mapGroup = new THREE.Group();
    this.cloudsGroup = new THREE.Group();
    this.actorGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.shieldGroup = new THREE.Group();
    this.telegraphGroup = new THREE.Group();
    this.scene.add(this.cloudsGroup, this.mapGroup, this.actorGroup, this.fxGroup, this.shieldGroup, this.telegraphGroup);

    // Shared InstancedMesh for burst particles (zero draw-call overhead)
    this.particleInst = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      180,
    );
    this.particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInst.frustumCulled = false;
    this.particleInst.count = 0;
    this.scene.add(this.particleInst);

    this.ambientInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.08, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }),
      64,
    );
    this.ambientInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ambientInst.frustumCulled = false;
    this.ambientInst.count = 0;
    this.scene.add(this.ambientInst);

    // Boss Shield 3D dome & rotating astrolabe rings
    this.shieldDome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 16),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.shieldRingA = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.04, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
    );
    this.shieldRingB = new THREE.Mesh(
      new THREE.TorusGeometry(1.26, 0.03, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    );
    this.shieldGroup.add(this.shieldDome, this.shieldRingA, this.shieldRingB);
    this.shieldGroup.visible = false;

    this.resize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  }

  public isSoftwareMode(): boolean {
    return this.isSoftwareGl;
  }

  public setVisible(visible: boolean): void {
    this.renderer.domElement.style.display = visible ? 'block' : 'none';
  }

  public resize(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    this.camera.aspect = this.viewW / this.viewH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.viewW, this.viewH, false);
  }

  /** Convert logical 2D world coords (px) into Three.js world meters. */
  private wx(px: number): number {
    return px * WORLD_UNIT;
  }

  private wy(py: number): number {
    return (this.mapHeightPx - py) * WORLD_UNIT;
  }

  /** Project logical 2D world coords (px) onto crisp 2D canvas overlay pixels. */
  public projectToScreen(px: number, py: number, zOffset = 0): { x: number; y: number } {
    _projVec.set(this.wx(px), this.wy(py), zOffset);
    _projVec.project(this.camera);
    if (_projVec.z < -1 || _projVec.z > 1) {
      return { x: -9999, y: -9999 };
    }
    return {
      x: (_projVec.x * 0.5 + 0.5) * this.viewW,
      y: (-_projVec.y * 0.5 + 0.5) * this.viewH,
    };
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      const child = g.children[0];
      g.remove(child);
      disposeObject3D(child);
    }
  }

  private rebuildMap(map: MapDef, biome: BiomeTheme): void {
    this.clearGroup(this.mapGroup);
    this.clearGroup(this.cloudsGroup);
    this.movingPlatMeshes.clear();
    this.bounceMeshes.clear();
    this.barrelMeshes.clear();
    this.portalRefs = [];
    this.npcGroups = [];
    this.windRings = [];
    // Clear stale transient entity meshes on stage transition
    for (const rig of this.monsterRigs.values()) {
      this.actorGroup.remove(rig.root);
      disposeObject3D(rig.root);
    }
    this.monsterRigs.clear();
    for (const dm of this.dropMeshes.values()) {
      this.fxGroup.remove(dm);
      disposeObject3D(dm);
    }
    this.dropMeshes.clear();
    for (const bm of this.bombMeshes.values()) {
      this.fxGroup.remove(bm);
      disposeObject3D(bm);
    }
    this.bombMeshes.clear();
    for (const pm of this.projMeshes.values()) {
      this.fxGroup.remove(pm);
      disposeObject3D(pm);
    }
    this.projMeshes.clear();
    this.mapHeightPx = map.height;

    const tex = getSharedTextures(this.maxAniso);

    // Biome sky gradient & fog
    this.skyUniforms.uTop.value.set(biome.skyTop);
    this.skyUniforms.uMid.value.set(biome.skyMid);
    this.skyUniforms.uBottom.value.set(biome.skyBottom);
    this.scene.fog = new THREE.Fog(new THREE.Color(biome.skyMid), 26, 78);
    this.hemiLight.color.set(biome.skyMid);
    this.hemiLight.groundColor.set(biome.groundFill);

    // 3D Low-Poly Fluffy Clouds & Far Diorama Mountains (natural outdoor horizon!)
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 });
    const mapW3 = map.width * WORLD_UNIT;
    for (let i = 0; i < 12; i++) {
      const cg = new THREE.Group();
      const bx = (i / 12) * (mapW3 + 18) - 9;
      const by = 8.5 + (i % 3) * 2.2;
      const bz = -14 - (i % 4) * 3.5;
      [
        [0, 0, 0, 1.3],
        [-1.0, -0.25, 0.2, 0.95],
        [1.05, -0.2, -0.15, 1.0],
      ].forEach(([x, y, z, r]) => {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
        puff.position.set(x, y, z);
        puff.scale.set(1.2, 0.72, 0.85);
        cg.add(puff);
      });
      cg.position.set(bx, by, bz);
      cg.userData.baseX = bx;
      cg.userData.baseY = by;
      this.cloudsGroup.add(cg);
    }

    const farMtnMat = new THREE.MeshStandardMaterial({ color: biome.farHillColor, roughness: 0.92 });
    const midMtnMat = new THREE.MeshStandardMaterial({ color: biome.midHillColor, roughness: 0.88 });
    const baseLineY = this.wy(map.groundY + 120);
    for (let x = -14; x < mapW3 + 18; x += 7.5) {
      const hFar = 7 + Math.abs(Math.sin(x * 0.22)) * 8;
      const coneFar = new THREE.Mesh(new THREE.ConeGeometry(6.5, hFar, 6), farMtnMat);
      coneFar.position.set(x, baseLineY + hFar * 0.45, -22 - (Math.abs(Math.sin(x)) * 6));
      this.mapGroup.add(coneFar);

      const hMid = 4 + Math.abs(Math.cos(x * 0.31)) * 5;
      const coneMid = new THREE.Mesh(new THREE.ConeGeometry(4.2, hMid, 6), midMtnMat);
      coneMid.position.set(x + 2.5, baseLineY + hMid * 0.4, -10.5);
      this.mapGroup.add(coneMid);
    }

    // 3D Platforms with depth, masonry relief, turf overhangs, and tapered island bellies
    for (const plat of map.platforms) {
      const pw = Math.max(0.8, plat.w * WORLD_UNIT);
      const ph = Math.max(0.32, plat.h * WORLD_UNIT);
      const isGround = plat.style === 'ground' || !plat.oneWay;
      const isMoving = Boolean(plat.moveAxis);
      const depth = isGround ? 5.6 : 2.6;

      const pg = new THREE.Group();
      const centerX = this.wx(plat.x + plat.w * 0.5);
      const topY = this.wy(plat.y);
      pg.position.set(centerX, topY, 0);

      if (isGround) {
        const bodyH = 4.6;
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(pw, bodyH, depth),
          new THREE.MeshStandardMaterial({
            color: biome.groundFill,
            map: tex.stone,
            roughness: 0.88,
          }),
        );
        body.position.y = -bodyH * 0.5 - 0.14;
        body.receiveShadow = true;
        pg.add(body);

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(pw + 0.18, 0.32, depth + 0.22),
          new THREE.MeshStandardMaterial({
            color: biome.groundCap,
            map: tex.turf,
            roughness: 0.78,
          }),
        );
        cap.position.y = -0.06;
        cap.receiveShadow = true;
        pg.add(cap);
      } else {
        // Floating diorama island platform
        const hull = new THREE.Mesh(
          new THREE.BoxGeometry(pw, ph + 0.25, depth),
          new THREE.MeshStandardMaterial({
            color: isMoving ? 0x334155 : biome.platformFill,
            map: isMoving ? undefined : tex.stone,
            roughness: isMoving ? 0.42 : 0.85,
            metalness: isMoving ? 0.5 : 0.05,
          }),
        );
        hull.position.y = -(ph + 0.25) * 0.5 - 0.08;
        hull.castShadow = true;
        hull.receiveShadow = true;
        pg.add(hull);

        if (!isMoving) {
          // Tapered rock belly underneath floating platform
          const belly = new THREE.Mesh(
            new THREE.CylinderGeometry(Math.min(pw * 0.48, 4), 0.35, 0.85, 6),
            new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.92 }),
          );
          belly.scale.set(Math.max(1, pw / Math.min(pw * 0.96, 8)), 1, 0.45);
          belly.position.y = -ph - 0.7;
          pg.add(belly);
        } else {
          // Levitation cyan crystal under moving platform
          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.28, 0),
            new THREE.MeshStandardMaterial({
              color: 0x7dd3fc,
              emissive: 0x38bdf8,
              emissiveIntensity: 1.2,
              roughness: 0.12,
            }),
          );
          crystal.position.y = -ph - 0.48;
          pg.add(crystal);
        }

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(pw + 0.2, 0.22, depth + 0.22),
          new THREE.MeshStandardMaterial({
            color: isMoving ? 0x0ea5e9 : biome.platformCap,
            map: isMoving ? undefined : tex.turf,
            roughness: isMoving ? 0.35 : 0.76,
          }),
        );
        cap.position.y = -0.02;
        cap.receiveShadow = true;
        pg.add(cap);
      }

      this.mapGroup.add(pg);
      if (isMoving) this.movingPlatMeshes.set(plat.id, pg);
    }

    // 3D Ladders & Braided Ropes
    const ropeMat = new THREE.MeshStandardMaterial({ color: biome.ropeColor, roughness: 0.82 });
    const knotMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
    for (const lad of map.ladders) {
      const h3 = Math.max(0.4, (lad.yBottom - lad.yTop) * WORLD_UNIT);
      const midY = this.wy((lad.yTop + lad.yBottom) * 0.5);
      const lx = this.wx(lad.x);
      if (lad.kind === 'rope') {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h3, 8), ropeMat);
        rope.position.set(lx, midY, 0.18);
        this.mapGroup.add(rope);
        for (let y = lad.yTop + 34; y < lad.yBottom - 16; y += 38) {
          const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), knotMat);
          knot.position.set(lx, this.wy(y), 0.18);
          this.mapGroup.add(knot);
        }
      } else {
        for (const side of [-0.26, 0.26]) {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h3, 8), ropeMat);
          rail.position.set(lx + side, midY, 0.18);
          this.mapGroup.add(rail);
        }
        for (let y = lad.yTop + 18; y < lad.yBottom - 10; y += 26) {
          const rung = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.09), knotMat);
          rung.position.set(lx, this.wy(y), 0.18);
          this.mapGroup.add(rung);
        }
      }
    }

    // Scenery 3D Props (pushed slightly behind actors at z = -0.95 for crisp depth separation!)
    for (const prop of map.props) {
      const pm = buildProp3D(prop, biome.groundCap);
      pm.position.set(this.wx(prop.x), this.wy(prop.y), prop.kind === 'flower' || prop.kind === 'bush' ? -0.68 : -1.02);
      this.mapGroup.add(pm);
    }

    // Bouncy 3D Mushrooms
    if (map.bouncePads) {
      for (const bp of map.bouncePads) {
        const m = buildBounceMushroom3D();
        m.position.set(this.wx(bp.x), this.wy(bp.y), 0);
        this.mapGroup.add(m);
        this.bounceMeshes.set(bp.id, m);
      }
    }

    // Explosive 3D Barrels
    if (map.barrels) {
      for (const barrel of map.barrels) {
        const b = buildExplosiveBarrel3D();
        b.position.set(this.wx(barrel.x), this.wy(barrel.y), 0);
        this.mapGroup.add(b);
        this.barrelMeshes.set(barrel.id, b);
      }
    }

    // Glowing 3D Portal Gates
    for (const pt of map.portals) {
      const ref = buildPortal3D(pt.color);
      ref.group.position.set(this.wx(pt.x), this.wy(pt.y), -0.2);
      this.mapGroup.add(ref.group);
      this.portalRefs.push({ ring: ref.ring, core: ref.core });
    }

    // Town 3D NPCs
    for (const npc of map.npcs) {
      const ng = buildNpc3D(npc);
      ng.position.set(this.wx(npc.x), this.wy(npc.y), -0.1);
      this.mapGroup.add(ng);
      this.npcGroups.push(ng);
    }

    // 3D Wind Updraft Zones (Jump Quest!)
    if (map.windZones) {
      for (const wz of map.windZones) {
        const w3 = wz.w * WORLD_UNIT;
        const h3 = wz.h * WORLD_UNIT;
        const cx = this.wx(wz.x + wz.w * 0.5);
        const botY = this.wy(wz.y + wz.h);
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(w3 * 0.48, w3 * 0.52, h3, 14, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x5eead4,
            transparent: true,
            opacity: 0.14,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        col.position.set(cx, botY + h3 * 0.5, 0);
        this.mapGroup.add(col);
        for (let r = 0; r < 3; r++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(w3 * 0.42, 0.04, 6, 18),
            new THREE.MeshBasicMaterial({ color: 0xccfbf1, transparent: true, opacity: 0.65, depthWrite: false }),
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(cx, botY + (r / 3) * h3, 0);
          this.mapGroup.add(ring);
          this.windRings.push({ mesh: ring, baseY: botY, h: h3, phase: r / 3 });
        }
      }
    }

    this.builtMapId = map.id;
    this.builtBiomeId = biome.id;
  }

  public render(d: Render3DInput): void {
    if (this.contextLost) return;
    const {
      viewW, viewH, camX, camY, shakeX, shakeY, time, biome, map,
      player, job, pet, monsters, bossShield, projectiles, slashes,
      drops, particles, ambient, delayedBombs, zoomScale,
    } = d;

    if (viewW !== this.viewW || viewH !== this.viewH) {
      this.resize(viewW, viewH);
    }

    if (this.builtMapId !== map.id || this.builtBiomeId !== biome.id) {
      this.rebuildMap(map, biome);
    }

    // Update hero rig if job changed
    const jobKey = job.id;
    if (this.builtJobKey !== jobKey || !this.heroRig) {
      if (this.heroRig) {
        this.actorGroup.remove(this.heroRig.root);
        disposeObject3D(this.heroRig.root);
      }
      this.heroRig = buildHero3D(job.id, job.primaryColor, job.secondaryColor, job.accentColor);
      this.actorGroup.add(this.heroRig.root);
      this.builtJobKey = jobKey;
    }

    // Update pet mesh if changed
    const petKey = pet ? `${pet.kind}-${pet.primaryColor}` : 'none';
    if (this.builtPetKey !== petKey) {
      if (this.petMesh) {
        this.actorGroup.remove(this.petMesh);
        disposeObject3D(this.petMesh);
      }
      this.petMesh = pet ? buildPet3D(pet.primaryColor, pet.accentColor) : null;
      if (this.petMesh) this.actorGroup.add(this.petMesh);
      this.builtPetKey = petKey;
    }

    // Compute camera position matching logical 2D camera viewport + subtle diorama elevation angle
    const centerPxX = camX + viewW * 0.5 + shakeX;
    const centerPxY = camY + viewH * 0.5 + shakeY;
    const targetX = this.wx(centerPxX);
    const targetY = this.wy(centerPxY) + 0.1;
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const desiredHalfH = (viewH * 0.5 * WORLD_UNIT) / Math.max(0.75, zoomScale);
    const dist = desiredHalfH / Math.tan(fovRad * 0.5);

    this.camera.position.set(targetX, targetY + 1.55, dist);
    this.camera.lookAt(targetX, targetY - 0.15, 0);
    this.skyMesh.position.set(targetX, targetY, 0);

    // Follow player tightly with crisp shadow frustum
    this.keyLight.position.set(targetX + 8, targetY + 15, 13);
    this.keyLight.target.position.set(targetX, targetY - 1.2, 0);

    // Animate moving platforms
    for (const plat of map.platforms) {
      const m = this.movingPlatMeshes.get(plat.id);
      if (m) {
        m.position.set(this.wx(plat.x + plat.w * 0.5), this.wy(plat.y), 0);
      }
    }

    // Animate portals & clouds & NPCs
    this.portalRefs.forEach((p, i) => {
      p.ring.rotation.z = time * 1.4 + i;
      const sc = 0.94 + Math.sin(time * 3.5 + i) * 0.06;
      p.core.scale.setScalar(sc);
    });
    this.cloudsGroup.children.forEach((c, i) => {
      const bx = typeof c.userData.baseX === 'number' ? c.userData.baseX : c.position.x;
      const by = typeof c.userData.baseY === 'number' ? c.userData.baseY : c.position.y;
      c.position.x = bx + Math.sin(time * 0.22 + i * 1.3) * 1.1;
      c.position.y = by + Math.cos(time * 0.45 + i * 1.7) * 0.28;
    });
    for (const wr of this.windRings) {
      const prog = (time * 1.1 + wr.phase) % 1;
      wr.mesh.position.y = wr.baseY + prog * wr.h;
      (wr.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(prog * Math.PI) * 0.65;
    }
    this.npcGroups.forEach((ng, i) => {
      ng.scale.y = 1 + Math.sin(time * 2.6 + i) * 0.035;
    });

    // Animate bounce mushrooms
    if (map.bouncePads) {
      for (const bp of map.bouncePads) {
        const bm = this.bounceMeshes.get(bp.id);
        if (bm) {
          const sq = bp.bounceAnim > 0 ? Math.sin(bp.bounceAnim * Math.PI * 3) * 0.28 : 0;
          bm.scale.set(1 + sq, 1 - sq, 1 + sq);
        }
      }
    }

    // Animate explosive barrels
    if (map.barrels) {
      for (const barrel of map.barrels) {
        const bm = this.barrelMeshes.get(barrel.id);
        if (!bm) continue;
        bm.visible = !barrel.exploded;
        if (!barrel.exploded) {
          const p = barrel.hitFlash > 0 ? 1.16 : 1 + Math.sin(time * 5 + barrel.id) * 0.03;
          bm.scale.set(p, 2 - p, p);
        }
      }
    }

    // Animate Hero Q-version articulated rig
    const hero = this.heroRig;
    if (hero) {
      hero.root.position.set(this.wx(player.x), this.wy(player.y), 0.12);
      const targetYaw = player.facing === 1 ? Math.PI * 0.42 : -Math.PI * 0.42;
      hero.bodyPivot.rotation.y = THREE.MathUtils.lerp(hero.bodyPivot.rotation.y, targetYaw, 0.28);

      const speed = Math.abs(player.vx);
      const moving = speed > 18 && player.grounded;
      const walkSin = moving ? Math.sin(player.walkCycle * 1.15) : 0;
      const idleBob = !moving && player.grounded ? Math.sin(time * 3.8) * 0.035 : 0;

      hero.bodyPivot.position.y = idleBob + (moving ? Math.abs(walkSin) * 0.06 : 0);
      hero.bodyPivot.rotation.z = player.plunging ? 0.28 : player.dashTimer > 0 ? -0.22 : 0;
      hero.leftLeg.rotation.x = player.grounded ? walkSin * 0.65 : 0.45;
      hero.rightLeg.rotation.x = player.grounded ? -walkSin * 0.65 : -0.3;

      const attacking = player.attackTimer > 0;
      if (attacking) {
        const prog = 1 - player.attackTimer / Math.max(0.05, player.attackDuration);
        hero.rightArm.rotation.x = -2.2 + prog * 3.4;
        hero.leftArm.rotation.x = 0.5;
      } else {
        hero.rightArm.rotation.x = moving ? -walkSin * 0.55 : -0.12;
        hero.leftArm.rotation.x = moving ? walkSin * 0.55 : 0.1;
      }
      hero.capePivot.rotation.x = moving ? 0.35 + Math.abs(walkSin) * 0.25 : 0.12 + Math.sin(time * 3) * 0.06;

      // Aura ring when fever / dash crit ready
      const auraMat = hero.auraRing.material as THREE.MeshBasicMaterial;
      auraMat.opacity = player.feverTimer > 0 ? 0.72 : player.dashCritReady ? 0.48 : 0;
      hero.auraRing.rotation.z = time * 2.5;

      // Hurt / invuln flash
      const flash = player.hurtTimer > 0;
      for (const m of hero.materials) {
        m.color.copy(flash ? _whiteColor : hero.baseColors.get(m)!);
      }
    }

    // Animate Companion Pet
    if (this.petMesh && pet) {
      const bob = Math.sin(time * 4.5 + pet.hopPhase) * 0.12;
      this.petMesh.position.set(this.wx(pet.x), this.wy(pet.y) + bob, 0.35);
      this.petMesh.rotation.y = pet.facing === 1 ? Math.PI * 0.35 : -Math.PI * 0.35;
    }

    // Synchronize Monsters & Bosses
    const aliveIds = new Set<number>();
    for (const mon of monsters) {
      if (mon.hp <= 0) continue;
      aliveIds.add(mon.id);
      let rig = this.monsterRigs.get(mon.id);
      if (!rig) {
        rig = buildMonster3D(mon.archetype, mon.isBoss, Boolean(mon.isGolden || mon.isBountyWord), Boolean(mon.isChest));
        this.actorGroup.add(rig.root);
        this.monsterRigs.set(mon.id, rig);
      }
      rig.root.position.set(this.wx(mon.x), this.wy(mon.y), 0.05);
      const yaw = mon.facing === 1 ? Math.PI * 0.36 : -Math.PI * 0.36;
      rig.bodyPivot.rotation.y = THREE.MathUtils.lerp(rig.bodyPivot.rotation.y, yaw, 0.22);

      const hop = Math.abs(Math.sin(time * 4.2 + mon.hopPhase));
      const baseScale = mon.isBoss ? 2.15 : Math.max(0.75, mon.archetype.size * 0.92);
      const sq = 1 + (hop - 0.5) * 0.12;
      rig.bodyPivot.scale.set(baseScale * (2 - sq), baseScale * sq, baseScale * (2 - sq));

      if (rig.leftWing && rig.rightWing) {
        const flap = Math.sin(time * 12 + mon.hopPhase) * 0.48;
        rig.leftWing.rotation.z = Math.PI * 0.38 + flap;
        rig.rightWing.rotation.z = -Math.PI * 0.38 - flap;
      }

      if (rig.auraRing) {
        const am = rig.auraRing.material as THREE.MeshBasicMaterial;
        if (mon.isResonanceTarget) {
          am.color.set('#38bdf8');
          am.opacity = 0.72 + Math.sin(time * 7) * 0.2;
        } else if (mon.isGolden || mon.isBountyWord) {
          am.color.set('#facc15');
          am.opacity = 0.72;
        } else if (mon.isBoss) {
          am.color.set('#f43f5e');
          am.opacity = 0.65;
        } else if (mon.eliteAffix) {
          am.color.set('#c084fc');
          am.opacity = 0.58;
        } else {
          am.opacity = 0;
        }
        rig.auraRing.rotation.z = time * 2.2;
      }

      const hit = mon.hitFlash > 0;
      for (const m of rig.materials) {
        m.color.copy(hit ? _warmFlash : rig.baseColors.get(m)!);
      }
    }
    for (const [id, rig] of this.monsterRigs) {
      if (!aliveIds.has(id)) {
        this.actorGroup.remove(rig.root);
        disposeObject3D(rig.root);
        this.monsterRigs.delete(id);
      }
    }

    // Boss Shield Dome & Orbiting Rune Orbs
    const bossMon = monsters.find((m) => m.isBoss && m.hp > 0);
    if (bossShield?.active && bossMon) {
      this.shieldGroup.visible = true;
      const bx = this.wx(bossMon.x);
      const by = this.wy(bossMon.y - bossMon.h * 0.5);
      const br = Math.max(1.8, bossMon.w * WORLD_UNIT * 0.85);
      this.shieldDome.position.set(bx, by, 0);
      this.shieldDome.scale.setScalar(br);
      this.shieldRingA.position.set(bx, by, 0);
      this.shieldRingA.scale.setScalar(br);
      this.shieldRingA.rotation.set(time * 0.9, time * 1.1, 0);
      this.shieldRingB.position.set(bx, by, 0);
      this.shieldRingB.scale.setScalar(br);
      this.shieldRingB.rotation.set(-time * 0.7, 0.4, time * 1.3);

      while (this.orbMeshes.length < bossShield.orbs.length) {
        const og = new THREE.Group();
        const disc = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 16, 12),
          new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.25, emissive: 0x0284c7, emissiveIntensity: 0.5 }),
        );
        disc.scale.z = 0.48;
        og.add(disc);
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.48, 0.06, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.88 }),
        );
        og.add(rim);
        this.shieldGroup.add(og);
        this.orbMeshes.push(og);
      }
      this.orbMeshes.forEach((og, idx) => {
        const orb = bossShield.orbs[idx];
        og.visible = Boolean(orb);
        if (orb) {
          og.position.set(this.wx(orb.x), this.wy(orb.y), 0.45);
          og.rotation.y = Math.sin(time * 2.5 + idx) * 0.35;
        }
      });
    } else {
      this.shieldGroup.visible = false;
    }

    // Boss Telegraphs (meteor / beam / wave danger zones!)
    const telegraphs = bossShield?.telegraphs ?? [];
    while (this.telegraphPool.length < telegraphs.length) {
      const tMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.42, depthWrite: false }),
      );
      this.telegraphGroup.add(tMesh);
      this.telegraphPool.push(tMesh);
    }
    this.telegraphPool.forEach((tMesh, idx) => {
      const tg = telegraphs[idx];
      if (!tg || tg.resolved) {
        tMesh.visible = false;
        return;
      }
      tMesh.visible = true;
      const prog = Math.min(1, tg.elapsed / Math.max(0.05, tg.warnTime));
      const flash = 0.25 + prog * 0.42 + (Math.sin(time * 24) > 0 ? 0.14 : 0);
      const mat = tMesh.material as THREE.MeshBasicMaterial;
      mat.color.set(tg.color || '#f43f5e');
      mat.opacity = Math.min(0.75, flash);
      if (tg.kind === 'meteor') {
        tMesh.position.set(this.wx(tg.x), this.wy(tg.y - tg.h * 0.5), 0.15);
        tMesh.scale.set(Math.max(0.6, tg.w * WORLD_UNIT), Math.max(2.5, tg.h * WORLD_UNIT), 1.4);
      } else if (tg.kind === 'beam') {
        tMesh.position.set(this.wx(tg.x + tg.w * 0.5), this.wy(tg.y), 0.15);
        tMesh.scale.set(Math.max(0.8, tg.w * WORLD_UNIT), Math.max(0.45, tg.h * WORLD_UNIT), 0.9);
      } else {
        tMesh.position.set(this.wx(tg.x), this.wy(tg.y), 0.18);
        tMesh.scale.set(Math.max(0.7, tg.w * WORLD_UNIT), Math.max(0.55, tg.h * WORLD_UNIT), 1.1);
      }
    });

    // Loot Drops
    const dropIds = new Set<number>();
    for (const drop of drops) {
      dropIds.add(drop.id);
      let dm = this.dropMeshes.get(drop.id);
      if (!dm) {
        dm = buildLootDrop3D(drop.kind);
        this.fxGroup.add(dm);
        this.dropMeshes.set(drop.id, dm);
      }
      const bob = drop.grounded ? Math.sin(time * 5 + drop.bobPhase) * 0.09 : 0;
      dm.position.set(this.wx(drop.x), this.wy(drop.y) + 0.24 + bob, 0.2);
      dm.rotation.y = time * (drop.kind === 'coin' ? 4.2 : 2.1) + drop.bobPhase;
    }
    for (const [id, dm] of this.dropMeshes) {
      if (!dropIds.has(id)) {
        this.fxGroup.remove(dm);
        disposeObject3D(dm);
        this.dropMeshes.delete(id);
      }
    }

    // Delayed Bombs
    const bombIds = new Set<number>();
    for (const bomb of delayedBombs) {
      bombIds.add(bomb.id);
      let bm = this.bombMeshes.get(bomb.id);
      if (!bm) {
        bm = buildDelayedBomb3D();
        this.fxGroup.add(bm);
        this.bombMeshes.set(bomb.id, bm);
      }
      const ratio = Math.max(0, bomb.timer / Math.max(0.05, bomb.maxTimer));
      const p = 1 + (1 - ratio) * 0.32 + Math.sin(time * 24) * 0.08;
      bm.position.set(this.wx(bomb.x), this.wy(bomb.y), 0.25);
      bm.scale.setScalar(p);
    }
    for (const [id, bm] of this.bombMeshes) {
      if (!bombIds.has(id)) {
        this.fxGroup.remove(bm);
        disposeObject3D(bm);
        this.bombMeshes.delete(id);
      }
    }

    // Projectiles
    const projIds = new Set<number>();
    for (const pr of projectiles) {
      projIds.add(pr.id);
      let pm = this.projMeshes.get(pr.id);
      if (!pm) {
        if (pr.kind === 'arrow' || pr.kind === 'feather') {
          const arrow = new THREE.Mesh(
            new THREE.ConeGeometry(0.11, 0.62, 6),
            new THREE.MeshBasicMaterial({ color: pr.color }),
          );
          arrow.rotation.z = -Math.PI / 2;
          pm = arrow;
        } else if (pr.kind === 'star' || pr.kind === 'petSpark') {
          pm = new THREE.Mesh(
            new THREE.OctahedronGeometry(Math.max(0.16, pr.radius * WORLD_UNIT * 1.15), 0),
            new THREE.MeshBasicMaterial({ color: pr.color }),
          );
        } else if (pr.kind === 'bossWave') {
          pm = new THREE.Mesh(
            new THREE.ConeGeometry(Math.max(0.28, pr.radius * WORLD_UNIT * 1.1), 0.85, 6),
            new THREE.MeshBasicMaterial({ color: pr.color }),
          );
        } else {
          pm = new THREE.Mesh(
            new THREE.SphereGeometry(Math.max(0.16, pr.radius * WORLD_UNIT * 1.15), 10, 8),
            new THREE.MeshBasicMaterial({ color: pr.color }),
          );
        }
        this.fxGroup.add(pm);
        this.projMeshes.set(pr.id, pm);
      }
      pm.position.set(this.wx(pr.x), this.wy(pr.y), 0.28);
      if (pr.kind === 'star' || pr.kind === 'petSpark') {
        pm.rotation.z = time * 12;
      } else if (pr.kind === 'arrow' || pr.kind === 'feather') {
        pm.rotation.z = -pr.rotation - Math.PI / 2;
      }
    }
    for (const [id, pm] of this.projMeshes) {
      if (!projIds.has(id)) {
        this.fxGroup.remove(pm);
        disposeObject3D(pm);
        this.projMeshes.delete(id);
      }
    }

    // Transient 3D Slashes (distinct shapes per kind!)
    while (this.slashGroups.length < slashes.length) {
      const grp = new THREE.Group();
      this.fxGroup.add(grp);
      this.slashGroups.push({ group: grp, kind: '' });
    }
    this.slashGroups.forEach((slot, idx) => {
      const s = slashes[idx];
      if (!s) {
        slot.group.visible = false;
        return;
      }
      slot.group.visible = true;
      if (slot.kind !== s.kind) {
        this.clearGroup(slot.group);
        if (s.kind === 'pillar') {
          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.52, 8.5, 14, 1, true),
            new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
          );
          beam.position.y = 3.8;
          slot.group.add(beam);
        } else if (s.kind === 'cross') {
          for (const rz of [0.78, -0.78]) {
            const blade = new THREE.Mesh(
              new THREE.BoxGeometry(1.7, 0.16, 0.1),
              new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.9, depthWrite: false }),
            );
            blade.rotation.z = rz;
            slot.group.add(blade);
          }
        } else if (s.kind === 'shockwave' || s.kind === 'burst') {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(1, 0.12, 8, 28),
            new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.9, depthWrite: false }),
          );
          slot.group.add(ring);
        } else {
          const arc = new THREE.Mesh(
            new THREE.TorusGeometry(1, 0.15, 6, 18, Math.PI * 0.95),
            new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.9, depthWrite: false }),
          );
          arc.rotation.z = -Math.PI * 0.45;
          slot.group.add(arc);
        }
        slot.kind = s.kind;
      }
      const ratio = Math.max(0, s.life / s.maxLife);
      const rad = Math.max(0.55, s.radius * WORLD_UNIT);
      slot.group.position.set(this.wx(s.x), this.wy(s.y), 0.42);
      if (s.kind === 'pillar') {
        slot.group.scale.set(rad * (0.55 + (1 - ratio) * 0.45), 1, rad * (0.55 + (1 - ratio) * 0.45));
      } else if (s.kind === 'shockwave' || s.kind === 'burst') {
        const exp = rad * (1.18 - ratio * 0.58);
        slot.group.scale.set(exp, exp, 1);
      } else {
        slot.group.scale.set(rad * s.facing, rad, 1);
      }
      slot.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const sm = (o as THREE.Mesh).material as THREE.MeshBasicMaterial;
          sm.color.set(s.color);
          sm.opacity = ratio * 0.88;
        }
      });
    });

    // Instanced Burst Particles
    const pCount = Math.min(180, particles.length);
    this.particleInst.count = pCount;
    for (let i = 0; i < pCount; i++) {
      const pt = particles[i];
      const sc = Math.max(0.2, pt.size * WORLD_UNIT * 4.2 * (pt.life / pt.maxLife));
      this.dummyObj.position.set(this.wx(pt.x), this.wy(pt.y), 0.35 + (i % 3) * 0.08);
      this.dummyObj.scale.setScalar(sc);
      this.dummyObj.rotation.set(time * 5 + i, time * 3, 0);
      this.dummyObj.updateMatrix();
      this.particleInst.setMatrixAt(i, this.dummyObj.matrix);
      this.tempColor.set(pt.color);
      this.particleInst.setColorAt(i, this.tempColor);
    }
    this.particleInst.instanceMatrix.needsUpdate = true;
    if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;

    // Instanced Ambient Motes
    const aCount = Math.min(64, ambient.length);
    this.ambientInst.count = aCount;
    this.tempColor.set(biome.ambientColor);
    for (let i = 0; i < aCount; i++) {
      const m = ambient[i];
      this.dummyObj.position.set(this.wx(m.x), this.wy(m.y), -0.8 + (i % 5) * 0.45);
      this.dummyObj.scale.setScalar(Math.max(0.45, m.size * 0.22));
      this.dummyObj.rotation.set(0, 0, time + m.phase);
      this.dummyObj.updateMatrix();
      this.ambientInst.setMatrixAt(i, this.dummyObj.matrix);
      this.ambientInst.setColorAt(i, this.tempColor);
    }
    this.ambientInst.instanceMatrix.needsUpdate = true;
    if (this.ambientInst.instanceColor) this.ambientInst.instanceColor.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundCtxLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.boundCtxRestored);
    this.clearGroup(this.mapGroup);
    this.clearGroup(this.cloudsGroup);
    this.clearGroup(this.actorGroup);
    this.clearGroup(this.fxGroup);
    this.clearGroup(this.shieldGroup);
    this.clearGroup(this.telegraphGroup);
    this.monsterRigs.clear();
    this.dropMeshes.clear();
    this.bombMeshes.clear();
    this.projMeshes.clear();
    this.slashGroups = [];
    this.telegraphPool = [];
    this.orbMeshes = [];
    this.particleInst.geometry.dispose();
    (this.particleInst.material as THREE.Material).dispose();
    this.ambientInst.geometry.dispose();
    (this.ambientInst.material as THREE.Material).dispose();
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
    this.envRT.dispose();
    disposeSharedTextures();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
