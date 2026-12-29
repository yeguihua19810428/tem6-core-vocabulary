import type {
  BiomeTheme,
  BossShieldState,
  BossTelegraph,
  BouncePad,
  DelayedBomb,
  EliteAffix,
  ExplosiveBarrel,
  FloatingText,
  JobDef,
  JobTier,
  LootDrop,
  MapDef,
  MonsterArchetype,
  MonsterEntity,
  NpcEntity,
  Particle,
  PlayerState,
  Portal,
  Projectile,
  PropDecor,
  SlashEffect,
  WindZone,
} from './types';
import { getBiomeBackdrop, getInteractiveSprite, getJobSprite, getMonsterSprite, getNpcSprite, getPetSprite, getPropSprite } from './assets';

export interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  alpha: number;
}

export interface PetVisualState {
  x: number;
  y: number;
  facing: 1 | -1;
  primaryColor: string;
  accentColor: string;
  name: string;
  kind: string;
  level: number;
  hopPhase: number;
}

export interface RenderContextData {
  ctx: CanvasRenderingContext2D;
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
  jobTier: JobTier;
  pet: PetVisualState | null;
  monsters: MonsterEntity[];
  bossShield: BossShieldState | null;
  projectiles: Projectile[];
  slashes: SlashEffect[];
  drops: LootDrop[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  ambient: AmbientMote[];
  nearbyNpc: NpcEntity | null;
  nearbyPortal: Portal | null;
  targetMonsterId: number | null;
  weaponStar?: number;
  screenFlashAlpha?: number;
  screenFlashColor?: string;
  zoomScale?: number;
  delayedBombs?: DelayedBomb[];
  trailSkinFilter?: string;
  trailColor?: string;
  playerTitleLabel?: string;
  playerTitleColor?: string;
  hpRatio?: number;
  combo?: number;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function renderGameWorld(d: RenderContextData): void {
  const { ctx, viewW, viewH, camX, camY, shakeX, shakeY, time, biome, map } = d;
  ctx.save();

  const backdropImg = getBiomeBackdrop(biome.id);
  if (backdropImg) {
    // Hand-painted 16:9 panoramic backdrop with gentle camera parallax & crisp actor readability veil
    const maxPan = Math.max(1, map.width - viewW);
    const panRatio = Math.max(0, Math.min(1, camX / maxPan));
    const scale = Math.max((viewW * 1.14) / backdropImg.naturalWidth, (viewH * 1.06) / backdropImg.naturalHeight);
    const dw = backdropImg.naturalWidth * scale;
    const dh = backdropImg.naturalHeight * scale;
    const extraW = Math.max(0, dw - viewW);
    const drawX = -extraW * panRatio;
    const drawY = Math.min(0, (viewH - dh) * 0.45);
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(backdropImg, drawX, drawY, dw, dh);
    ctx.imageSmoothingEnabled = prevSmooth;

    // Subtle atmospheric readability veil so platforms/characters/word tags pop cleanly
    const veil = ctx.createLinearGradient(0, 0, 0, viewH);
    const isDimBiome = biome.id === 'c1' || biome.id === 'c5';
    veil.addColorStop(0, isDimBiome ? 'rgba(15,23,42,0.08)' : 'rgba(15,23,42,0.05)');
    veil.addColorStop(0.55, isDimBiome ? 'rgba(15,23,42,0.16)' : 'rgba(255,250,235,0.08)');
    veil.addColorStop(1, 'rgba(15,23,42,0.28)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle swaying volumetric sunlight shafts (丁达尔光束)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const baseX = viewW * (0.22 + i * 0.28) + Math.sin(time * 0.35 + i * 1.9) * 32 - panRatio * 48;
      const beamW = 90 + i * 28;
      const beamGrad = ctx.createLinearGradient(baseX, 0, baseX - 180, viewH * 0.85);
      beamGrad.addColorStop(0, biome.id === 'c1' ? 'rgba(186,230,253,0.14)' : 'rgba(254,243,199,0.14)');
      beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(baseX - beamW * 0.4, 0);
      ctx.lineTo(baseX + beamW * 0.6, 0);
      ctx.lineTo(baseX - 130 + beamW * 0.65, viewH);
      ctx.lineTo(baseX - 240 - beamW * 0.2, viewH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Procedural fallback sky gradient + parallax hills for biomes without painted backdrops yet
    const sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, biome.skyTop);
    sky.addColorStop(0.55, biome.skyMid);
    sky.addColorStop(1, biome.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    if (biome.ambientKind === 'star' || biome.id === 'c6' || biome.id === 'c1') {
      ctx.fillStyle = 'rgba(255,250,220,0.65)';
      for (let i = 0; i < 34; i++) {
        const sx = ((i * 197 + 41) % (viewW + 80)) - 40;
        const sy = ((i * 89 + 23) % (viewH * 0.52));
        const twinkle = 0.45 + 0.55 * Math.sin(time * 2.2 + i * 1.7);
        ctx.globalAlpha = twinkle * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 5 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    const sunX = viewW * 0.76 - camX * 0.03;
    const sunY = viewH * 0.2;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 130);
    sunGlow.addColorStop(0, biome.sunColor);
    sunGlow.addColorStop(0.35, biome.sunColor + '88');
    sunGlow.addColorStop(1, biome.sunColor + '00');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = biome.sunColor;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    drawClouds(ctx, viewW, viewH, camX, time, biome);
    drawParallaxHills(ctx, viewW, viewH, camX, biome.farHillColor, 0.14, viewH * 0.62, 62, 0.9, 1);
    drawLandmarks(ctx, viewW, viewH, camX, time, biome);
    drawParallaxHills(ctx, viewW, viewH, camX, biome.midHillColor, 0.28, viewH * 0.72, 48, 1.3, 2);
  }

  // Ambient floating motes behind world layer
  drawAmbientMotes(ctx, d.ambient, time, biome);

  // World transform (+ subtle dynamic zoom punch on execute/ult/slam/barrel!)
  ctx.save();
  const zoom = d.zoomScale && d.zoomScale > 1.001 ? d.zoomScale : 1;
  if (zoom !== 1) {
    ctx.translate(viewW * 0.5, viewH * 0.5);
    ctx.scale(zoom, zoom);
    ctx.translate(-viewW * 0.5, -viewH * 0.5);
  }
  ctx.translate(Math.round(-camX + shakeX), Math.round(-camY + shakeY));

  // Decorative props behind actors
  for (const prop of map.props) {
    if (prop.x < camX - 240 || prop.x > camX + viewW + 240) continue;
    drawProp(ctx, prop, time, biome);
  }

  // Rising wind zones
  if (map.windZones?.length) {
    for (const wz of map.windZones) {
      drawWindZone(ctx, wz, time);
    }
  }

  // Platforms
  for (const plat of map.platforms) {
    if (plat.x + plat.w < camX - 80 || plat.x > camX + viewW + 80) continue;
    drawPlatform(ctx, plat, biome, time);
  }

  // Bouncy mushrooms
  if (map.bouncePads?.length) {
    for (const bp of map.bouncePads) {
      drawBouncePad(ctx, bp);
    }
  }

  // Explosive star-barrels (V2.0 stage toy!)
  if (map.barrels?.length) {
    for (const barrel of map.barrels) {
      if (barrel.exploded) continue;
      if (barrel.x < camX - 80 || barrel.x > camX + viewW + 80) continue;
      drawExplosiveBarrel(ctx, barrel, time);
    }
  }

  // Delayed bombs from Dash Bomb roguelite card
  if (d.delayedBombs?.length) {
    for (const bomb of d.delayedBombs) {
      drawDelayedBomb(ctx, bomb, time);
    }
  }

  // Ladders & ropes
  for (const lad of map.ladders) {
    if (lad.x < camX - 60 || lad.x > camX + viewW + 60) continue;
    drawLadder(ctx, lad, biome, time);
  }

  // Portals
  for (const portal of map.portals) {
    drawPortal(ctx, portal, time, d.nearbyPortal?.id === portal.id);
  }

  // NPCs
  for (const npc of map.npcs) {
    drawNpc(ctx, npc, time, d.nearbyNpc?.id === npc.id);
  }

  // Drops
  for (const drop of d.drops) {
    drawLootDrop(ctx, drop, time);
  }

  // Boss telegraphed hazard warnings (drawn underneath actors for clarity!)
  if (d.bossShield?.telegraphs?.length) {
    for (const tg of d.bossShield.telegraphs) {
      drawBossTelegraph(ctx, tg, time);
    }
  }

  // Monsters
  for (const mon of d.monsters) {
    if (mon.x + mon.w < camX - 160 || mon.x - mon.w > camX + viewW + 160) continue;
    drawMonster(ctx, mon, time, mon.id === d.targetMonsterId, Boolean(mon.isBoss && d.bossShield?.enraged));
  }

  // Boss rune shield orbs
  const boss = d.monsters.find((m) => m.isBoss);
  if (boss && d.bossShield?.active) {
    drawBossShield(ctx, boss, d.bossShield, time);
  }

  // Companion pet
  if (d.pet) {
    drawPet(ctx, d.pet, time);
  }

  // Player afterimage trails
  for (const t of d.player.blinkTrail) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, t.life * 0.42);
    const trailFrame =
      d.player.attackTimer > 0
        ? 'attack'
        : !d.player.grounded
        ? 'jump'
        : Math.abs(d.player.vx) > 20
        ? 'walk_0'
        : 'idle';
    const trailSprite = getJobSprite(d.job.id, trailFrame);
    if (trailSprite) {
      const sz = d.job.id === 'archer' ? 96 : d.job.id === 'mage' ? 92 : 90;
      ctx.translate(t.x, t.y);
      ctx.scale(d.player.facing, 1);
      ctx.filter = d.trailSkinFilter || 'brightness(1.45) saturate(0.6)';
      ctx.drawImage(trailSprite, -sz * 0.5, -sz + 4, sz, sz);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = d.trailColor || d.job.accentColor;
      roundRect(ctx, t.x - 13, t.y - 42, 26, 40, 10);
      ctx.fill();
    }
    ctx.restore();
  }

  // Player
  drawPlayer(ctx, d.player, d.job, d.jobTier, time, d.weaponStar ?? 0);

  // Subtle overhead unlockable title badge (V3.0 cosmetics!)
  if (d.playerTitleLabel && d.playerTitleLabel !== '星旅学者') {
    ctx.save();
    ctx.font = '800 10px "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(d.playerTitleLabel).width + 14;
    const ty = d.player.y - (d.jobTier >= 3 ? 114 : 104);
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    roundRect(ctx, d.player.x - tw * 0.5, ty - 11, tw, 16, 8);
    ctx.fill();
    ctx.strokeStyle = d.playerTitleColor || '#FDE047';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = d.playerTitleColor || '#FDE047';
    ctx.fillText(d.playerTitleLabel, d.player.x, ty + 1);
    ctx.restore();
  }

  // Slashes & VFX
  for (const s of d.slashes) {
    drawSlashEffect(ctx, s);
  }

  // Projectiles
  for (const p of d.projectiles) {
    drawProjectile(ctx, p, time);
  }

  // World particles
  for (const pt of d.particles) {
    drawParticle(ctx, pt);
  }

  // Floating combat texts
  for (const ft of d.floatingTexts) {
    drawFloatingText(ctx, ft);
  }

  ctx.restore();

  // Golden Fever screen vignette
  if (d.player.feverTimer > 0) {
    const pulse = 0.14 + 0.08 * Math.sin(time * 9);
    const vig = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      Math.min(viewW, viewH) * 0.3,
      viewW / 2,
      viewH / 2,
      Math.max(viewW, viewH) * 0.72
    );
    vig.addColorStop(0, 'rgba(255,215,90,0)');
    vig.addColorStop(1, `rgba(255,190,45,${pulse.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // S / SS / SSS Speed Lines along screen borders!
  if ((d.combo ?? 0) >= 24) {
    ctx.save();
    const intensity = Math.min(1, ((d.combo ?? 24) - 20) / 30);
    ctx.strokeStyle = (d.combo ?? 0) >= 50 ? 'rgba(253,224,71,0.34)' : 'rgba(125,211,252,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + Math.floor(time * 22) * 0.13;
      const rIn = Math.max(viewW, viewH) * (0.39 - intensity * 0.05);
      const rOut = Math.max(viewW, viewH) * 0.68;
      ctx.globalAlpha = (0.28 + 0.32 * Math.sin(time * 24 + i * 2.1)) * intensity;
      ctx.beginPath();
      ctx.moveTo(viewW * 0.5 + Math.cos(angle) * rIn, viewH * 0.5 + Math.sin(angle) * rIn);
      ctx.lineTo(viewW * 0.5 + Math.cos(angle) * rOut, viewH * 0.5 + Math.sin(angle) * rOut);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Low-HP pulsing crimson danger vignette
  if (typeof d.hpRatio === 'number' && d.hpRatio > 0 && d.hpRatio <= 0.25) {
    const pulse = 0.2 + 0.16 * Math.abs(Math.sin(time * 6.5));
    const lowVig = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.5,
      Math.min(viewW, viewH) * 0.28,
      viewW * 0.5,
      viewH * 0.5,
      Math.max(viewW, viewH) * 0.72
    );
    lowVig.addColorStop(0, 'rgba(225,29,72,0)');
    lowVig.addColorStop(1, `rgba(225,29,72,${pulse.toFixed(3)})`);
    ctx.fillStyle = lowVig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Impact / shield-break / resonance screen flash overlay
  if (d.screenFlashAlpha && d.screenFlashAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, d.screenFlashAlpha);
    ctx.fillStyle = d.screenFlashColor || '#FEF08A';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // Subtle soft cinematic edge vignette anchoring depth
  const edgeVig = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.5,
    Math.min(viewW, viewH) * 0.42,
    viewW * 0.5,
    viewH * 0.5,
    Math.max(viewW, viewH) * 0.76
  );
  edgeVig.addColorStop(0, 'rgba(15,23,42,0)');
  edgeVig.addColorStop(1, 'rgba(15,23,42,0.22)');
  ctx.fillStyle = edgeVig;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.restore();
}

function drawClouds(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  _viewH: number,
  camX: number,
  time: number,
  biome: BiomeTheme
) {
  const isDark = biome.id === 'c6' || biome.id === 'c7';
  ctx.fillStyle = isDark ? 'rgba(255,244,230,0.16)' : 'rgba(255,255,255,0.72)';
  const span = viewW + 320;
  for (let i = 0; i < 6; i++) {
    const base = ((i * 290 - camX * (0.06 + (i % 2) * 0.03) + time * (7 + i * 2)) % span + span) % span;
    const cx = base - 160;
    const cy = 62 + (i % 3) * 44;
    const s = 0.8 + (i % 3) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 48 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 26 * s, cy + 5 * s, 28 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 28 * s, cy + 4 * s, 32 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParallaxHills(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camX: number,
  color: string,
  factor: number,
  baseY: number,
  amp: number,
  freq: number,
  seed: number
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, viewH);
  const step = 36;
  for (let x = 0; x <= viewW + step; x += step) {
    const wx = (x + camX * factor) * 0.004 * freq;
    const y =
      baseY -
      Math.sin(wx + seed) * amp * 0.65 -
      Math.cos(wx * 2.1 + seed * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(viewW, viewH);
  ctx.closePath();
  ctx.fill();
}

function drawLandmarks(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camX: number,
  time: number,
  biome: BiomeTheme
) {
  ctx.save();
  ctx.fillStyle = biome.nearPropColor;
  ctx.globalAlpha = 0.24;
  const spacing = 360;
  const startIdx = Math.floor((camX * 0.2) / spacing) - 1;
  const count = Math.ceil(viewW / spacing) + 3;
  const baseLine = viewH * 0.72;

  for (let i = startIdx; i < startIdx + count; i++) {
    const lx = i * spacing - camX * 0.2 + 120;
    const style = biome.landmarkStyle;
    if (style === 'village' || style === 'library' || style === 'citadel') {
      // Spired academy / clock towers
      const h = 110 + Math.abs(Math.sin(i * 1.9)) * 70;
      ctx.fillRect(lx - 22, baseLine - h, 44, h + 100);
      ctx.beginPath();
      ctx.moveTo(lx - 30, baseLine - h);
      ctx.lineTo(lx, baseLine - h - 42);
      ctx.lineTo(lx + 30, baseLine - h);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'harbor') {
      // Sails / lighthouse silhouettes
      ctx.fillRect(lx - 10, baseLine - 115, 20, 140);
      ctx.beginPath();
      ctx.moveTo(lx + 10, baseLine - 110);
      ctx.quadraticCurveTo(lx + 58, baseLine - 62, lx + 10, baseLine - 22);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'tower' || style === 'meadow') {
      // Floating monoliths / windmills
      const bob = Math.sin(time * 0.8 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(lx, baseLine - 140 + bob);
      ctx.lineTo(lx + 26, baseLine - 90 + bob);
      ctx.lineTo(lx, baseLine - 40 + bob);
      ctx.lineTo(lx - 26, baseLine - 90 + bob);
      ctx.closePath();
      ctx.fill();
    } else {
      // Soft arches & forest trunks
      ctx.fillRect(lx - 18, baseLine - 120, 36, 150);
      ctx.beginPath();
      ctx.arc(lx, baseLine - 126, 48, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAmbientMotes(
  ctx: CanvasRenderingContext2D,
  ambient: AmbientMote[],
  time: number,
  biome: BiomeTheme
) {
  ctx.save();
  for (const m of ambient) {
    const a = m.alpha * (0.55 + 0.45 * Math.sin(time * 2.5 + m.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = biome.ambientColor;
    if (biome.ambientKind === 'leaf' || biome.ambientKind === 'petal' || biome.ambientKind === 'feather') {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(time * 1.4 + m.phase);
      ctx.beginPath();
      ctx.ellipse(0, 0, m.size * 1.4, m.size * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (biome.ambientKind === 'star') {
      drawStarShape(ctx, m.x, m.y, 4, m.size * 1.6, m.size * 0.6);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  plat: MapDef['platforms'][number],
  biome: BiomeTheme,
  time: number
) {
  const { x, y, w, h, style } = plat;
  const ink = 'rgba(44,26,16,0.82)';

  if (style === 'ground' || !plat.oneWay) {
    // Deep earth fill with warm-to-slate vertical depth gradient
    const earthGrad = ctx.createLinearGradient(0, y + 8, 0, y + h + 110);
    earthGrad.addColorStop(0, biome.groundFill);
    earthGrad.addColorStop(0.55, 'rgba(30,27,36,0.78)');
    earthGrad.addColorStop(1, 'rgba(15,20,34,0.92)');
    ctx.fillStyle = earthGrad;
    roundRect(ctx, x, y + 10, w, h + 124, 4);
    ctx.fill();

    // Hand-laid staggered masonry stonework blocks with mortar, bevel & grain
    ctx.save();
    roundRect(ctx, x, y + 14, w, h + 90, 4);
    ctx.clip();
    const rowH = 26;
    const brickW = 64;
    for (let row = 0; row < 4; row++) {
      const by = y + 22 + row * rowH;
      const offset = row % 2 === 0 ? 0 : brickW * 0.5;
      for (let bx = x - offset; bx < x + w + brickW; bx += brickW) {
        const seed = Math.abs(Math.sin((bx + row * 137) * 0.031));
        const bw = brickW - 6 - (seed * 6);
        const bh = rowH - 6;
        // Stone shadow body
        ctx.fillStyle = row < 2 ? `rgba(20,16,28,${(0.14 + seed * 0.1).toFixed(3)})` : 'rgba(10,12,24,0.28)';
        roundRect(ctx, bx + 3, by + 2, bw, bh, 5);
        ctx.fill();
        // Dark mortar ink outline
        ctx.strokeStyle = 'rgba(20,14,18,0.24)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Warm top bevel highlight
        ctx.fillStyle = `rgba(255,244,214,${(0.11 - row * 0.02).toFixed(3)})`;
        roundRect(ctx, bx + 6, by + 3.5, Math.max(8, bw - 8), 3, 1.5);
        ctx.fill();
        // Tiny pebble speckle on select stones
        if (seed > 0.62) {
          ctx.fillStyle = 'rgba(255,250,235,0.09)';
          ctx.beginPath();
          ctx.arc(bx + bw * 0.72, by + bh * 0.56, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Soft under-turf cast shadow on soil
    ctx.fillStyle = 'rgba(20,12,10,0.34)';
    ctx.fillRect(x, y + 15, w, 10);

    // Rich storybook turf cap with scalloped underside overhang
    ctx.fillStyle = biome.groundCap;
    roundRect(ctx, x - 4, y, w + 8, 19, 9);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Organic scalloped grass drape teeth
    for (let tx = x + 12; tx < x + w - 10; tx += 24) {
      const seed = Math.abs(Math.sin(tx * 0.07));
      const dropR = 7 + seed * 5.5;
      ctx.fillStyle = 'rgba(24,18,16,0.28)';
      ctx.beginPath();
      ctx.arc(tx, y + 17.5, dropR + 1.2, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = seed > 0.45 ? biome.groundAccent : biome.groundCap;
      ctx.beginPath();
      ctx.arc(tx, y + 15.5, dropR, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = 'rgba(44,26,16,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Top sunlit rim band
    ctx.fillStyle = 'rgba(255,252,235,0.36)';
    roundRect(ctx, x + 6, y + 2.5, w - 12, 4.5, 2.5);
    ctx.fill();

    // Organic grass tufts & occasional tiny wildflowers
    for (let gx = x + 22; gx < x + w - 22; gx += 46) {
      const seed = Math.abs(Math.sin(gx * 0.13));
      const sway = Math.sin(time * 2.1 + gx * 0.04) * 1.4;
      ctx.strokeStyle = biome.groundCap;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx, y + 1.5);
      ctx.quadraticCurveTo(gx - 3, y - 5, gx - 5 + sway, y - 9 - seed * 3);
      ctx.moveTo(gx + 3, y + 1.5);
      ctx.quadraticCurveTo(gx + 6, y - 4.5, gx + 8 + sway, y - 7 - seed * 2);
      ctx.stroke();
      if (seed > 0.72) {
        ctx.fillStyle = seed > 0.86 ? '#FEF08A' : '#FBCFE8';
        ctx.beginPath();
        ctx.arc(gx + 4 + sway * 0.5, y - 7, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.arc(gx + 4 + sway * 0.5, y - 7, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  // One-way floating platform / wooden sky bridge with carved underside island
  const isMoving = Boolean(plat.moveAxis);
  ctx.save();
  ctx.shadowColor = 'rgba(15,20,38,0.34)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;

  // Tapered carved cliff/truss belly beneath the platform
  const bellyDepth = isMoving ? h + 8 : h + 18;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 6);
  ctx.lineTo(x + w - 4, y + 6);
  ctx.lineTo(x + w - 8, y + h + 4);
  if (isMoving) {
    // Ornate floating slate-brass hull
    ctx.quadraticCurveTo(x + w * 0.5, y + bellyDepth + 5, x + 8, y + h + 4);
  } else {
    // Hand-sculpted tapered floating island rock underside
    const segs = Math.max(3, Math.floor(w / 56));
    for (let i = segs - 1; i >= 1; i--) {
      const px = x + (w * i) / segs;
      const seed = Math.abs(Math.sin((x + i * 73) * 0.09));
      const py = y + bellyDepth - (seed * 7) + (i % 2 === 1 ? 6 : 0);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + 8, y + h + 4);
  }
  ctx.closePath();

  const platGrad = ctx.createLinearGradient(0, y + 5, 0, y + bellyDepth + 4);
  if (isMoving) {
    platGrad.addColorStop(0, '#334155');
    platGrad.addColorStop(0.55, '#1E293B');
    platGrad.addColorStop(1, '#0F172A');
  } else {
    platGrad.addColorStop(0, biome.platformFill);
    platGrad.addColorStop(0.55, 'rgba(58,42,38,0.88)');
    platGrad.addColorStop(1, 'rgba(28,24,38,0.92)');
  }
  ctx.fillStyle = platGrad;
  ctx.fill();
  ctx.restore();

  // Crisp dark-brown ink contour around rock/hull
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 6);
  ctx.lineTo(x + w - 4, y + 6);
  ctx.lineTo(x + w - 8, y + h + 4);
  if (isMoving) {
    ctx.quadraticCurveTo(x + w * 0.5, y + bellyDepth + 5, x + 8, y + h + 4);
  } else {
    const segs = Math.max(3, Math.floor(w / 56));
    for (let i = segs - 1; i >= 1; i--) {
      const px = x + (w * i) / segs;
      const seed = Math.abs(Math.sin((x + i * 73) * 0.09));
      const py = y + bellyDepth - (seed * 7) + (i % 2 === 1 ? 6 : 0);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + 8, y + h + 4);
  }
  ctx.closePath();
  ctx.stroke();

  // Wood plank joints / brass rivets / rock facet lines
  if (isMoving) {
    // Antique brass trim frame + glowing cyan levitation core
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.4;
    roundRect(ctx, x + 10, y + 14, 10, 10, 3);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, x + w - 20, y + 14, 10, 10, 3);
    ctx.fill();
    ctx.stroke();

    // Glowing levitation crystal under center
    const cx = x + w * 0.5;
    const cy = y + bellyDepth - 2;
    const pulse = 0.72 + Math.sin(time * 5.2 + x * 0.02) * 0.28;
    const glow = ctx.createRadialGradient(cx, cy + 4, 2, cx, cy + 4, 26);
    glow.addColorStop(0, `rgba(56,189,248,${(0.62 * pulse).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7DD3FC';
    ctx.strokeStyle = '#0C4A6E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx + 9, cy + 2);
    ctx.lineTo(cx, cy - 6);
    ctx.lineTo(cx - 9, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Staggered stone/wood plank seams + soft bevel ticks
    for (let px = x + 24; px < x + w - 18; px += 38) {
      const seed = Math.abs(Math.sin(px * 0.11));
      ctx.strokeStyle = 'rgba(28,16,12,0.34)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px, y + 11);
      ctx.lineTo(px + (seed - 0.5) * 6, y + h + 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,245,220,0.12)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px + 2, y + 11);
      ctx.lineTo(px + 2 + (seed - 0.5) * 6, y + h);
      ctx.stroke();
    }

    // Gently swaying hanging moss/ivy vines beneath floating islands
    for (let vx = x + 26; vx < x + w - 26; vx += 68) {
      const seed = Math.abs(Math.sin(vx * 0.08 + y * 0.03));
      if (seed < 0.32) continue;
      const vineLen = 14 + seed * 18;
      const sway = Math.sin(time * 1.9 + vx * 0.04) * 3.5;
      ctx.strokeStyle = biome.groundCap;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(vx, y + h - 1);
      ctx.quadraticCurveTo(vx + sway * 0.6, y + h + vineLen * 0.5, vx + sway, y + h + vineLen);
      ctx.stroke();
      ctx.fillStyle = biome.groundAccent;
      ctx.beginPath();
      ctx.ellipse(vx + sway, y + h + vineLen, 3.6, 5.2, sway * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lush beveled top lip with crisp storybook ink stroke
  ctx.fillStyle = isMoving ? '#0EA5E9' : biome.platformCap;
  roundRect(ctx, x - 5, y, w + 10, 14, 7);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Overhanging leaf scallops on non-moving platforms
  if (!isMoving) {
    for (let lx = x + 10; lx < x + w - 10; lx += 22) {
      const r = 4.5 + Math.abs(Math.sin(lx * 0.12)) * 2.5;
      ctx.fillStyle = biome.groundAccent;
      ctx.beginPath();
      ctx.arc(lx, y + 12.5, r, 0, Math.PI);
      ctx.fill();
    }
  }

  // Crisp sunlit top highlight ribbon
  ctx.fillStyle = 'rgba(255,252,238,0.42)';
  roundRect(ctx, x + 5, y + 2.5, w - 10, 3.5, 2);
  ctx.fill();

  if (isMoving) {
    ctx.fillStyle = '#FEF08A';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(15,23,42,0.85)';
    ctx.lineWidth = 2.5;
    const arrow = plat.moveAxis === 'x' ? '⇄' : '⇅';
    ctx.strokeText(arrow, x + w / 2, y + 10.5);
    ctx.fillText(arrow, x + w / 2, y + 10.5);
  }
}

function drawBouncePad(ctx: CanvasRenderingContext2D, bp: BouncePad) {
  const squash = bp.bounceAnim > 0 ? Math.sin(bp.bounceAnim * Math.PI * 3) * 0.25 : 0;
  const sx = 1 + squash;
  const sy = 1 - squash;
  ctx.save();
  ctx.translate(bp.x, bp.y);
  ctx.scale(sx, sy);

  const mushImg = getInteractiveSprite('bounce_mushroom');
  if (mushImg) {
    const drawW = Math.max(58, bp.w * 1.18);
    const drawH = drawW;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 0, drawW * 0.34, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(mushImg, -drawW * 0.5, -drawH + 6, drawW, drawH);
    ctx.restore();
    return;
  }

  // Stem
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  roundRect(ctx, -12, -18, 24, 18, 6);
  ctx.fill();
  ctx.stroke();

  // Springy cap
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.ellipse(0, -20, bp.w * 0.5, 14, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(bp.w * 0.5, -16);
  ctx.quadraticCurveTo(0, -10, -bp.w * 0.5, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Spots
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(-14, -22, 4.5, 0, Math.PI * 2);
  ctx.arc(0, -26, 5.5, 0, Math.PI * 2);
  ctx.arc(15, -22, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawExplosiveBarrel(ctx: CanvasRenderingContext2D, barrel: ExplosiveBarrel, time: number) {
  ctx.save();
  ctx.translate(barrel.x, barrel.y);
  const pulse = barrel.hitFlash > 0 ? 1.14 : 1 + Math.sin(time * 5 + barrel.id) * 0.025;
  ctx.scale(pulse, 2 - pulse);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(20,12,10,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 24, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing amber-crimson hazard aura
  const glowR = barrel.hp <= 1 ? 52 : 42;
  const dangerGlow = ctx.createRadialGradient(0, -26, 6, 0, -26, glowR);
  dangerGlow.addColorStop(0, barrel.hp <= 1 ? 'rgba(251,146,60,0.62)' : 'rgba(244,63,94,0.28)');
  dangerGlow.addColorStop(1, 'rgba(244,63,94,0)');
  ctx.fillStyle = dangerGlow;
  ctx.beginPath();
  ctx.arc(0, -26, glowR, 0, Math.PI * 2);
  ctx.fill();

  const img = getInteractiveSprite('explosive_barrel');
  if (img) {
    const drawSize = 60;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (barrel.hitFlash > 0) {
      ctx.filter = 'brightness(1.8) saturate(0.6)';
    }
    ctx.drawImage(img, -drawSize * 0.5, -drawSize + 5, drawSize, drawSize);
    ctx.filter = 'none';

    // Animated rising spark embers near top-right burning fuse
    const sparkX = 11 + Math.sin(time * 17 + barrel.id) * 2.5;
    const sparkY = -49 + Math.cos(time * 23 + barrel.id) * 2;
    ctx.fillStyle = Math.sin(time * 28 + barrel.id) > 0 ? '#FEF08A' : '#FB923C';
    ctx.beginPath();
    ctx.arc(sparkX, sparkY, 3 + Math.sin(time * 24) * 1.1, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 2; i++) {
      const p = ((time * 2.2 + i * 0.5 + barrel.id * 0.13) % 1);
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.fillStyle = i === 0 ? '#FEF08A' : '#FB923C';
      ctx.beginPath();
      ctx.arc(sparkX + Math.sin(p * 6 + i) * 5, sparkY - p * 16, 1.8 * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Fallback crimson star-barrel vector
  ctx.fillStyle = barrel.hitFlash > 0 ? '#FEF08A' : '#B91C1C';
  ctx.strokeStyle = '#2C1A10';
  ctx.lineWidth = 2.5;
  roundRect(ctx, -18, -42, 36, 42, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-18, -32, 36, 5);
  ctx.fillRect(-18, -14, 36, 5);

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(7, -21);
  ctx.lineTo(0, -14);
  ctx.lineTo(-7, -21);
  ctx.closePath();
  ctx.fill();

  const sparkY = -48 + Math.sin(time * 18 + barrel.id) * 2;
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.quadraticCurveTo(4, -47, 7, sparkY);
  ctx.stroke();
  ctx.fillStyle = Math.sin(time * 28) > 0 ? '#FEF08A' : '#FB923C';
  ctx.beginPath();
  ctx.arc(7, sparkY, 4 + Math.sin(time * 22) * 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDelayedBomb(ctx: CanvasRenderingContext2D, bomb: DelayedBomb, time: number) {
  const ratio = Math.max(0, bomb.timer / Math.max(0.05, bomb.maxTimer));
  ctx.save();
  ctx.translate(bomb.x, bomb.y);
  const urgent = ratio < 0.35;
  const pulse = 1 + (1 - ratio) * 0.24 + Math.sin(time * (urgent ? 32 : 16)) * 0.06;

  // Expanding dashed amber blast danger ring
  ctx.strokeStyle = `rgba(251,146,60,${(0.28 + (1 - ratio) * 0.58).toFixed(3)})`;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, bomb.radius * (0.45 + (1 - ratio) * 0.55), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Soft glowing core wash as timer runs low
  const fillGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, bomb.radius * 0.45);
  fillGlow.addColorStop(0, `rgba(251,146,60,${(0.18 + (1 - ratio) * 0.28).toFixed(3)})`);
  fillGlow.addColorStop(1, 'rgba(251,146,60,0)');
  ctx.fillStyle = fillGlow;
  ctx.beginPath();
  ctx.arc(0, 0, bomb.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();

  // Radial countdown arc
  ctx.strokeStyle = urgent ? '#FEF08A' : '#FB923C';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 24, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
  ctx.stroke();

  const img = getInteractiveSprite('delayed_bomb');
  ctx.scale(pulse, pulse);
  if (img) {
    const drawSize = 40;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (urgent && Math.floor(time * 22) % 2 === 0) {
      ctx.filter = 'brightness(1.75)';
    }
    ctx.drawImage(img, -drawSize * 0.5, -drawSize * 0.52, drawSize, drawSize);
    ctx.filter = 'none';
  } else {
    ctx.fillStyle = urgent && Math.floor(time * 24) % 2 === 0 ? '#FEF08A' : '#1E293B';
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    drawStarShape(ctx, 0, -14, 4, 6, 2.5);
    ctx.fill();
  }

  ctx.restore();
}

function drawWindZone(ctx: CanvasRenderingContext2D, wz: WindZone, time: number) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, wz.y + wz.h, 0, wz.y);
  grad.addColorStop(0, 'rgba(94,234,212,0.22)');
  grad.addColorStop(0.7, 'rgba(186,230,253,0.14)');
  grad.addColorStop(1, 'rgba(186,230,253,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

  ctx.strokeStyle = 'rgba(204,251,241,0.55)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const lx = wz.x + 16 + ((i * 19) % Math.max(20, wz.w - 32));
    const prog = ((time * 1.45 + i * 0.21) % 1);
    const ly = wz.y + wz.h - prog * wz.h;
    ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.7;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + Math.sin(time * 4 + i) * 4, ly - 32);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLadder(
  ctx: CanvasRenderingContext2D,
  lad: MapDef['ladders'][number],
  biome: BiomeTheme,
  time: number
) {
  const { x, yTop, yBottom, kind } = lad;
  const ink = '#2C1A10';
  ctx.save();

  if (kind === 'rope') {
    const sway = Math.sin(time * 1.35 + x * 0.01) * 2.5;
    const midY = (yTop + yBottom) * 0.5;

    // Soft cast shadow behind rope
    ctx.strokeStyle = 'rgba(20,12,10,0.22)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 2, yTop + 2);
    ctx.quadraticCurveTo(x + sway + 2, midY, x + 2, yBottom);
    ctx.stroke();

    // Outer dark-brown storybook ink edge
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, yTop + 4);
    ctx.quadraticCurveTo(x + sway, midY, x, yBottom - 4);
    ctx.stroke();

    // Base hemp cord
    ctx.strokeStyle = biome.ropeColor;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Braided twist highlights along curve
    ctx.strokeStyle = 'rgba(254,243,199,0.52)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(x - 1, yTop + 6);
    ctx.quadraticCurveTo(x + sway - 1, midY, x - 1, yBottom - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Brass mounting ring at top anchor
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, yTop + 4, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(x - 1.5, yTop + 2.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Wrapped climbing knots spaced along rope
    for (let y = yTop + 30; y < yBottom - 16; y += 34) {
      const t = (y - yTop) / Math.max(1, yBottom - yTop);
      const kx = x + sway * 4 * t * (1 - t);
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      roundRect(ctx, kx - 5.5, y - 4, 11, 8, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(254,243,199,0.45)';
      ctx.fillRect(kx - 3.5, y - 2.5, 7, 2);
    }

    // Bottom weighted tassel knot
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 5, yBottom - 4);
    ctx.lineTo(x + 5, yBottom - 4);
    ctx.lineTo(x + 7, yBottom + 6);
    ctx.lineTo(x - 7, yBottom + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Contact shadow behind rails
    ctx.fillStyle = 'rgba(20,12,10,0.22)';
    ctx.fillRect(x - 15, yTop + 2, 6, yBottom - yTop);
    ctx.fillRect(x + 12, yTop + 2, 6, yBottom - yTop);

    // Individual beveled oak rungs with lashed rope corner bindings
    for (let y = yTop + 16; y < yBottom - 8; y += 22) {
      // Rung shadow
      ctx.fillStyle = 'rgba(20,12,10,0.25)';
      ctx.fillRect(x - 13, y + 3, 26, 5);
      // Oak rung body
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      roundRect(ctx, x - 14, y - 2.5, 28, 6.5, 3);
      ctx.fill();
      ctx.stroke();
      // Top bevel highlight
      ctx.fillStyle = 'rgba(254,243,199,0.38)';
      ctx.fillRect(x - 11, y - 1, 22, 1.8);
    }

    // Left & right thick oak side rails with wood grain highlight
    for (const side of [-14, 14]) {
      ctx.fillStyle = biome.ropeColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      roundRect(ctx, x + side - 3.5, yTop, 7, yBottom - yTop + 2, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(254,243,199,0.3)';
      ctx.fillRect(x + side - 1.8, yTop + 3, 2, Math.max(0, yBottom - yTop - 6));
    }

    // Top iron anchor bolts & rope lashings at top joints
    for (const side of [-14, 14]) {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x + side, yTop + 5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: PropDecor,
  time: number,
  biome: BiomeTheme
) {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.scale(prop.scale, prop.scale);

  switch (prop.kind) {
    case 'tree': {
      const img = getPropSprite('tree');
      if (img) {
        const sway = Math.sin(time * 1.4 + prop.x * 0.015) * 0.018;
        ctx.rotate(sway);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 148;
        ctx.drawImage(img, -sz * 0.5, -sz + 4, sz, sz);
        break;
      }
      ctx.fillStyle = '#6c4932';
      roundRect(ctx, -9, -68, 18, 70, 6);
      ctx.fill();
      ctx.fillStyle = prop.color || biome.nearPropColor;
      ctx.beginPath();
      ctx.arc(0, -82, 34, 0, Math.PI * 2);
      ctx.arc(-24, -66, 22, 0, Math.PI * 2);
      ctx.arc(24, -64, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(-10, -90, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'house': {
      const img = getPropSprite('house');
      if (img) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 186;
        ctx.drawImage(img, -sz * 0.5, -sz + 4, sz, sz);
        break;
      }
      ctx.fillStyle = '#f5ead6';
      roundRect(ctx, -58, -82, 116, 84, 8);
      ctx.fill();
      ctx.strokeStyle = '#7c563c';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Roof
      ctx.fillStyle = prop.color || '#b45309';
      ctx.beginPath();
      ctx.moveTo(-72, -76);
      ctx.lineTo(0, -128);
      ctx.lineTo(72, -76);
      ctx.closePath();
      ctx.fill();
      // Door & windows
      ctx.fillStyle = '#78350f';
      roundRect(ctx, -16, -42, 32, 42, 12);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      roundRect(ctx, -44, -62, 20, 20, 4);
      ctx.fill();
      roundRect(ctx, 24, -62, 20, 20, 4);
      ctx.fill();
      break;
    }
    case 'lamp': {
      const img = getPropSprite('lamp');
      if (img) {
        const flicker = 0.92 + Math.sin(time * 5.2 + prop.x * 0.1) * 0.08;
        const glow = ctx.createRadialGradient(14, -68, 3, 14, -68, 42 * flicker);
        glow.addColorStop(0, 'rgba(254,240,138,0.68)');
        glow.addColorStop(0.5, 'rgba(251,191,36,0.22)');
        glow.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(14, -68, 42 * flicker, 0, Math.PI * 2);
        ctx.fill();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 114;
        ctx.drawImage(img, -sz * 0.42, -sz + 3, sz, sz);
        break;
      }
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(-3, -72, 6, 72);
      roundRect(ctx, -10, -82, 20, 16, 5);
      ctx.fill();
      const glow = ctx.createRadialGradient(0, -74, 2, 0, -74, 34);
      glow.addColorStop(0, 'rgba(254,240,138,0.9)');
      glow.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -74, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, -74, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sign': {
      const img = getPropSprite('sign');
      if (img) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 72;
        ctx.drawImage(img, -sz * 0.5, -sz + 3, sz, sz);
        break;
      }
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-4, -44, 8, 44);
      ctx.fillStyle = '#d6b286';
      roundRect(ctx, -26, -54, 52, 26, 4);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      break;
    }
    case 'bush': {
      const img = getPropSprite('bush');
      if (img) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 78;
        ctx.drawImage(img, -sz * 0.5, -sz + 4, sz, sz);
        break;
      }
      ctx.fillStyle = prop.color || biome.groundAccent;
      ctx.beginPath();
      ctx.arc(-14, -10, 14, 0, Math.PI * 2);
      ctx.arc(2, -16, 17, 0, Math.PI * 2);
      ctx.arc(16, -9, 13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'flower': {
      const img = getPropSprite('flower');
      if (img) {
        const sway = Math.sin(time * 2.4 + prop.x * 0.05) * 0.06;
        ctx.rotate(sway);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 46;
        ctx.drawImage(img, -sz * 0.5, -sz + 3, sz, sz);
        break;
      }
      const sway = Math.sin(time * 2.5 + prop.x * 0.05) * 3;
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway, -10, sway, -18);
      ctx.stroke();
      ctx.fillStyle = prop.color || '#f472b6';
      ctx.beginPath();
      ctx.arc(sway, -19, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sway, -19, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'crystal': {
      const img = getPropSprite('crystal');
      if (img) {
        const pulse = 0.85 + Math.sin(time * 2.6 + prop.x * 0.03) * 0.15;
        const glow = ctx.createRadialGradient(0, -28, 4, 0, -28, 36 * pulse);
        glow.addColorStop(0, 'rgba(56,189,248,0.42)');
        glow.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -28, 36 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 74;
        ctx.drawImage(img, -sz * 0.5, -sz + 3, sz, sz);
        break;
      }
      ctx.fillStyle = prop.color || '#60a5fa';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-4, -38);
      ctx.lineTo(10, -24);
      ctx.lineTo(12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-4, -34);
      ctx.lineTo(3, -18);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'banner': {
      const img = getPropSprite('banner');
      if (img) {
        const flutter = Math.sin(time * 2.8 + prop.x * 0.025) * 0.022;
        ctx.rotate(flutter);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 112;
        ctx.drawImage(img, -sz * 0.25, -sz + 4, sz, sz);
        break;
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(-2.5, -76, 5, 76);
      ctx.fillStyle = prop.color || '#e11d48';
      const wave = Math.sin(time * 3 + prop.x * 0.02) * 5;
      ctx.beginPath();
      ctx.moveTo(2, -72);
      ctx.lineTo(34 + wave, -64);
      ctx.lineTo(28 + wave, -46);
      ctx.lineTo(2, -40);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'barrel': {
      const img = getPropSprite('barrel');
      if (img) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 54;
        ctx.drawImage(img, -sz * 0.5, -sz + 3, sz, sz);
        break;
      }
      ctx.fillStyle = '#92400e';
      roundRect(ctx, -14, -28, 28, 28, 6);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(-14, -20, 28, 4);
      ctx.fillRect(-14, -8, 28, 4);
      break;
    }
    case 'books': {
      const img = getPropSprite('books');
      if (img) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 58;
        ctx.drawImage(img, -sz * 0.5, -sz + 4, sz, sz);
        break;
      }
      const cols = ['#b91c1c', '#1d4ed8', '#047857'];
      cols.forEach((c, idx) => {
        ctx.fillStyle = c;
        roundRect(ctx, -16 + idx * 2, -8 - idx * 8, 30, 8, 2);
        ctx.fill();
      });
      break;
    }
    case 'arch': {
      const img = getPropSprite('arch');
      if (img) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const sz = 148;
        ctx.drawImage(img, -sz * 0.5, -sz + 4, sz, sz);
        break;
      }
      ctx.strokeStyle = prop.color || '#cbd5e1';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, -18, 46, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = prop.color || '#cbd5e1';
      ctx.fillRect(-51, -18, 10, 18);
      ctx.fillRect(41, -18, 10, 18);
      break;
    }
  }
  ctx.restore();
}

function drawPortal(
  ctx: CanvasRenderingContext2D,
  portal: Portal,
  time: number,
  isNear: boolean
) {
  ctx.save();
  ctx.translate(portal.x, portal.y);
  const pulse = 1 + 0.07 * Math.sin(time * 4.5);
  const gateImg = getInteractiveSprite('portal_gate');

  // Dynamic swirling vortex rendered INSIDE the archway opening
  const vortexY = gateImg ? -52 : -44;
  const grad = ctx.createRadialGradient(0, vortexY, 4, 0, vortexY, 54 * pulse);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.38, portal.color + 'dd');
  grad.addColorStop(0.75, portal.color + '44');
  grad.addColorStop(1, portal.color + '00');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, vortexY, (gateImg ? 32 : 46) * pulse, (gateImg ? 48 : 58) * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  // Swirling inner energy rings
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, vortexY, 20 * pulse, 34 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = portal.color;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, vortexY, 16, time * 2.6, time * 2.6 + Math.PI * 1.45);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, vortexY, 10, -time * 3.4, -time * 3.4 + Math.PI * 1.2);
  ctx.stroke();

  if (gateImg) {
    // Draw carved stone-and-brass portal archway cleanly in front of the glowing vortex
    const gateSize = 132;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (isNear) {
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 14;
    }
    ctx.drawImage(gateImg, -gateSize * 0.5, -gateSize + 12, gateSize, gateSize);
    ctx.shadowBlur = 0;
  } else {
    // Pedestal ring fallback
    ctx.globalAlpha = 1;
    ctx.fillStyle = portal.color;
    ctx.beginPath();
    ctx.ellipse(0, -2, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Label plate
  const labelY = gateImg ? -136 : -114;
  ctx.font = '700 13px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const labelW = Math.max(76, ctx.measureText(portal.label).width + 20);
  ctx.fillStyle = isNear ? 'rgba(251,191,36,0.95)' : 'rgba(15,23,42,0.82)';
  roundRect(ctx, -labelW / 2, labelY, labelW, 24, 12);
  ctx.fill();
  ctx.fillStyle = isNear ? '#1e293b' : '#f8fafc';
  ctx.fillText(portal.label, 0, labelY + 17);

  if (isNear) {
    const bounce = Math.sin(time * 8) * 3;
    ctx.font = '700 11px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeText('↑ / W 进入', 0, labelY - 10 + bounce);
    ctx.fillText('↑ / W 进入', 0, labelY - 10 + bounce);
  }
  ctx.restore();
}

function drawNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcEntity,
  time: number,
  isNear: boolean
) {
  const bob = Math.sin(time * 2.6 + npc.x * 0.02) * 2;
  ctx.save();
  ctx.translate(npc.x, npc.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const npcSprite = getNpcSprite(npc.id);
  if (npcSprite) {
    // Subtle proximity glow behind NPC when player is close enough to talk
    if (isNear) {
      const glow = ctx.createRadialGradient(0, -48, 8, 0, -48, 60);
      glow.addColorStop(0, 'rgba(253,224,71,0.38)');
      glow.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -48, 60, 0, Math.PI * 2);
      ctx.fill();
    }

    const npcSize = npc.role === 'shop' ? 102 : 98;
    const prevSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(npcSprite, -npcSize * 0.5, -npcSize + 4 + bob, npcSize, npcSize);
    ctx.imageSmoothingEnabled = prevSmoothing;

    // Role badge floating above sprite
    const badgeY = -npcSize - 10 + Math.sin(time * 4 + npc.x) * 3;
    ctx.fillStyle = npc.accentColor;
    ctx.beginPath();
    ctx.arc(0, badgeY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const glyph = npc.role === 'shop' ? '商' : npc.role === 'mentor' ? '职' : '典';
    ctx.fillText(glyph, 0, badgeY + 4);

    // Name tag
    ctx.font = '700 12px "PingFang SC", system-ui, sans-serif';
    const nw = Math.max(66, ctx.measureText(npc.name).width + 16);
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    roundRect(ctx, -nw / 2, 6, nw, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(npc.name, 0, 20);

    if (isNear) {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeText('[F] 交谈', 0, badgeY - 18);
      ctx.fillText('[F] 交谈', 0, badgeY - 18);
    }
    ctx.restore();
    return;
  }

  // Cloak / body
  ctx.fillStyle = npc.cloakColor;
  roundRect(ctx, -14, -40 + bob, 28, 36, 10);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Trim
  ctx.fillStyle = npc.accentColor;
  ctx.fillRect(-5, -36 + bob, 10, 28);

  // Head
  ctx.fillStyle = '#fde6d2';
  ctx.beginPath();
  ctx.arc(0, -52 + bob, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Hair / hat
  ctx.fillStyle = npc.hairColor;
  ctx.beginPath();
  ctx.arc(0, -56 + bob, 15.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(-5, -51 + bob, 2.2, 0, Math.PI * 2);
  ctx.arc(5, -51 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Role badge icon above head
  const badgeY = -88 + Math.sin(time * 4 + npc.x) * 3;
  ctx.fillStyle = npc.accentColor;
  ctx.beginPath();
  ctx.arc(0, badgeY, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const glyph = npc.role === 'shop' ? '商' : npc.role === 'mentor' ? '职' : '典';
  ctx.fillText(glyph, 0, badgeY + 4);

  // Name tag
  ctx.font = '700 12px "PingFang SC", system-ui, sans-serif';
  const nw = Math.max(66, ctx.measureText(npc.name).width + 16);
  ctx.fillStyle = 'rgba(15,23,42,0.8)';
  roundRect(ctx, -nw / 2, 6, nw, 20, 8);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(npc.name, 0, 20);

  if (isNear) {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeText('[F] 交谈', 0, -108);
    ctx.fillText('[F] 交谈', 0, -108);
  }
  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  job: JobDef,
  jobTier: JobTier,
  time: number,
  weaponStar = 0
) {
  ctx.save();
  ctx.translate(player.x, player.y);

  // Blink during invulnerability
  if (player.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  // Fever golden aura
  if (player.feverTimer > 0) {
    const glow = ctx.createRadialGradient(0, -28, 6, 0, -28, 54);
    glow.addColorStop(0, 'rgba(253,224,71,0.55)');
    glow.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -28, 54, 0, Math.PI * 2);
    ctx.fill();
  }

  // Defensive shield ring
  if (player.shieldBuffTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.85);
    ctx.beginPath();
    ctx.ellipse(0, -28, 30, 36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Ground shadow
  if (player.grounded) {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const moving = Math.abs(player.vx) > 20 && player.grounded;
  const bob = moving ? Math.abs(Math.sin(player.walkCycle * 10)) * -4 : Math.sin(time * 3) * 1.5;
  const swing = player.attackTimer > 0 ? 1 - player.attackTimer / Math.max(0.01, player.attackDuration) : 0;

  ctx.scale(player.facing, 1);

  const isAttacking = player.attackTimer > 0;
  const inAir = !player.grounded;
  const animFrame = isAttacking
    ? 'attack'
    : inAir
    ? 'jump'
    : moving && Math.sin(player.walkCycle * 10) >= 0
    ? 'walk_0'
    : 'idle';
  const idleSprite = getJobSprite(job.id, 'idle');
  const jobSprite = getJobSprite(job.id, animFrame);
  if (jobSprite) {
    // High-craft illustrated sprite path with attack/walk/jump keyframes, squash/stretch & lunge
    const atkPulse = isAttacking ? Math.sin(swing * Math.PI) : 0;
    const hasAttackFrame = isAttacking && jobSprite !== idleSprite;
    const hasStrideFrame = (animFrame === 'walk_0' || animFrame === 'jump') && jobSprite !== idleSprite;
    const lean =
      moving && !isAttacking
        ? hasStrideFrame
          ? 0.04
          : 0.08
        : inAir && !isAttacking
        ? Math.max(-0.08, Math.min(0.1, player.vx * 0.0003))
        : hasAttackFrame
        ? atkPulse * 0.06
        : atkPulse * 0.14;
    const stretchX = inAir
      ? 0.96
      : moving && !isAttacking
      ? 1 + Math.sin(player.walkCycle * 10) * 0.03
      : 1 + atkPulse * (hasAttackFrame ? 0.045 : 0.08);
    const stretchY = inAir
      ? 1.04
      : moving && !isAttacking
      ? 1 - Math.abs(Math.sin(player.walkCycle * 10)) * 0.04
      : 1 + Math.sin(time * 3) * 0.018;
    const lungeX = atkPulse * (hasAttackFrame ? 11 : 9);

    // Subtle tier glow aura behind sprite
    if (jobTier >= 2 || weaponStar >= 5) {
      const auraColor =
        weaponStar >= 10
          ? 'rgba(253,224,71,0.42)'
          : weaponStar >= 8
          ? 'rgba(192,132,252,0.34)'
          : jobTier >= 3
          ? 'rgba(250,204,21,0.32)'
          : 'rgba(125,211,252,0.28)';
      const aura = ctx.createRadialGradient(0, -36, 8, 0, -36, 48);
      aura.addColorStop(0, auraColor);
      aura.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -36, 48, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(lungeX, bob);
    ctx.rotate(lean);
    ctx.scale(stretchX, stretchY);

    // Draw sprite anchored bottom-center (feet align on ground y=0)
    const baseSize = job.id === 'archer' ? 96 : job.id === 'mage' ? 92 : 90;
    const atkScaleMul =
      job.id === 'warrior' ? 1.12 : job.id === 'mage' ? 1.09 : job.id === 'thief' ? 1.08 : 1.06;
    const walkScaleMul =
      job.id === 'warrior' ? 1.07 : job.id === 'mage' ? 1.04 : job.id === 'thief' ? 1.03 : 1.02;
    const drawSize = hasAttackFrame
      ? Math.round(baseSize * atkScaleMul)
      : hasStrideFrame
      ? Math.round(baseSize * walkScaleMul)
      : baseSize;
    const prevSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (weaponStar >= 5) {
      ctx.shadowColor = weaponStar >= 10 ? '#fde047' : weaponStar >= 8 ? '#c084fc' : '#38bdf8';
      ctx.shadowBlur = weaponStar >= 10 ? 16 : 9;
    }
    ctx.drawImage(jobSprite, -drawSize * 0.5, -drawSize + 4, drawSize, drawSize);
    ctx.shadowBlur = 0;
    ctx.imageSmoothingEnabled = prevSmoothing;

    // Subtle floating crown badge for Tier 3 awakening
    if (jobTier >= 3) {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7, -drawSize + 10);
      ctx.lineTo(-4, -drawSize + 2);
      ctx.lineTo(0, -drawSize + 7);
      ctx.lineTo(4, -drawSize + 2);
      ctx.lineTo(7, -drawSize + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Cape for tier >= 2 or warrior/mage
  if (jobTier >= 2 || job.id === 'mage' || job.id === 'warrior') {
    const flutter = Math.sin(time * 8 + player.walkCycle * 6) * (moving ? 9 : 4);
    ctx.fillStyle = job.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-6, -34 + bob);
    ctx.lineTo(-24 - flutter, -6 + bob);
    ctx.lineTo(-4, -8 + bob);
    ctx.closePath();
    ctx.fill();
  }

  // Legs
  const legA = moving ? Math.sin(player.walkCycle * 10) * 6 : 0;
  ctx.fillStyle = '#334155';
  roundRect(ctx, -9 + legA * 0.4, -12, 7, 12, 3);
  ctx.fill();
  roundRect(ctx, 2 - legA * 0.4, -12, 7, 12, 3);
  ctx.fill();

  // Body armor / tunic
  ctx.fillStyle = job.primaryColor;
  roundRect(ctx, -13, -36 + bob, 26, 26, 9);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Emblem
  ctx.fillStyle = job.accentColor;
  ctx.beginPath();
  ctx.arc(2, -24 + bob, 5, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#ffe5cf';
  ctx.beginPath();
  ctx.arc(0, -49 + bob, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Hair / helm / hood
  ctx.fillStyle = job.id === 'mage' ? '#312e81' : job.id === 'thief' ? '#1e293b' : job.id === 'archer' ? '#166534' : '#78350f';
  ctx.beginPath();
  ctx.arc(-1, -53 + bob, 15, Math.PI * 0.85, Math.PI * 2.1);
  ctx.fill();

  // Headband / hat accent
  if (jobTier >= 3) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-8, -64 + bob);
    ctx.lineTo(-3, -72 + bob);
    ctx.lineTo(2, -65 + bob);
    ctx.lineTo(7, -71 + bob);
    ctx.lineTo(10, -63 + bob);
    ctx.closePath();
    ctx.fill();
  } else if (job.id === 'mage') {
    ctx.fillStyle = job.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-18, -59 + bob);
    ctx.lineTo(0, -78 + bob);
    ctx.lineTo(16, -59 + bob);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = job.accentColor;
    ctx.fillRect(-13, -59 + bob, 26, 4.5);
  }

  // Expressive eye & blush
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(6, -47 + bob, 2.3, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(6.8, -48.3 + bob, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244,114,182,0.5)';
  ctx.beginPath();
  ctx.ellipse(9, -43 + bob, 3, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Weapon (+ star-force glow aura!)
  ctx.save();
  ctx.translate(10, -24 + bob);
  const atkRot = player.attackTimer > 0 ? -1.4 + swing * 2.5 : -0.25 + Math.sin(time * 3) * 0.06;
  ctx.rotate(atkRot);
  if (weaponStar >= 5) {
    ctx.shadowColor = weaponStar >= 10 ? '#fde047' : weaponStar >= 8 ? '#c084fc' : '#38bdf8';
    ctx.shadowBlur = weaponStar >= 10 ? 18 : 11;
  }
  drawJobWeapon(ctx, job, jobTier);
  ctx.restore();

  ctx.restore();
}

function drawJobWeapon(ctx: CanvasRenderingContext2D, job: JobDef, tier: JobTier) {
  const lenBoost = (tier - 1) * 6;
  if (job.weaponKind === 'sword') {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-3, -3, 12, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(8, -9, 4, 18);
    ctx.fillStyle = tier >= 3 ? '#fef08a' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(12, -5);
    ctx.lineTo(42 + lenBoost, 0);
    ctx.lineTo(12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (job.weaponKind === 'staff') {
    ctx.fillStyle = '#78350f';
    roundRect(ctx, -4, -2.5, 42 + lenBoost, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = job.accentColor;
    ctx.beginPath();
    ctx.arc(40 + lenBoost, 0, 7 + tier, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(38 + lenBoost, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (job.weaponKind === 'bow') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-6, 0, 20 + lenBoost * 0.4, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(0, 19);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-2, -3, 10, 6);
    ctx.fillStyle = tier >= 3 ? '#38bdf8' : '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.lineTo(28 + lenBoost, 0);
    ctx.lineTo(8, 4);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPet(ctx: CanvasRenderingContext2D, pet: PetVisualState, time: number) {
  const bob = Math.sin(time * 5 + pet.hopPhase) * 4;
  ctx.save();
  ctx.translate(pet.x, pet.y + bob);
  ctx.scale(pet.facing, 1);

  // Soft glow
  ctx.fillStyle = pet.accentColor + '44';
  ctx.beginPath();
  ctx.arc(0, -12, 18, 0, Math.PI * 2);
  ctx.fill();

  const petSprite = getPetSprite(pet.kind);
  if (petSprite) {
    // Pet evolution aura ring
    if (pet.level >= 2) {
      ctx.strokeStyle = pet.level >= 3 ? '#fde047' : '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -22, 24 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    const petSize = pet.level >= 3 ? 58 : pet.level >= 2 ? 54 : 50;
    const prevSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(petSprite, -petSize * 0.5, -petSize + 4, petSize, petSize);
    ctx.imageSmoothingEnabled = prevSmoothing;

    if (pet.level >= 3) {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, -petSize + 4);
      ctx.lineTo(-3, -petSize - 3);
      ctx.lineTo(0, -petSize + 2);
      ctx.lineTo(3, -petSize - 3);
      ctx.lineTo(6, -petSize + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // Body
  ctx.fillStyle = pet.primaryColor;
  ctx.beginPath();
  ctx.ellipse(0, -10, 11, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Ears
  ctx.beginPath();
  ctx.arc(-6, -20, 4.5, 0, Math.PI * 2);
  ctx.arc(5, -20, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tail
  ctx.fillStyle = pet.accentColor;
  ctx.beginPath();
  ctx.ellipse(-12, -13, 6, 8, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(5, -12, 2, 0, Math.PI * 2);
  ctx.fill();

  // Pet evolution aura & crown!
  if (pet.level >= 2) {
    ctx.strokeStyle = pet.level >= 3 ? '#fde047' : '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -12, 16 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (pet.level >= 3) {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.lineTo(-3, -31);
    ctx.lineTo(0, -26);
    ctx.lineTo(3, -31);
    ctx.lineTo(6, -24);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawBossTelegraph(ctx: CanvasRenderingContext2D, tg: BossTelegraph, time: number) {
  const ratio = Math.min(1, tg.elapsed / Math.max(0.05, tg.warnTime));
  ctx.save();
  if (tg.kind === 'meteor') {
    const r = tg.w * 0.52;
    ctx.fillStyle = `rgba(249,115,22,${(0.16 + ratio * 0.32).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(tg.x, tg.y - 4, r, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shrinking inner ring telegraph
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(tg.x, tg.y - 4, r * (1.2 - ratio * 0.35), 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Falling ember pillar preview
    ctx.fillStyle = `rgba(251,146,60,${(0.08 + ratio * 0.25).toFixed(3)})`;
    ctx.fillRect(tg.x - 10, tg.y - 340, 20, 340);
  } else if (tg.kind === 'beam') {
    const startX = tg.dir === 1 ? tg.x : tg.x - tg.w;
    ctx.fillStyle = `rgba(244,63,94,${(0.12 + ratio * 0.34).toFixed(3)})`;
    ctx.fillRect(startX, tg.y - tg.h * 0.5, tg.w, tg.h);
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2.5 + Math.sin(time * 28) * 1.2;
    ctx.setLineDash([14, 8]);
    ctx.strokeRect(startX, tg.y - tg.h * 0.5, tg.w, tg.h);
    ctx.setLineDash([]);
    // Center targeting line
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5 + ratio * 3;
    ctx.beginPath();
    ctx.moveTo(startX, tg.y);
    ctx.lineTo(startX + tg.w, tg.y);
    ctx.stroke();
  } else if (tg.kind === 'wave') {
    const spread = tg.w * (0.4 + ratio * 0.9);
    ctx.fillStyle = `rgba(251,146,60,${(0.18 + ratio * 0.35).toFixed(3)})`;
    roundRect(ctx, tg.x - spread, tg.y - 26, spread * 2, 26, 8);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawMonster(
  ctx: CanvasRenderingContext2D,
  mon: MonsterEntity,
  time: number,
  isTarget: boolean,
  isEnraged = false
) {
  ctx.save();
  ctx.translate(mon.x, mon.y);

  // Enraged Boss crimson aura
  if (mon.isBoss && isEnraged) {
    const pulse = 1 + 0.12 * Math.sin(time * 10);
    const aura = ctx.createRadialGradient(0, -mon.h * 0.5, mon.w * 0.2, 0, -mon.h * 0.5, mon.w * 1.05 * pulse);
    aura.addColorStop(0, 'rgba(244,63,94,0.36)');
    aura.addColorStop(1, 'rgba(244,63,94,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -mon.h * 0.5, mon.w * 1.05 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden glow for bonus room monsters / chests
  if (mon.isGolden) {
    const aura = ctx.createRadialGradient(0, -mon.h * 0.45, 6, 0, -mon.h * 0.45, mon.w * 0.85);
    aura.addColorStop(0, 'rgba(253,224,71,0.45)');
    aura.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -mon.h * 0.45, mon.w * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Purple-gold shimmer halo for Mistake Bounty ×3 word monster
  if (mon.isBountyWord) {
    const p = 1 + 0.14 * Math.sin(time * 8);
    const bGlow = ctx.createRadialGradient(0, -mon.h * 0.5, 6, 0, -mon.h * 0.5, mon.w * 1.02 * p);
    bGlow.addColorStop(0, 'rgba(250,204,21,0.34)');
    bGlow.addColorStop(0.55, 'rgba(168,85,247,0.26)');
    bGlow.addColorStop(1, 'rgba(168,85,247,0)');
    ctx.fillStyle = bGlow;
    ctx.beginPath();
    ctx.arc(0, -mon.h * 0.5, mon.w * 1.02 * p, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, -mon.h * 0.5, mon.w * 0.8 * p, mon.h * 0.76 * p, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Elite monster glowing ring
  if (mon.eliteAffix) {
    const eliteColor =
      mon.eliteAffix === 'rich' ? '#facc15' :
      mon.eliteAffix === 'storm' ? '#38bdf8' :
      mon.eliteAffix === 'vampiric' ? '#f43f5e' :
      mon.eliteAffix === 'swift' ? '#34d399' : '#c084fc';
    const aura = ctx.createRadialGradient(0, -mon.h * 0.5, 4, 0, -mon.h * 0.5, mon.w * 0.9);
    aura.addColorStop(0, eliteColor + '55');
    aura.addColorStop(1, eliteColor + '00');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -mon.h * 0.5, mon.w * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 0, mon.w * 0.48, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden resonance target halo
  if (isTarget || mon.isResonanceTarget) {
    const p = 1 + 0.1 * Math.sin(time * 7);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, -mon.h * 0.5, mon.w * 0.72 * p, mon.h * 0.68 * p, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Squash & stretch
  const hop = Math.sin(time * 4.5 + mon.hopPhase);
  const scaleX = 1 + hop * 0.05;
  const scaleY = 1 - hop * 0.05;
  const hitOffset = mon.hitFlash > 0 ? Math.sin(time * 60) * 3 : 0;

  ctx.save();
  ctx.translate(hitOffset, 0);
  ctx.scale(mon.facing * scaleX, scaleY);
  if (mon.isChest) {
    // Festive golden treasure chest monster
    const w = mon.w;
    const h = mon.h * 0.82;
    ctx.fillStyle = mon.hitFlash > 0 ? '#ffffff' : '#b45309';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    roundRect(ctx, -w * 0.5, -h, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-w * 0.5, -h * 0.58, w, 8);
    roundRect(ctx, -8, -h * 0.66, 16, 18, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    const monSprite = getMonsterSprite(mon.archetype.id);
    if (monSprite) {
      const spriteSize = Math.max(mon.w, mon.h) * (mon.isBoss ? 1.56 : 1.25);
      const prevSmoothing = ctx.imageSmoothingEnabled;
      const prevFilter = ctx.filter;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (mon.hitFlash > 0) {
        ctx.filter = 'brightness(2.1) contrast(0.85)';
      }
      ctx.drawImage(monSprite, -spriteSize * 0.5, -spriteSize + 6, spriteSize, spriteSize);
      ctx.filter = prevFilter;
      ctx.imageSmoothingEnabled = prevSmoothing;
    } else {
      drawMonsterShape(ctx, mon.archetype, mon.w, mon.h, mon.hitFlash > 0, time + mon.hopPhase, mon.isBoss);
    }
  }
  ctx.restore();

  // Overhead word / elite / bounty tag
  const eliteLabels: Record<EliteAffix, string> = {
    swift: '疾风',
    armored: '铁甲',
    vampiric: '嗜血',
    storm: '雷环',
    rich: '富豪',
  };
  const labelPrefix = mon.isBountyWord ? 'BOUNTY ×3 · ' : mon.eliteAffix ? `[${eliteLabels[mon.eliteAffix]}] ` : '';
  const overhead = mon.wordText ? `${labelPrefix}${mon.wordText}` : mon.eliteAffix ? `[${eliteLabels[mon.eliteAffix]}] ${mon.archetype.name}` : '';
  if (overhead) {
    const wy = -mon.h - (mon.isBoss ? 48 : 26);
    ctx.font = mon.isBoss
      ? '800 14px system-ui, sans-serif'
      : mon.isBountyWord
        ? '800 12px system-ui, sans-serif'
        : '700 12px system-ui, sans-serif';
    const tw = ctx.measureText(overhead).width + 14;
    ctx.fillStyle = mon.isBountyWord
      ? 'rgba(107,33,168,0.94)'
      : isTarget
        ? 'rgba(251,191,36,0.96)'
        : mon.eliteAffix
          ? 'rgba(88,28,135,0.9)'
          : 'rgba(15,23,42,0.8)';
    roundRect(ctx, -tw / 2, wy - 14, tw, 20, 9);
    ctx.fill();
    if (mon.isBountyWord) {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.fillStyle = isTarget && !mon.isBountyWord ? '#0f172a' : mon.isBountyWord ? '#FEF08A' : '#fef3c7';
    ctx.textAlign = 'center';
    ctx.fillText(overhead, 0, wy);
  }

  // HP bar for damaged normal monsters
  if (!mon.isBoss && mon.hp < mon.maxHp) {
    const bw = Math.max(40, mon.w);
    const by = -mon.h - 14;
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    roundRect(ctx, -bw / 2, by, bw, 6, 3);
    ctx.fill();
    ctx.fillStyle = isTarget ? '#facc15' : '#ef4444';
    roundRect(ctx, -bw / 2 + 1, by + 1, Math.max(0, (bw - 2) * (mon.hp / mon.maxHp)), 4, 2);
    ctx.fill();
  }

  // Stun stars
  if (mon.stunTimer > 0) {
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      drawStarShape(ctx, Math.cos(a) * 24, -mon.h - 18 + Math.sin(a) * 6, 4, 6, 2.5);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawMonsterShape(
  ctx: CanvasRenderingContext2D,
  arch: MonsterArchetype,
  w: number,
  h: number,
  flash: boolean,
  t: number,
  isBoss: boolean
) {
  const body = flash ? '#ffffff' : arch.bodyColor;
  const cap = flash ? '#fef08a' : arch.capColor;
  const r = w * 0.48;

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = isBoss ? 3.2 : 2.2;

  switch (arch.shape) {
    case 'slime': {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(-r, -h, 0, -h);
      ctx.quadraticCurveTo(r, -h, r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -h * 0.65, r * 0.22, h * 0.14, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mushroom': {
      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, -r * 0.5, -h * 0.5, r, h * 0.5, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cap;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.58, r * 1.05, h * 0.42, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(r * 1.05, -h * 0.45);
      ctx.quadraticCurveTo(0, -h * 0.34, -r * 1.05, -h * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Spots
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.4, -h * 0.7, r * 0.17, 0, Math.PI * 2);
      ctx.arc(r * 0.36, -h * 0.68, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bat':
    case 'owl': {
      const flap = Math.sin(t * 10) * 10;
      ctx.fillStyle = cap;
      ctx.beginPath();
      ctx.moveTo(-6, -h * 0.55);
      ctx.quadraticCurveTo(-r * 1.35, -h * 0.9 + flap, -r * 1.15, -h * 0.3 + flap);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, -h * 0.55);
      ctx.quadraticCurveTo(r * 1.35, -h * 0.9 + flap, r * 1.15, -h * 0.3 + flap);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.5, r * 0.72, h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'golem': {
      ctx.fillStyle = body;
      roundRect(ctx, -r * 0.9, -h, r * 1.8, h * 0.95, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cap;
      roundRect(ctx, -r * 0.7, -h * 0.9, r * 1.4, h * 0.25, 6);
      ctx.fill();
      break;
    }
    case 'ghost':
    case 'sprite': {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, -h * 0.58, r * 0.78, Math.PI, 0);
      ctx.lineTo(r * 0.78, -h * 0.08);
      ctx.lineTo(r * 0.3, -h * 0.22);
      ctx.lineTo(0, -h * 0.04);
      ctx.lineTo(-r * 0.3, -h * 0.22);
      ctx.lineTo(-r * 0.78, -h * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      // beetle, crab, fox rounded creature
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.44, r * 0.92, h * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cap;
      ctx.beginPath();
      ctx.arc(0, -h * 0.74, r * 0.52, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  // Boss crown
  if (isBoss) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-18, -h + 4);
    ctx.lineTo(-14, -h - 14);
    ctx.lineTo(-4, -h - 4);
    ctx.lineTo(0, -h - 18);
    ctx.lineTo(6, -h - 4);
    ctx.lineTo(14, -h - 14);
    ctx.lineTo(18, -h + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Cute/fierce eyes
  const eyeY = -h * 0.46;
  ctx.fillStyle = flash ? '#f97316' : arch.eyeColor;
  ctx.beginPath();
  ctx.arc(r * 0.16, eyeY, isBoss ? 5.5 : 3.5, 0, Math.PI * 2);
  ctx.arc(r * 0.5, eyeY, isBoss ? 4.8 : 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBossShield(
  ctx: CanvasRenderingContext2D,
  boss: MonsterEntity,
  shield: BossShieldState,
  time: number
) {
  const bx = boss.x;
  const by = boss.y - boss.h * 0.5;
  ctx.save();

  // Luminous arcane tether beams linking Boss core to every floating rune medallion
  shield.orbs.forEach((orb, idx) => {
    const pulse = 0.35 + 0.25 * Math.sin(time * 5 + idx * 1.7);
    ctx.save();
    ctx.strokeStyle = `rgba(125,211,252,${pulse.toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -time * 28;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(orb.x, orb.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  });

  // Shimmering celestial barrier dome around Boss
  const grad = ctx.createRadialGradient(bx, by, boss.w * 0.26, bx, by, boss.w * 0.98);
  grad.addColorStop(0, 'rgba(56,189,248,0.06)');
  grad.addColorStop(0.82, 'rgba(56,189,248,0.36)');
  grad.addColorStop(1, 'rgba(186,230,253,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(bx, by, boss.w * 0.98, 0, Math.PI * 2);
  ctx.fill();

  // Dual counter-rotating astrolabe rune rings
  ctx.strokeStyle = 'rgba(253,224,71,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 12]);
  ctx.beginPath();
  ctx.arc(bx, by, boss.w * 0.85, -time * 0.9, -time * 0.9 + Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125,211,252,0.88)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.arc(bx, by, boss.w * 0.77, time * 1.4, time * 1.4 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Target CET-6 word plaque framed like an antique brass nameplate
  if (shield.wordChallenge?.word?.word) {
    const wordText = shield.wordChallenge.word.word;
    ctx.save();
    ctx.font = '900 19px system-ui, "PingFang SC", sans-serif';
    const tw = Math.max(108, ctx.measureText(wordText).width + 38);
    const wy = boss.y - boss.h - 48;
    const plaqueGrad = ctx.createLinearGradient(0, wy - 22, 0, wy + 16);
    plaqueGrad.addColorStop(0, 'rgba(15,23,42,0.94)');
    plaqueGrad.addColorStop(1, 'rgba(30,41,59,0.92)');
    ctx.fillStyle = plaqueGrad;
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.8;
    roundRect(ctx, bx - tw * 0.5, wy - 21, tw, 36, 10);
    ctx.fill();
    ctx.stroke();
    // Inner fine hairline trim
    ctx.strokeStyle = 'rgba(254,240,138,0.42)';
    ctx.lineWidth = 1.1;
    roundRect(ctx, bx - tw * 0.5 + 3, wy - 18, tw - 6, 30, 8);
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.textAlign = 'center';
    ctx.fillText(wordText, bx, wy + 4);
    ctx.font = '800 10px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = 'rgba(15,23,42,0.85)';
    ctx.lineWidth = 2.5;
    ctx.strokeText('斩击正确符文球破盾', bx, wy - 27);
    ctx.fillText('斩击正确符文球破盾', bx, wy - 27);
    ctx.restore();
  }

  // Hand-painted celestial rune medallion orbs
  const orbSprite = getInteractiveSprite('rune_orb');
  shield.orbs.forEach((orb, idx) => {
    ctx.save();
    ctx.translate(orb.x, orb.y);
    const pulse = 1 + 0.06 * Math.sin(time * 5.6 + idx * 1.4);
    ctx.scale(pulse, pulse);

    // Subtle outer glow aura
    ctx.shadowColor = orb.hitFlash > 0 ? '#FFFFFF' : '#38BDF8';
    ctx.shadowBlur = orb.hitFlash > 0 ? 22 : 14;

    if (orbSprite) {
      const spriteSize = orb.radius * 2.55;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (orb.hitFlash > 0) {
        ctx.filter = 'brightness(1.8)';
      }
      ctx.drawImage(orbSprite, -spriteSize * 0.5, -spriteSize * 0.5, spriteSize, spriteSize);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = orb.hitFlash > 0 ? '#ffffff' : 'rgba(15,23,42,0.92)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, orb.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Crisp legible label over calm midnight-sapphire medallion core
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(12,18,34,0.88)';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#FDE047';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.strokeText(`斩 ${idx + 1}`, 0, -9);
    ctx.fillText(`斩 ${idx + 1}`, 0, -9);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 12.5px "PingFang SC", system-ui, sans-serif';
    const short = orb.label.length > 7 ? `${orb.label.slice(0, 6)}…` : orb.label;
    ctx.strokeText(short, 0, 10);
    ctx.fillText(short, 0, 10);
    ctx.restore();
  });

  ctx.restore();
}

function drawSlashEffect(ctx: CanvasRenderingContext2D, s: SlashEffect) {
  const ratio = Math.max(0, s.life / s.maxLife);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(s.facing, 1);
  ctx.globalAlpha = ratio;

  if (s.kind === 'pillar') {
    // Celestial Starfall beam with layered outer aura, hot core & impact flares
    const w = s.radius * (0.42 + 0.58 * (1 - ratio));
    const outerGrad = ctx.createLinearGradient(0, -440, 0, 48);
    outerGrad.addColorStop(0, s.color + '00');
    outerGrad.addColorStop(0.4, s.color + 'AA');
    outerGrad.addColorStop(1, s.color);
    ctx.fillStyle = outerGrad;
    ctx.fillRect(-w * 0.65, -440, w * 1.3, 480);

    const coreGrad = ctx.createLinearGradient(0, -400, 0, 42);
    coreGrad.addColorStop(0, '#FFFFFF00');
    coreGrad.addColorStop(0.55, s.accent + 'EE');
    coreGrad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(-w * 0.25, -400, w * 0.5, 438);

    // Expanding dual ground shock rings
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 4.5 * ratio;
    ctx.beginPath();
    ctx.ellipse(0, 14, w * 1.25, 16 * (0.6 + 0.6 * (1 - ratio)), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2 * ratio;
    ctx.beginPath();
    ctx.ellipse(0, 14, w * 0.85, 10 * (0.6 + 0.5 * (1 - ratio)), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (s.kind === 'cross') {
    // Crisp dual-blade X-slash with central star flash
    const len = s.radius * (0.86 + 0.24 * (1 - ratio));
    ctx.lineCap = 'round';
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 13 * ratio;
    ctx.beginPath();
    ctx.moveTo(-len * 0.68, -len * 0.56);
    ctx.lineTo(len * 0.68, len * 0.56);
    ctx.moveTo(-len * 0.68, len * 0.56);
    ctx.lineTo(len * 0.68, -len * 0.56);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.8 * ratio;
    ctx.stroke();
    ctx.fillStyle = s.accent;
    drawStarShape(ctx, 0, 0, 4, 16 * ratio, 4 * ratio);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (s.kind === 'shockwave' || s.kind === 'burst') {
    const rad = s.radius * (1.2 - ratio * 0.62);
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 11 * ratio;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 4.5 * ratio;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2 * ratio;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.94, -0.5, 0.7);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else {
    // Tapered anime-style crescent blade ribbon with bright white leading edge
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius + 8 * ratio, -Math.PI * 0.54, Math.PI * 0.44);
    ctx.arc(-10 * ratio, 0, Math.max(4, s.radius - 10 * ratio), Math.PI * 0.42, -Math.PI * 0.52, true);
    ctx.closePath();
    ctx.fill();

    // Inner white-hot highlight blade edge
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 5 * ratio;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(2, 0, s.radius + 2 * ratio, -Math.PI * 0.46, Math.PI * 0.36);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2 * ratio;
    ctx.beginPath();
    ctx.arc(3, 0, s.radius + 4 * ratio, -Math.PI * 0.32, Math.PI * 0.24);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, time: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  if (p.kind === 'arrow' || p.kind === 'feather') {
    const isFeather = p.kind === 'feather';
    // Luminous motion tail ribbon
    const tailGrad = ctx.createLinearGradient(-44, 0, 12, 0);
    tailGrad.addColorStop(0, p.color + '00');
    tailGrad.addColorStop(1, isFeather ? 'rgba(134,239,172,0.75)' : p.color + 'CC');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-44, -1);
    ctx.lineTo(12, -4.5);
    ctx.lineTo(12, 4.5);
    ctx.lineTo(-44, 1);
    ctx.closePath();
    ctx.fill();

    // Shaft
    ctx.strokeStyle = isFeather ? '#166534' : '#5C2E12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();

    // Fletching feathers at tail
    ctx.fillStyle = isFeather ? '#4ADE80' : '#FEF3C7';
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-10, -5.5);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 5.5);
    ctx.closePath();
    ctx.fill();

    // Faceted glowing arrowhead
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(7, -6);
    ctx.lineTo(10, 0);
    ctx.lineTo(7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'bossWave') {
    // Jumpable fiery magma ground shockwave crest with inner white-gold heat core
    ctx.shadowColor = '#F97316';
    ctx.shadowBlur = 14;
    const waveGrad = ctx.createLinearGradient(0, -p.radius * 1.6, 0, p.radius);
    waveGrad.addColorStop(0, '#FEF08A');
    waveGrad.addColorStop(0.45, p.color);
    waveGrad.addColorStop(1, '#7C2D12');
    ctx.fillStyle = waveGrad;
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-p.radius * 1.15, p.radius * 0.9);
    ctx.quadraticCurveTo(0, -p.radius * 1.7, p.radius * 1.15, p.radius * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.moveTo(-p.radius * 0.45, p.radius * 0.8);
    ctx.quadraticCurveTo(0, -p.radius * 0.9, p.radius * 0.45, p.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (p.kind === 'star' || p.kind === 'petSpark') {
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.rotate(time * 10);
    // Faint echo star
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.save();
    ctx.rotate(-0.45);
    drawStarShape(ctx, 0, 0, 4, p.radius * 1.55, p.radius * 0.42);
    ctx.fill();
    ctx.restore();
    // Main faceted star shuriken
    ctx.fillStyle = p.color;
    drawStarShape(ctx, 0, 0, 4, p.radius * 1.5, p.radius * 0.52);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawStarShape(ctx, 0, 0, 4, p.radius * 0.72, p.radius * 0.3);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (p.kind === 'wave') {
    // Multi-layered energy sword wave crescent
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-8, 0, p.radius * 1.35, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-6, 0, p.radius * 1.38, -Math.PI * 0.34, Math.PI * 0.34);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else {
    const grad = ctx.createRadialGradient(0, 0, 1.5, 0, 0, p.radius * 1.7);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.4, p.color);
    grad.addColorStop(1, p.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLootDrop(ctx: CanvasRenderingContext2D, drop: LootDrop, time: number) {
  const bob = drop.grounded ? Math.sin(time * 5 + drop.bobPhase) * 3 : 0;
  ctx.save();
  ctx.translate(drop.x, drop.y + bob);

  // Soft ground drop shadow
  if (drop.grounded) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, -bob, drop.kind === 'coin' ? 8 : 11, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (drop.kind === 'coin') {
    const img = getInteractiveSprite('loot_coin');
    if (img) {
      const spinX = 0.72 + Math.abs(Math.cos(time * 4.5 + drop.bobPhase)) * 0.28;
      ctx.save();
      ctx.translate(0, -13);
      ctx.scale(spinX, 1);
      ctx.drawImage(img, -14, -14, 28, 28);
      ctx.restore();
    } else {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -10, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(-1.5, -14, 3, 8);
    }
  } else if (drop.kind === 'gem') {
    const img = getInteractiveSprite('loot_gem');
    if (img) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.drawImage(img, -15, -30, 30, 30);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(10, -10);
      ctx.lineTo(0, 0);
      ctx.lineTo(-10, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (drop.kind === 'hpOrb') {
    const img = getInteractiveSprite('loot_potion_red');
    if (img) {
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 8;
      ctx.drawImage(img, -14, -28, 28, 28);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(-2.5, -12.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (drop.kind === 'mpOrb') {
    const img = getInteractiveSprite('loot_potion_blue');
    if (img) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8;
      ctx.drawImage(img, -14, -28, 28, 28);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(0, -10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bfdbfe';
      ctx.beginPath();
      ctx.arc(-2.5, -12.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (drop.kind === 'scroll') {
    // Distinct hand-painted enchantment scroll drop with cyan starlight glow
    const img = getInteractiveSprite('loot_scroll');
    const ray = ctx.createRadialGradient(0, -18, 2, 0, -18, 26);
    ray.addColorStop(0, 'rgba(125,211,252,0.52)');
    ray.addColorStop(1, 'rgba(125,211,252,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.arc(0, -18, 26, 0, Math.PI * 2);
    ctx.fill();
    if (img) {
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(Math.sin(time * 3.2 + drop.bobPhase) * 0.08);
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.drawImage(img, -19, -19, 38, 38);
      ctx.shadowBlur = 0;
      ctx.restore();
    } else {
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      roundRect(ctx, -10, -24, 20, 14, 4);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Treasure chest / equipment relic drop
    const ray = ctx.createRadialGradient(0, -19, 2, 0, -19, 28);
    ray.addColorStop(0, 'rgba(253,224,71,0.45)');
    ray.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.arc(0, -19, 28, 0, Math.PI * 2);
    ctx.fill();
    const img = getInteractiveSprite('loot_chest');
    if (img) {
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 12;
      ctx.drawImage(img, -20, -37, 40, 40);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      roundRect(ctx, -10, -18, 20, 16, 4);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Gentle floating star sparkle for rare drops (gem / scroll / chest)
  if (drop.kind === 'gem' || drop.kind === 'scroll' || drop.kind === 'chest') {
    const spProg = (time * 1.4 + drop.bobPhase) % 1;
    ctx.save();
    ctx.globalAlpha = Math.sin(spProg * Math.PI) * 0.9;
    ctx.fillStyle = drop.kind === 'scroll' ? '#7DD3FC' : '#FEF08A';
    drawStarShape(ctx, Math.sin(spProg * 8 + drop.bobPhase) * 12, -10 - spProg * 28, 4, 4.2, 1.5);
    ctx.fill();
    ctx.restore();
  }

  // Subtle stealth English micro-tag above special drops (20% passive exposure!)
  if (drop.word && (drop.kind === 'gem' || drop.kind === 'scroll' || drop.kind === 'chest')) {
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeText(drop.word.word, 0, drop.kind === 'chest' ? -44 : -34);
    ctx.fillStyle = drop.kind === 'scroll' ? '#7dd3fc' : '#fef08a';
    ctx.fillText(drop.word.word, 0, drop.kind === 'chest' ? -44 : -34);
  }
  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle) {
  const alpha = pt.alpha * Math.max(0, pt.life / pt.maxLife);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pt.color;
  ctx.strokeStyle = pt.color;
  if (pt.shape === 'star') {
    drawStarShape(ctx, pt.x, pt.y, 4, pt.size * 1.4, pt.size * 0.55);
    ctx.fill();
  } else if (pt.shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - pt.size);
    ctx.lineTo(pt.x + pt.size, pt.y);
    ctx.lineTo(pt.x, pt.y + pt.size);
    ctx.lineTo(pt.x - pt.size, pt.y);
    ctx.closePath();
    ctx.fill();
  } else if (pt.shape === 'ring') {
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (2 - pt.life / pt.maxLife), 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloatingText(ctx: CanvasRenderingContext2D, ft: FloatingText) {
  const ratio = Math.max(0, ft.life / ft.maxLife);
  const scale = ft.isCrit ? 1 + (1 - Math.min(1, ratio * 3)) * 0.25 : 1;
  ctx.save();
  ctx.translate(ft.x, ft.y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, ratio * 1.6);
  ctx.textAlign = 'center';
  ctx.font = `900 ${ft.size}px system-ui, "PingFang SC", sans-serif`;
  ctx.strokeStyle = ft.stroke;
  ctx.lineWidth = ft.isCrit ? 5 : 3.5;
  ctx.lineJoin = 'round';
  ctx.strokeText(ft.text, 0, 0);
  ctx.fillStyle = ft.color;
  ctx.fillText(ft.text, 0, 0);
  if (ft.subtext) {
    ctx.font = '800 12px "PingFang SC", system-ui, sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeText(ft.subtext, 0, 15);
    ctx.fillStyle = '#fef9c3';
    ctx.fillText(ft.subtext, 0, 15);
  }
  ctx.restore();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  ctx.moveTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
  for (let i = 0; i < spikes; i++) {
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
  }
  ctx.closePath();
}

export function render3DOverlay(
  d: RenderContextData,
  project: (wx: number, wy: number, zOffset?: number) => { x: number; y: number },
): void {
  const { ctx, viewW, viewH, time, map, player, monsters, bossShield, drops, floatingTexts, nearbyNpc, nearbyPortal } = d;
  ctx.save();
  ctx.clearRect(0, 0, viewW, viewH);

  // Moving platform directional cues
  for (const plat of map.platforms) {
    if (!plat.moveAxis || !(plat.moveRange && plat.moveRange > 0)) continue;
    const p = project(plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, 0.25);
    if (p.x < -1000 || p.x < -40 || p.x > viewW + 40) continue;
    ctx.save();
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15,23,42,0.85)';
    const arrow = plat.moveAxis === 'x' ? '⇄' : '⇅';
    ctx.strokeText(arrow, p.x, p.y + 4);
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(arrow, p.x, p.y + 4);
    ctx.restore();
  }

  // Portals: crisp floating destination nameplate + interact cue
  for (const pt of map.portals) {
    const p = project(pt.x, pt.y - 118, 0);
    if (p.x < -1000 || p.x < -120 || p.x > viewW + 120) continue;
    const isNear = nearbyPortal?.id === pt.id;
    ctx.save();
    ctx.font = '800 12px "PingFang SC", system-ui, sans-serif';
    const label = isNear ? `↑/W · ${pt.label}` : pt.label;
    const tw = Math.max(76, ctx.measureText(label).width + 22);
    ctx.fillStyle = isNear ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.72)';
    ctx.strokeStyle = isNear ? '#fde047' : pt.color;
    ctx.lineWidth = isNear ? 2.2 : 1.4;
    roundRect(ctx, p.x - tw * 0.5, p.y - 13, tw, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isNear ? '#fef08a' : '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(label, p.x, p.y + 4);
    ctx.restore();
  }

  // NPCs: name, interaction prompt & nearby greeting bubble
  for (const npc of map.npcs) {
    const p = project(npc.x, npc.y - 84, 0);
    if (p.x < -1000 || p.x < -100 || p.x > viewW + 100) continue;
    const isNear = nearbyNpc?.id === npc.id;
    ctx.save();
    const label = isNear ? `[F] ${npc.name}` : npc.name;
    ctx.font = '800 12px "PingFang SC", system-ui, sans-serif';
    const tw = Math.max(66, ctx.measureText(label).width + 20);
    ctx.fillStyle = isNear ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.68)';
    ctx.strokeStyle = isNear ? '#fde047' : npc.accentColor;
    ctx.lineWidth = isNear ? 2.2 : 1.2;
    roundRect(ctx, p.x - tw * 0.5, p.y - 12, tw, 22, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isNear ? '#fef08a' : '#f1f5f9';
    ctx.textAlign = 'center';
    ctx.fillText(label, p.x, p.y + 3.5);
    if (isNear && npc.greeting) {
      const gText = npc.greeting.length > 26 ? `${npc.greeting.slice(0, 25)}…` : npc.greeting;
      ctx.font = '700 11px "PingFang SC", system-ui, sans-serif';
      const gw = Math.min(260, ctx.measureText(gText).width + 18);
      ctx.fillStyle = 'rgba(255,251,235,0.94)';
      ctx.strokeStyle = npc.accentColor;
      ctx.lineWidth = 1.4;
      roundRect(ctx, p.x - gw * 0.5, p.y - 40, gw, 22, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillText(gText, p.x, p.y - 25.5);
    }
    ctx.restore();
  }

  // Player overhead title badge
  if (d.playerTitleLabel) {
    const p = project(player.x, player.y - 84, 0.12);
    if (p.x > -1000) {
      ctx.save();
      ctx.font = '800 11px "PingFang SC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15,23,42,0.85)';
      ctx.strokeText(d.playerTitleLabel, p.x, p.y);
      ctx.fillStyle = d.playerTitleColor || '#fef08a';
      ctx.fillText(d.playerTitleLabel, p.x, p.y);
      ctx.restore();
    }
  }

  // Monsters & Bosses: HP bars, Bounty/Elite tags, Resonance word plaques & Execute hint
  for (const mon of monsters) {
    if (mon.hp <= 0) continue;
    const headOffset = mon.isBoss ? mon.h + 38 : mon.h + 26;
    const p = project(mon.x, mon.y - headOffset, 0.08);
    if (p.x < -1000 || p.x < -120 || p.x > viewW + 120) continue;
    const ratio = Math.max(0, Math.min(1, mon.hp / Math.max(1, mon.maxHp)));

    // HP bar (non-boss or hurt)
    if (!mon.isBoss) {
      const bw = 46;
      ctx.fillStyle = 'rgba(15,23,42,0.82)';
      roundRect(ctx, p.x - bw * 0.5, p.y, bw, 6, 3);
      ctx.fill();
      ctx.fillStyle = mon.isBountyWord ? '#facc15' : mon.isResonanceTarget ? '#38bdf8' : ratio < 0.28 ? '#fb7185' : '#4ade80';
      if (ratio > 0) {
        roundRect(ctx, p.x - bw * 0.5 + 1, p.y + 1, Math.max(2, (bw - 2) * ratio), 4, 2);
        ctx.fill();
      }
    }

    // Bounty or Execute prompt (matches engine.ts <= 0.22 execute threshold)
    const canExecute = !mon.isBoss && ratio <= 0.22 && ratio > 0;
    if (mon.isBountyWord) {
      ctx.save();
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(44,26,16,0.9)';
      ctx.strokeText('BOUNTY ×3', p.x, p.y - 6);
      ctx.fillStyle = '#fde047';
      ctx.fillText('BOUNTY ×3', p.x, p.y - 6);
      ctx.restore();
    } else if (canExecute) {
      ctx.save();
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15,23,42,0.9)';
      ctx.strokeText('[F] 斩杀', p.x, p.y - 6);
      ctx.fillStyle = '#fda4af';
      ctx.fillText('[F] 斩杀', p.x, p.y - 6);
      ctx.restore();
    }

    // CET-6 Word tag floating cleanly above resonance/word monsters
    if (mon.wordText && !mon.isBoss) {
      const yOff = mon.isBountyWord || canExecute ? -20 : -8;
      ctx.save();
      ctx.font = '800 12px system-ui, "PingFang SC", sans-serif';
      const tw = Math.max(58, ctx.measureText(mon.wordText).width + 18);
      ctx.fillStyle = mon.isResonanceTarget ? 'rgba(14,116,144,0.92)' : 'rgba(15,23,42,0.82)';
      ctx.strokeStyle = mon.isResonanceTarget ? '#7dd3fc' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = mon.isResonanceTarget ? 2 : 1;
      roundRect(ctx, p.x - tw * 0.5, p.y + yOff - 16, tw, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mon.isResonanceTarget ? '#fef08a' : '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.fillText(mon.wordText, p.x, p.y + yOff - 2);
      ctx.restore();
    }
  }

  // Boss Telegraph countdown warning labels
  if (bossShield?.telegraphs?.length) {
    for (const tg of bossShield.telegraphs) {
      if (tg.resolved) continue;
      const remain = Math.max(0, tg.warnTime - tg.elapsed);
      const tx = tg.kind === 'meteor' ? tg.x : tg.x + tg.w * 0.5;
      const ty = tg.kind === 'meteor' ? tg.y - 42 : tg.y - 26;
      const tp = project(tx, ty, 0.35);
      if (tp.x < -1000 || tp.x < -120 || tp.x > viewW + 120) continue;
      const label =
        tg.kind === 'meteor'
          ? `☄ 陨石 ${remain.toFixed(1)}s`
          : tg.kind === 'beam'
            ? `⚡ 光束 ${remain.toFixed(1)}s`
            : `🔥 震波 ${remain.toFixed(1)}s`;
      ctx.save();
      ctx.font = '900 12px "PingFang SC", system-ui, sans-serif';
      const tw = Math.max(82, ctx.measureText(label).width + 18);
      ctx.fillStyle = 'rgba(127,29,29,0.9)';
      ctx.strokeStyle = tg.elapsed / Math.max(0.01, tg.warnTime) > 0.72 ? '#fef08a' : '#fb7185';
      ctx.lineWidth = 2;
      roundRect(ctx, tp.x - tw * 0.5, tp.y - 12, tw, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef2f2';
      ctx.textAlign = 'center';
      ctx.fillText(label, tp.x, tp.y + 3.5);
      ctx.restore();
    }
  }

  // Boss Shield Target Word Plaque & Orbiting Rune Orb Labels
  const bossMon = monsters.find((m) => m.isBoss && m.hp > 0);
  if (bossShield?.active && bossMon) {
    if (bossShield.wordChallenge?.word?.word) {
      const bp = project(bossMon.x, bossMon.y - bossMon.h - 68, 0.2);
      if (bp.x > -1000) {
        const wordText = bossShield.wordChallenge.word.word;
        ctx.save();
        ctx.font = '900 18px system-ui, "PingFang SC", sans-serif';
        const tw = Math.max(108, ctx.measureText(wordText).width + 36);
        ctx.fillStyle = 'rgba(15,23,42,0.92)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.6;
        roundRect(ctx, bp.x - tw * 0.5, bp.y - 20, tw, 34, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(wordText, bp.x, bp.y + 4);
        ctx.font = '800 10px "PingFang SC", system-ui, sans-serif';
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = 'rgba(15,23,42,0.9)';
        ctx.lineWidth = 2.5;
        ctx.strokeText('斩击正确符文球破盾', bp.x, bp.y - 26);
        ctx.fillText('斩击正确符文球破盾', bp.x, bp.y - 26);
        ctx.restore();
      }
    }
    bossShield.orbs.forEach((orb, idx) => {
      const op = project(orb.x, orb.y, 0.45);
      if (op.x < -1000) return;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(12,18,34,0.92)';
      ctx.lineWidth = 3;
      ctx.fillStyle = '#fde047';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.strokeText(`斩 ${idx + 1}`, op.x, op.y - 8);
      ctx.fillText(`斩 ${idx + 1}`, op.x, op.y - 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12.5px "PingFang SC", system-ui, sans-serif';
      const short = orb.label.length > 7 ? `${orb.label.slice(0, 6)}…` : orb.label;
      ctx.strokeText(short, op.x, op.y + 10);
      ctx.fillText(short, op.x, op.y + 10);
      ctx.restore();
    });
  }

  // Subtle stealth English micro-tag above rare loot drops
  for (const drop of drops) {
    if (drop.word && (drop.kind === 'gem' || drop.kind === 'scroll' || drop.kind === 'chest')) {
      const dp = project(drop.x, drop.y - 36, 0.2);
      if (dp.x < -1000 || dp.x < -100 || dp.x > viewW + 100) continue;
      ctx.save();
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15,23,42,0.88)';
      ctx.strokeText(drop.word.word, dp.x, dp.y);
      ctx.fillStyle = drop.kind === 'scroll' ? '#7dd3fc' : '#fef08a';
      ctx.fillText(drop.word.word, dp.x, dp.y);
      ctx.restore();
    }
  }

  // Floating combat texts projected cleanly to 3D actor positions
  for (const ft of floatingTexts) {
    const fp = project(ft.x, ft.y, 0.5);
    if (fp.x < -1000) continue;
    drawFloatingText(ctx, { ...ft, x: fp.x, y: fp.y });
  }

  // Dynamic speed lines on high combo (S/SS/SSS feel!)
  if ((d.combo ?? 0) >= 15) {
    ctx.save();
    ctx.strokeStyle = (d.combo ?? 0) >= 28 ? 'rgba(253,224,71,0.22)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const sy = ((i * 97 + time * 420) % viewH);
      const len = 48 + (i % 3) * 28;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(len, sy + 6);
      ctx.moveTo(viewW, sy);
      ctx.lineTo(viewW - len, sy - 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Low-HP crimson pulse vignette
  if (d.hpRatio !== undefined && d.hpRatio > 0 && d.hpRatio < 0.3) {
    const pulse = 0.22 + Math.sin(time * 7) * 0.08;
    const vig = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewH * 0.25, viewW * 0.5, viewH * 0.5, viewW * 0.62);
    vig.addColorStop(0, 'rgba(225,29,72,0)');
    vig.addColorStop(1, `rgba(225,29,72,${pulse.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Brief impact flash overlay
  if (d.screenFlashAlpha && d.screenFlashAlpha > 0.01) {
    ctx.fillStyle = d.screenFlashColor || '#ffffff';
    ctx.globalAlpha = Math.min(0.42, d.screenFlashAlpha);
    ctx.fillRect(0, 0, viewW, viewH);
  }

  ctx.restore();
}

