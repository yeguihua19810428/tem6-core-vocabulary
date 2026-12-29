import * as THREE from 'three';
import type { JobId, MonsterArchetype, NpcEntity, PropDecor } from './types';

/**
 * Procedural Q-Version (Chibi Toy-Diorama) 3D Model Library.
 * Every hero, monster, boss, NPC, pet, and prop is a grounded 5-12 part
 * composite THREE.Group with zero external asset / 404 dependencies.
 */

export const WORLD_UNIT = 1 / 48; // 48 logical 2D px === 1 Three.js meter

export interface ArticulatedHero3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponPivot: THREE.Group;
  capePivot: THREE.Group;
  auraRing: THREE.Mesh;
  materials: THREE.MeshStandardMaterial[];
  baseColors: Map<THREE.MeshStandardMaterial, THREE.Color>;
}

export interface ArticulatedMonster3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  auraRing?: THREE.Mesh;
  materials: THREE.MeshStandardMaterial[];
  baseColors: Map<THREE.MeshStandardMaterial, THREE.Color>;
  isBoss: boolean;
}

// ---------- Shared Procedural Textures (SRGBColorSpace) ----------

let sharedTexCache: {
  turf?: THREE.CanvasTexture;
  stone?: THREE.CanvasTexture;
  wood?: THREE.CanvasTexture;
  shadowDisc?: THREE.CanvasTexture;
  sparkle?: THREE.CanvasTexture;
} = {};

function makeCanvasTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function getSharedTextures(maxAnisotropy = 4) {
  if (!sharedTexCache.turf) {
    sharedTexCache.turf = makeCanvasTex(
      128,
      (ctx, s) => {
        ctx.fillStyle = '#e8f5e2';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 220; i++) {
          const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
          const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
          const px = Math.abs(x) * s;
          const py = Math.abs(y) * s;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(20,60,20,0.12)';
          ctx.beginPath();
          ctx.arc(px, py, 1.5 + (i % 4), 0, Math.PI * 2);
          ctx.fill();
        }
      },
      2,
      1,
      maxAnisotropy,
    );
  }
  if (!sharedTexCache.stone) {
    sharedTexCache.stone = makeCanvasTex(
      128,
      (ctx, s) => {
        ctx.fillStyle = '#dcd4c8';
        ctx.fillRect(0, 0, s, s);
        const rows = 4;
        const rh = s / rows;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * 32;
          for (let x = -32; x < s + 32; x += 64) {
            ctx.fillStyle = (r + x) % 3 === 0 ? '#cbc1b3' : '#e6dfd3';
            ctx.fillRect(x + off + 2, r * rh + 2, 60, rh - 4);
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(x + off + 3, r * rh + 3, 58, 3);
            ctx.fillStyle = 'rgba(40,30,20,0.22)';
            ctx.fillRect(x + off + 2, (r + 1) * rh - 3, 60, 2);
          }
        }
      },
      2,
      1,
      maxAnisotropy,
    );
  }
  if (!sharedTexCache.wood) {
    sharedTexCache.wood = makeCanvasTex(
      128,
      (ctx, s) => {
        ctx.fillStyle = '#c89563';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 24; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(90,48,18,0.14)' : 'rgba(255,230,190,0.1)';
          ctx.fillRect(0, i * (s / 24), s, 2 + (i % 2));
        }
      },
      1,
      1,
      maxAnisotropy,
    );
  }
  if (!sharedTexCache.shadowDisc) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(15,20,36,0.5)');
    g.addColorStop(0.6, 'rgba(15,20,36,0.22)');
    g.addColorStop(1, 'rgba(15,20,36,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    sharedTexCache.shadowDisc = tex;
  }
  if (!sharedTexCache.sparkle) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,250,210,0.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    sharedTexCache.sparkle = tex;
  }
  return sharedTexCache;
}

export function disposeSharedTextures(): void {
  Object.values(sharedTexCache).forEach((t) => t?.dispose());
  sharedTexCache = {};
}

// ---------- Small Helpers ----------

function makeMat(
  color: string | number,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
    map?: THREE.Texture;
  } = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.58,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    map: opts.map,
  });
}

function addEyes(
  parent: THREE.Object3D,
  xOffset: number,
  y: number,
  z: number,
  eyeRadius = 0.055,
  eyeColor: string | number = 0x1e161a,
  blush = true,
) {
  const darkMat = makeMat(eyeColor, { roughness: 0.14, metalness: 0.1 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xff8fa3, transparent: true, opacity: 0.55 });
  const geo = new THREE.SphereGeometry(eyeRadius, 12, 10);
  const sGeo = new THREE.SphereGeometry(eyeRadius * 0.36, 8, 6);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(geo, darkMat);
    eye.position.set(side * xOffset, y, z);
    eye.scale.set(0.9, 1.15, 0.7);
    parent.add(eye);

    const shine = new THREE.Mesh(sGeo, shineMat);
    shine.position.set(side * xOffset + eyeRadius * 0.25, y + eyeRadius * 0.34, z + eyeRadius * 0.52);
    parent.add(shine);

    if (blush) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.62, 8, 6), blushMat);
      cheek.position.set(side * (xOffset + eyeRadius * 1.15), y - eyeRadius * 0.9, z - eyeRadius * 0.15);
      cheek.scale.set(1.2, 0.65, 0.5);
      parent.add(cheek);
    }
  }
}

export function addContactShadow(parent: THREE.Object3D, radius = 0.45): THREE.Mesh {
  const tex = getSharedTextures().shadowDisc!;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.2, radius * 1.6), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noShadow = true;
  mesh.userData.sharedMap = true;
  parent.add(mesh);
  return mesh;
}

export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      if (mat) mat.dispose();
    }
  });
}

function trackMaterials(root: THREE.Object3D) {
  const materials: THREE.MeshStandardMaterial[] = [];
  const baseColors = new Map<THREE.MeshStandardMaterial, THREE.Color>();
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      if (obj.userData.noShadow) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        return;
      }
      const m = (obj as THREE.Mesh).material;
      if (m instanceof THREE.MeshStandardMaterial && !baseColors.has(m)) {
        materials.push(m);
        baseColors.set(m, m.color.clone());
      }
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return { materials, baseColors };
}

// ---------- Q-Version Articulated Heroes (4 Jobs) ----------

export function buildHero3D(
  jobId: JobId,
  primaryColor: string,
  secondaryColor: string,
  accentColor: string,
): ArticulatedHero3D {
  const root = new THREE.Group();
  addContactShadow(root, 0.48);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = makeMat(0xffe1c6, { roughness: 0.62 });
  const tunicMat = makeMat(primaryColor, { roughness: 0.52, metalness: 0.12 });
  const trimMat = makeMat(secondaryColor, { roughness: 0.34, metalness: 0.45 });
  const accentMat = makeMat(accentColor, { roughness: 0.25, metalness: 0.6, emissive: accentColor, emissiveIntensity: 0.18 });
  const darkMat = makeMat(0x2a1f1d, { roughness: 0.7 });
  const hairMat = makeMat(
    jobId === 'warrior' ? 0x5c3317 : jobId === 'mage' ? 0x4c1d95 : jobId === 'archer' ? 0x3b6e22 : 0x1e293b,
    { roughness: 0.55 },
  );

  // Legs (grounded at y = 0)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.24, 0);
  const legGeo = new THREE.CapsuleGeometry(0.085, 0.12, 6, 10);
  const lLegMesh = new THREE.Mesh(legGeo, darkMat);
  lLegMesh.position.y = -0.1;
  leftLeg.add(lLegMesh);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.22), trimMat);
  lBoot.position.set(0, -0.2, 0.04);
  leftLeg.add(lBoot);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.24, 0);
  const rLegMesh = new THREE.Mesh(legGeo, darkMat);
  rLegMesh.position.y = -0.1;
  rightLeg.add(rLegMesh);
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.22), trimMat);
  rBoot.position.set(0, -0.2, 0.04);
  rightLeg.add(rBoot);
  bodyPivot.add(rightLeg);

  // Chubby torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.26, 0.42, 14), tunicMat);
  torso.position.y = 0.44;
  bodyPivot.add(torso);

  // Gold belt + buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.245, 0.075, 14), darkMat);
  belt.position.y = 0.34;
  bodyPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.06), makeMat(0xfbbf24, { roughness: 0.22, metalness: 0.85 }));
  buckle.position.set(0, 0.34, 0.22);
  bodyPivot.add(buckle);

  // Cape / scarf behind torso
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.62, -0.17);
  const capeGeo = new THREE.BoxGeometry(0.42, 0.46, 0.06);
  const cape = new THREE.Mesh(capeGeo, jobId === 'thief' ? accentMat : trimMat);
  cape.position.y = -0.22;
  cape.rotation.x = 0.2;
  capePivot.add(cape);
  bodyPivot.add(capePivot);

  // Big adorable Chibi Head
  const head = new THREE.Group();
  head.position.y = 0.86;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), skinMat);
  skull.scale.set(1.04, 0.96, 0.98);
  head.add(skull);

  // Hair cap + bangs
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCap.position.y = 0.03;
  head.add(hairCap);
  for (let i = -1; i <= 1; i++) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.19, 8), hairMat);
    bang.position.set(i * 0.13, 0.14, 0.26);
    bang.rotation.x = Math.PI * 0.82;
    bang.rotation.z = i * -0.18;
    head.add(bang);
  }
  addEyes(head, 0.12, -0.01, 0.285, 0.056, 0x1a141a, true);

  // Job-specific headgear
  if (jobId === 'warrior') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.355, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), makeMat(0xe2e8f0, { roughness: 0.25, metalness: 0.78 }));
    helm.position.y = 0.05;
    head.add(helm);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.46), makeMat(0xef4444, { roughness: 0.55 }));
    crest.position.set(0, 0.36, -0.02);
    head.add(crest);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 20), makeMat(0xfbbf24, { roughness: 0.2, metalness: 0.88 }));
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.1;
    head.add(band);
  } else if (jobId === 'mage') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.045, 20), tunicMat);
    brim.position.y = 0.24;
    head.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.58, 16), tunicMat);
    cone.position.set(0, 0.52, -0.03);
    cone.rotation.x = -0.16;
    head.add(cone);
    const starBand = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 20), makeMat(0xfbbf24, { roughness: 0.2, metalness: 0.88 }));
    starBand.rotation.x = Math.PI / 2;
    starBand.position.y = 0.27;
    head.add(starBand);
  } else if (jobId === 'archer') {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.36, 14), makeMat(0x16a34a, { roughness: 0.65 }));
    cap.position.set(-0.02, 0.33, -0.06);
    cap.rotation.z = 0.18;
    cap.rotation.x = -0.22;
    head.add(cap);
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 8), makeMat(0xfef08a, { roughness: 0.45 }));
    feather.position.set(-0.24, 0.4, -0.02);
    feather.rotation.z = 0.65;
    head.add(feather);
  } else {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.075, 10, 18), makeMat(0xbe123c, { roughness: 0.55 }));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = -0.24;
    head.add(scarf);
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.042, 8, 20), makeMat(0xa855f7, { roughness: 0.35, metalness: 0.4 }));
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.16;
    head.add(headband);
  }
  bodyPivot.add(head);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.07, 0.18, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 0.58, 0);
  const lArmMesh = new THREE.Mesh(armGeo, tunicMat);
  lArmMesh.position.y = -0.11;
  leftArm.add(lArmMesh);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
  lHand.position.y = -0.24;
  leftArm.add(lHand);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 0.58, 0);
  const rArmMesh = new THREE.Mesh(armGeo, tunicMat);
  rArmMesh.position.y = -0.11;
  rightArm.add(rArmMesh);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
  rHand.position.y = -0.24;
  rightArm.add(rHand);
  bodyPivot.add(rightArm);

  // Weapon pivot attached to right hand
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.24, 0.08);
  rightArm.add(weaponPivot);

  if (jobId === 'warrior') {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.72, 0.04),
      makeMat(0xe2e8f0, { roughness: 0.18, metalness: 0.88 }),
    );
    blade.position.y = 0.38;
    weaponPivot.add(blade);
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.07, 0.09),
      makeMat(0xfbbf24, { roughness: 0.22, metalness: 0.85 }),
    );
    guard.position.y = 0.04;
    weaponPivot.add(guard);
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.07, 6),
      makeMat(0x2563eb, { roughness: 0.3, metalness: 0.55 }),
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.08, -0.18, 0.16);
    leftArm.add(shield);
  } else if (jobId === 'mage') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.04, 0.92, 8),
      makeMat(0x78350f, { roughness: 0.65 }),
    );
    shaft.position.y = 0.32;
    weaponPivot.add(shaft);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 1),
      makeMat(0x38bdf8, { roughness: 0.12, metalness: 0.3, emissive: 0x38bdf8, emissiveIntensity: 1.1 }),
    );
    orb.position.y = 0.84;
    weaponPivot.add(orb);
  } else if (jobId === 'archer') {
    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.034, 8, 18, Math.PI * 1.15),
      makeMat(0x92400e, { roughness: 0.55 }),
    );
    bow.rotation.z = -Math.PI * 0.57;
    bow.position.set(0.04, 0.08, 0.12);
    weaponPivot.add(bow);
    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.62, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
    );
    string.position.set(0.04, 0.08, 0.0);
    weaponPivot.add(string);
  } else {
    const d1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.42, 4),
      makeMat(0xc084fc, { roughness: 0.2, metalness: 0.85, emissive: 0x9333ea, emissiveIntensity: 0.45 }),
    );
    d1.position.y = 0.22;
    weaponPivot.add(d1);
    const d2 = d1.clone();
    d2.position.set(0, -0.22, 0.12);
    d2.rotation.x = Math.PI * 0.35;
    leftArm.add(d2);
  }

  // Subtle floor aura ring (for fever / dash-crit / power state)
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 28),
    new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  auraRing.castShadow = false;
  auraRing.receiveShadow = false;
  auraRing.userData.noShadow = true;
  root.add(auraRing);

  const { materials, baseColors } = trackMaterials(root);
  return { root, bodyPivot, head, leftArm, rightArm, leftLeg, rightLeg, weaponPivot, capePivot, auraRing, materials, baseColors };
}

// ---------- Q-Version Monsters & Bosses (10 Archetypes + Chest) ----------

export function buildMonster3D(
  arch: MonsterArchetype,
  isBoss: boolean,
  isGolden: boolean,
  isChest: boolean,
): ArticulatedMonster3D {
  const root = new THREE.Group();
  const s = isBoss ? 2.15 : Math.max(0.75, arch.size * 0.92);
  addContactShadow(root, isBoss ? 0.95 : 0.44 * s);

  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(s);
  root.add(bodyPivot);

  const bodyColor = isGolden ? 0xfacc15 : arch.bodyColor;
  const capColor = isGolden ? 0xfef08a : arch.capColor;
  const bodyMat = makeMat(bodyColor, {
    roughness: arch.shape === 'slime' ? 0.18 : 0.54,
    metalness: isGolden ? 0.45 : arch.shape === 'golem' ? 0.25 : 0.08,
    emissive: isGolden ? 0xf59e0b : isBoss ? bodyColor : 0x000000,
    emissiveIntensity: isGolden ? 0.35 : isBoss ? 0.12 : 0,
  });
  const capMat = makeMat(capColor, { roughness: 0.42, metalness: 0.15 });
  let leftWing: THREE.Object3D | undefined;
  let rightWing: THREE.Object3D | undefined;

  if (isChest) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.56), makeMat(0x92400e, { roughness: 0.58 }));
    base.position.y = 0.22;
    bodyPivot.add(base);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.76, 12, 1, false, 0, Math.PI), makeMat(0xb45309, { roughness: 0.48 }));
    lid.rotation.z = Math.PI / 2;
    lid.rotation.x = Math.PI / 2;
    lid.position.y = 0.43;
    bodyPivot.add(lid);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.6), makeMat(0xfbbf24, { roughness: 0.22, metalness: 0.85 }));
    goldBand.position.y = 0.42;
    bodyPivot.add(goldBand);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), makeMat(0xef4444, { roughness: 0.15, emissive: 0xef4444, emissiveIntensity: 0.6 }));
    gem.position.set(0, 0.38, 0.31);
    bodyPivot.add(gem);
    addEyes(bodyPivot, 0.16, 0.28, 0.29, 0.045, 0xfef08a, false);
  } else if (arch.shape === 'slime') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), bodyMat);
    dome.scale.set(1.08, 0.86, 1.0);
    dome.position.y = 0.33;
    bodyPivot.add(dome);
    const jellyCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), capMat);
    jellyCap.position.set(0.12, 0.56, 0.16);
    jellyCap.scale.set(0.9, 0.45, 0.7);
    bodyPivot.add(jellyCap);
    addEyes(bodyPivot, 0.14, 0.35, 0.39, 0.055, arch.eyeColor);
  } else if (arch.shape === 'mushroom') {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.38, 12), makeMat(0xfef3c7, { roughness: 0.72 }));
    stalk.position.y = 0.2;
    bodyPivot.add(stalk);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
    cap.position.y = 0.35;
    cap.scale.set(1.12, 0.82, 1.12);
    bodyPivot.add(cap);
    const spotMat = makeMat(0xfffbeb, { roughness: 0.45 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), spotMat);
      sp.position.set(Math.cos(a) * 0.32, 0.52, Math.sin(a) * 0.32);
      bodyPivot.add(sp);
    }
    addEyes(bodyPivot, 0.11, 0.22, 0.23, 0.048, arch.eyeColor);
  } else if (arch.shape === 'golem') {
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), bodyMat);
    torso.position.y = 0.52;
    bodyPivot.add(torso);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), makeMat(0x38bdf8, { roughness: 0.1, emissive: 0x38bdf8, emissiveIntensity: 1.0 }));
    core.position.set(0, 0.52, 0.34);
    bodyPivot.add(core);
    for (const side of [-1, 1]) {
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), capMat);
      fist.position.set(side * 0.54, 0.44, 0.08);
      bodyPivot.add(fist);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.22), capMat);
      leg.position.set(side * 0.18, 0.12, 0);
      bodyPivot.add(leg);
    }
    addEyes(bodyPivot, 0.13, 0.64, 0.35, 0.048, arch.eyeColor, false);
  } else if (arch.shape === 'ghost' || arch.shape === 'sprite') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), bodyMat);
    body.position.y = 0.52;
    bodyPivot.add(body);
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.38, 10), bodyMat);
    skirt.position.y = 0.24;
    skirt.rotation.x = Math.PI;
    bodyPivot.add(skirt);
    const wGeo = new THREE.BoxGeometry(0.38, 0.18, 0.04);
    leftWing = new THREE.Mesh(wGeo, capMat);
    leftWing.position.set(-0.42, 0.58, -0.1);
    bodyPivot.add(leftWing);
    rightWing = new THREE.Mesh(wGeo, capMat);
    rightWing.position.set(0.42, 0.58, -0.1);
    bodyPivot.add(rightWing);
    addEyes(bodyPivot, 0.12, 0.54, 0.32, 0.052, arch.eyeColor);
  } else if (arch.shape === 'owl' || arch.shape === 'bat') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), bodyMat);
    body.scale.set(0.95, 1.08, 0.92);
    body.position.y = 0.44;
    bodyPivot.add(body);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), capMat);
      ear.position.set(side * 0.22, 0.82, 0);
      ear.rotation.z = -side * 0.25;
      bodyPivot.add(ear);
    }
    const wingGeo = new THREE.ConeGeometry(0.22, 0.48, 4);
    leftWing = new THREE.Mesh(wingGeo, capMat);
    leftWing.position.set(-0.46, 0.5, 0);
    leftWing.rotation.z = Math.PI * 0.42;
    bodyPivot.add(leftWing);
    rightWing = new THREE.Mesh(wingGeo, capMat);
    rightWing.position.set(0.46, 0.5, 0);
    rightWing.rotation.z = -Math.PI * 0.42;
    bodyPivot.add(rightWing);
    if (arch.shape === 'owl') {
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 4), makeMat(0xf59e0b, { roughness: 0.4 }));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.44, 0.38);
      bodyPivot.add(beak);
    }
    addEyes(bodyPivot, 0.14, 0.5, 0.34, 0.058, arch.eyeColor);
  } else if (arch.shape === 'fox') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), bodyMat);
    body.scale.set(0.92, 0.92, 1.15);
    body.position.y = 0.36;
    bodyPivot.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 8), capMat);
    tail.position.set(0, 0.44, -0.45);
    tail.rotation.x = -0.8;
    bodyPivot.add(tail);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), bodyMat);
      ear.position.set(side * 0.2, 0.72, 0.14);
      bodyPivot.add(ear);
    }
    addEyes(bodyPivot, 0.12, 0.42, 0.38, 0.048, arch.eyeColor);
  } else {
    // beetle / crab chunky armored body
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), bodyMat);
    shell.scale.set(1.12, 0.78, 1.0);
    shell.position.y = 0.32;
    bodyPivot.add(shell);
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16, Math.PI), capMat);
    ridge.rotation.y = Math.PI / 2;
    ridge.position.y = 0.35;
    bodyPivot.add(ridge);
    for (const side of [-1, 1]) {
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), capMat);
      claw.position.set(side * 0.44, 0.28, 0.26);
      bodyPivot.add(claw);
    }
    addEyes(bodyPivot, 0.13, 0.38, 0.36, 0.05, arch.eyeColor);
  }

  // Crown for Boss or Golden Treasure monster
  if (isBoss || isGolden) {
    const crown = new THREE.Group();
    crown.position.y = arch.shape === 'golem' ? 0.98 : 0.88;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.14, 10), makeMat(0xfbbf24, { roughness: 0.2, metalness: 0.88 }));
    crown.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 5), makeMat(0xfef08a, { roughness: 0.2, metalness: 0.88 }));
      spike.position.set(Math.cos(a) * 0.2, 0.14, Math.sin(a) * 0.2);
      crown.add(spike);
    }
    bodyPivot.add(crown);
  }

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(isBoss ? 0.88 : 0.46, isBoss ? 1.08 : 0.58, 28),
    new THREE.MeshBasicMaterial({
      color: isGolden ? 0xfacc15 : isBoss ? 0xf43f5e : 0x38bdf8,
      transparent: true,
      opacity: isBoss || isGolden ? 0.72 : 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  auraRing.castShadow = false;
  auraRing.receiveShadow = false;
  auraRing.userData.noShadow = true;
  root.add(auraRing);

  const { materials, baseColors } = trackMaterials(root);
  return { root, bodyPivot, leftWing, rightWing, auraRing, materials, baseColors, isBoss };
}

// ---------- Q-Version Companion Pet ----------

export function buildPet3D(primaryColor: string, accentColor: string): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), makeMat(primaryColor, { roughness: 0.48 }));
  body.position.y = 0.24;
  g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), makeMat(accentColor, { roughness: 0.42 }));
  belly.position.set(0, 0.2, 0.12);
  g.add(belly);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), makeMat(primaryColor, { roughness: 0.48 }));
    ear.position.set(side * 0.14, 0.46, 0);
    ear.rotation.z = -side * 0.22;
    g.add(ear);
  }
  addEyes(g, 0.085, 0.26, 0.22, 0.036, 0x1e161a, true);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return g;
}

// ---------- Q-Version Town NPC ----------

export function buildNpc3D(npc: NpcEntity): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, 0.46);
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.56, 12), makeMat(npc.cloakColor, { roughness: 0.62 }));
  robe.position.y = 0.28;
  root.add(robe);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), makeMat(0xffe1c6, { roughness: 0.62 }));
  head.position.y = 0.72;
  root.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), makeMat(npc.hairColor, { roughness: 0.55 }));
  hair.position.y = 0.75;
  root.add(hair);
  addEyes(root, 0.095, 0.71, 0.24, 0.042, 0x1a141a, true);

  if (npc.role === 'mentor') {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.46, 12), makeMat(npc.accentColor, { roughness: 0.45 }));
    hat.position.y = 1.1;
    root.add(hat);
  } else if (npc.role === 'shop') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.14, 12), makeMat(npc.accentColor, { roughness: 0.52 }));
    beret.position.y = 0.96;
    root.add(beret);
  } else {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 20), makeMat(npc.accentColor, { roughness: 0.22, emissive: npc.accentColor, emissiveIntensity: 0.8 }));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.08;
    root.add(halo);
  }
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !o.userData.noShadow) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return root;
}

// ---------- Interactive 3D Objects ----------

export function buildBounceMushroom3D(): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, 0.55);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.36, 12), makeMat(0xfef3c7, { roughness: 0.72 }));
  stem.position.y = 0.18;
  g.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), makeMat(0xf43f5e, { roughness: 0.32, emissive: 0x9f1239, emissiveIntensity: 0.12 }));
  cap.scale.set(1.18, 0.65, 1.0);
  cap.position.y = 0.32;
  g.add(cap);
  const spotMat = makeMat(0xfef9c3, { roughness: 0.4 });
  [
    [0, 0.64, 0.06],
    [-0.32, 0.52, 0.22],
    [0.34, 0.5, 0.18],
    [0.14, 0.54, -0.26],
  ].forEach(([x, y, z]) => {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), spotMat);
    sp.position.set(x, y, z);
    g.add(sp);
  });
  return g;
}

export function buildExplosiveBarrel3D(): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, 0.46);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.76, 14), makeMat(0xb91c1c, { roughness: 0.56 }));
  body.position.y = 0.38;
  g.add(body);
  const hoopMat = makeMat(0xf59e0b, { roughness: 0.28, metalness: 0.78 });
  for (const y of [0.18, 0.58]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.04, 8, 16), hoopMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    g.add(hoop);
  }
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), makeMat(0xfef08a, { emissive: 0xf97316, emissiveIntensity: 0.7 }));
  emblem.position.set(0, 0.38, 0.36);
  g.add(emblem);
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), makeMat(0x78350f, { roughness: 0.85 }));
  fuse.position.set(0.08, 0.84, 0);
  fuse.rotation.z = -0.35;
  g.add(fuse);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  spark.position.set(0.14, 0.94, 0);
  g.add(spark);
  return g;
}

export function buildDelayedBomb3D(): THREE.Group {
  const g = new THREE.Group();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), makeMat(0x1e293b, { roughness: 0.35, metalness: 0.75 }));
  g.add(sphere);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.04, 8, 18), makeMat(0xf59e0b, { roughness: 0.25, metalness: 0.85 }));
  g.add(band);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), makeMat(0xf97316, { emissive: 0xf97316, emissiveIntensity: 1.5 }));
  core.position.z = 0.24;
  g.add(core);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  spark.position.set(0.08, 0.36, 0);
  g.add(spark);
  return g;
}

export function buildPortal3D(color: string): { group: THREE.Group; ring: THREE.Mesh; core: THREE.Mesh } {
  const group = new THREE.Group();
  addContactShadow(group, 0.85);
  const stoneMat = makeMat(0x64748b, { roughness: 0.72, map: getSharedTextures().stone });
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.58, 0.36), stoneMat);
    pillar.position.set(side * 0.72, 0.79, 0);
    group.add(pillar);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.48), stoneMat);
    base.position.set(side * 0.72, 0.1, 0);
    group.add(base);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.15, 10, 22, Math.PI), makeMat(0xf59e0b, { roughness: 0.3, metalness: 0.72 }));
  arch.position.y = 1.52;
  group.add(arch);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.075, 10, 28),
    makeMat(color, { roughness: 0.15, emissive: color, emissiveIntensity: 1.2 }),
  );
  ring.position.y = 1.12;
  group.add(ring);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 24),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  );
  core.position.y = 1.12;
  group.add(core);
  return { group, ring, core };
}

export function buildLootDrop3D(kind: string): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'coin') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 14), makeMat(0xfacc15, { roughness: 0.18, metalness: 0.88, emissive: 0xb45309, emissiveIntensity: 0.22 }));
    disc.rotation.x = Math.PI / 2;
    g.add(disc);
  } else if (kind === 'gem') {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), makeMat(0x38bdf8, { roughness: 0.1, metalness: 0.25, emissive: 0x0ea5e9, emissiveIntensity: 0.8 }));
    g.add(gem);
  } else if (kind === 'hpOrb' || kind === 'mpOrb') {
    const col = kind === 'hpOrb' ? 0xef4444 : 0x3b82f6;
    const flask = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), makeMat(col, { roughness: 0.14, emissive: col, emissiveIntensity: 0.5 }));
    g.add(flask);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 8), makeMat(0xfef3c7, { roughness: 0.6 }));
    neck.position.y = 0.18;
    g.add(neck);
  } else if (kind === 'scroll') {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.44, 12), makeMat(0xfef3c7, { roughness: 0.65 }));
    roll.rotation.z = Math.PI * 0.28;
    g.add(roll);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.025, 8, 14), makeMat(0x38bdf8, { roughness: 0.3, emissive: 0x0284c7, emissiveIntensity: 0.7 }));
    ribbon.rotation.z = Math.PI * 0.28;
    g.add(ribbon);
  } else {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.3), makeMat(0xd97706, { roughness: 0.42, metalness: 0.4 }));
    g.add(chest);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.32), makeMat(0xfbbf24, { roughness: 0.25, metalness: 0.8 }));
    lid.position.y = 0.14;
    g.add(lid);
  }
  return g;
}

// ---------- Q-Version Scenery Props ----------

export function buildProp3D(prop: PropDecor, biomeCapColor: string): THREE.Group {
  const g = new THREE.Group();
  const s = Math.max(0.65, prop.scale);
  g.scale.setScalar(s);
  const woodMat = makeMat(0x8b5a2b, { roughness: 0.78, map: getSharedTextures().wood });

  switch (prop.kind) {
    case 'tree': {
      addContactShadow(g, 0.62);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.05, 10), woodMat);
      trunk.position.y = 0.52;
      g.add(trunk);
      const leafMat = makeMat(prop.color ?? biomeCapColor, { roughness: 0.68 });
      [
        [0, 1.38, 0, 0.62],
        [-0.36, 1.15, 0.12, 0.42],
        [0.36, 1.18, -0.1, 0.44],
        [0, 1.78, 0, 0.4],
      ].forEach(([x, y, z, r]) => {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
        puff.position.set(x, y, z);
        g.add(puff);
      });
      break;
    }
    case 'house': {
      addContactShadow(g, 1.25);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 1.35), makeMat(0xfef3c7, { roughness: 0.76 }));
      wall.position.y = 0.62;
      g.add(wall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.48, 0.95, 4), makeMat(prop.color ?? 0xdc2626, { roughness: 0.58 }));
      roof.position.y = 1.65;
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.64, 0.08), woodMat);
      door.position.set(0, 0.32, 0.68);
      g.add(door);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.08), makeMat(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.75 }));
      win.position.set(-0.48, 0.68, 0.68);
      g.add(win);
      break;
    }
    case 'lamp': {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 1.65, 8), makeMat(0x334155, { roughness: 0.4, metalness: 0.75 }));
      post.position.y = 0.82;
      g.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.06), makeMat(0x334155, { roughness: 0.4, metalness: 0.75 }));
      arm.position.set(0.16, 1.62, 0);
      g.add(arm);
      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), makeMat(0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 1.3 }));
      bulb.position.set(0.32, 1.48, 0);
      g.add(bulb);
      break;
    }
    case 'crystal': {
      const cMat = makeMat(prop.color ?? 0x38bdf8, { roughness: 0.14, metalness: 0.25, emissive: prop.color ?? 0x0ea5e9, emissiveIntensity: 0.45 });
      [
        [0, 0.55, 0, 0.2, 1.1, 0],
        [-0.22, 0.36, 0.1, 0.14, 0.72, 0.28],
        [0.24, 0.34, -0.08, 0.13, 0.68, -0.32],
      ].forEach(([x, y, z, r, h, rz]) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), cMat);
        sp.position.set(x, y, z);
        sp.rotation.z = rz;
        g.add(sp);
      });
      break;
    }
    case 'bush': {
      const leafMat = makeMat(prop.color ?? biomeCapColor, { roughness: 0.72 });
      [
        [0, 0.26, 0, 0.34],
        [-0.24, 0.2, 0.06, 0.24],
        [0.25, 0.22, -0.05, 0.25],
      ].forEach(([x, y, z, r]) => {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
        b.position.set(x, y, z);
        g.add(b);
      });
      break;
    }
    case 'flower': {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.3, 6), makeMat(0x22c55e, { roughness: 0.7 }));
      stem.position.y = 0.15;
      g.add(stem);
      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), makeMat(prop.color ?? 0xf472b6, { roughness: 0.45 }));
      bloom.position.y = 0.34;
      g.add(bloom);
      break;
    }
    case 'sign': {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.85, 8), woodMat);
      pole.position.y = 0.42;
      g.add(pole);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.07), makeMat(0xd4a373, { roughness: 0.65 }));
      board.position.y = 0.76;
      g.add(board);
      break;
    }
    case 'barrel': {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.54, 10), woodMat);
      bar.position.y = 0.27;
      g.add(bar);
      break;
    }
    default: {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.32), makeMat(prop.color ?? 0xf59e0b, { roughness: 0.45 }));
      block.position.y = 0.28;
      g.add(block);
      break;
    }
  }
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !o.userData.noShadow) {
      o.castShadow = prop.kind !== 'flower' && prop.kind !== 'bush';
      o.receiveShadow = true;
    }
  });
  return g;
}
