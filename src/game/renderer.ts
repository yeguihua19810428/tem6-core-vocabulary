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
    drawPlatform(ctx, plat, biome);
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
  biome: BiomeTheme
) {
  const { x, y, w, h, style } = plat;
  if (style === 'ground' || !plat.oneWay) {
    // Deep earth fill with vertical depth gradient
    const earthGrad = ctx.createLinearGradient(0, y + 8, 0, y + h + 96);
    earthGrad.addColorStop(0, biome.groundFill);
    earthGrad.addColorStop(1, 'rgba(15,23,42,0.72)');
    ctx.fillStyle = earthGrad;
    roundRect(ctx, x, y + 8, w, h + 120, 4);
    ctx.fill();

    // Subtle stone strata with warm top bevels
    for (let sx = x + 16; sx < x + w - 20; sx += 72) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      roundRect(ctx, sx, y + 28, 38, 15, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(ctx, sx + 3, y + 29, 32, 3, 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      roundRect(ctx, sx + 22, y + 54, 30, 12, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, sx + 25, y + 55, 24, 3, 2);
      ctx.fill();
    }

    // Lush cap with crisp storybook indigo ink edge
    ctx.fillStyle = biome.groundCap;
    roundRect(ctx, x - 3, y, w + 6, 19, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,24,48,0.68)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Scalloped overhang tufts with darker underside bevel
    for (let tx = x + 12; tx < x + w - 12; tx += 28) {
      ctx.fillStyle = 'rgba(15,23,42,0.22)';
      ctx.beginPath();
      ctx.arc(tx, y + 18, 9, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = biome.groundAccent;
      ctx.beginPath();
      ctx.arc(tx, y + 16, 8, 0, Math.PI);
      ctx.fill();
    }

    // Crisp sunlight highlight rim & tiny grass blades
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    roundRect(ctx, x + 5, y + 2.5, w - 10, 4, 2);
    ctx.fill();
    ctx.strokeStyle = biome.groundCap;
    ctx.lineWidth = 2;
    for (let gx = x + 28; gx < x + w - 28; gx += 64) {
      ctx.beginPath();
      ctx.moveTo(gx, y + 1);
      ctx.quadraticCurveTo(gx - 3, y - 6, gx - 5, y - 8);
      ctx.moveTo(gx + 3, y + 1);
      ctx.quadraticCurveTo(gx + 6, y - 5, gx + 8, y - 7);
      ctx.stroke();
    }
    return;
  }

  // One-way floating platform / bridge with storybook outline
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;

  const platGrad = ctx.createLinearGradient(0, y + 5, 0, y + h + 5);
  platGrad.addColorStop(0, biome.platformFill);
  platGrad.addColorStop(1, 'rgba(15,23,42,0.68)');
  ctx.fillStyle = platGrad;
  roundRect(ctx, x, y + 5, w, h, 8);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(20,24,48,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y + 5, w, h, 8);
  ctx.stroke();

  // Plank/stone ticks
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let px = x + 22; px < x + w - 14; px += 38) {
    ctx.fillRect(px, y + 10, 3, h - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(px + 3, y + 10, 2, h - 8);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
  }

  // Top grass/stone lip with crisp ink stroke
  ctx.fillStyle = plat.moveAxis ? '#38bdf8' : biome.platformCap;
  roundRect(ctx, x - 4, y, w + 8, 13, 6.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,48,0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  roundRect(ctx, x + 6, y + 2.5, w - 12, 3, 1.5);
  ctx.fill();
  if (plat.moveAxis) {
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(plat.moveAxis === 'x' ? '⇄' : '⇅', x + w / 2, y + h - 3);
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
  const pulse = barrel.hitFlash > 0 ? 1.12 : 1 + Math.sin(time * 5 + barrel.id) * 0.025;
  ctx.scale(pulse, 2 - pulse);

  // Soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing red danger halo
  const dangerGlow = ctx.createRadialGradient(0, -24, 6, 0, -24, 42);
  dangerGlow.addColorStop(0, barrel.hp <= 1 ? 'rgba(251,146,60,0.55)' : 'rgba(244,63,94,0.28)');
  dangerGlow.addColorStop(1, 'rgba(244,63,94,0)');
  ctx.fillStyle = dangerGlow;
  ctx.beginPath();
  ctx.arc(0, -24, 42, 0, Math.PI * 2);
  ctx.fill();

  // Crimson star-barrel body
  ctx.fillStyle = barrel.hitFlash > 0 ? '#FEF08A' : '#B91C1C';
  ctx.strokeStyle = '#450A0A';
  ctx.lineWidth = 2.5;
  roundRect(ctx, -18, -42, 36, 42, 9);
  ctx.fill();
  ctx.stroke();

  // Gold iron bands
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-18, -32, 36, 5);
  ctx.fillRect(-18, -14, 36, 5);

  // Hazard diamond icon
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(7, -21);
  ctx.lineTo(0, -14);
  ctx.lineTo(-7, -21);
  ctx.closePath();
  ctx.fill();

  // Burning fuse spark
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
  const pulse = 1 + (1 - ratio) * 0.28 + Math.sin(time * 26) * 0.08;

  // Blast preview ring
  ctx.strokeStyle = `rgba(251,146,60,${(0.25 + (1 - ratio) * 0.55).toFixed(3)})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, bomb.radius * (0.4 + (1 - ratio) * 0.6), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Bomb orb
  ctx.scale(pulse, pulse);
  ctx.fillStyle = ratio < 0.3 && Math.floor(time * 24) % 2 === 0 ? '#FEF08A' : '#1E293B';
  ctx.strokeStyle = '#FB923C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F97316';
  drawStarShape(ctx, 0, -14, 4, 6, 2.5);
  ctx.fill();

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
  ctx.save();
  if (kind === 'rope') {
    ctx.strokeStyle = biome.ropeColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, yTop);
    const sway = Math.sin(time * 1.4 + x * 0.01) * 2;
    ctx.quadraticCurveTo(x + sway, (yTop + yBottom) / 2, x, yBottom);
    ctx.stroke();

    // Knots
    ctx.fillStyle = '#fef3c7';
    for (let y = yTop + 26; y < yBottom - 16; y += 34) {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = biome.ropeColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 13, yTop);
    ctx.lineTo(x - 13, yBottom);
    ctx.moveTo(x + 13, yTop);
    ctx.lineTo(x + 13, yBottom);
    ctx.stroke();

    ctx.lineWidth = 4;
    for (let y = yTop + 14; y < yBottom - 8; y += 22) {
      ctx.beginPath();
      ctx.moveTo(x - 13, y);
      ctx.lineTo(x + 13, y);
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
  ctx.save();
  // Shimmering barrier around boss
  const grad = ctx.createRadialGradient(
    boss.x,
    boss.y - boss.h * 0.5,
    boss.w * 0.3,
    boss.x,
    boss.y - boss.h * 0.5,
    boss.w * 0.95
  );
  grad.addColorStop(0, 'rgba(56,189,248,0.08)');
  grad.addColorStop(0.85, 'rgba(56,189,248,0.34)');
  grad.addColorStop(1, 'rgba(186,230,253,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y - boss.h * 0.5, boss.w * 0.95, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(125,211,252,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(boss.x, boss.y - boss.h * 0.5, boss.w * 0.78, time * 1.5, time * 1.5 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Target CET-6 word halo above Boss when shield is active
  if (shield.wordChallenge?.word?.word) {
    const wordText = shield.wordChallenge.word.word;
    ctx.save();
    ctx.font = '900 18px system-ui, "PingFang SC", sans-serif';
    const tw = Math.max(96, ctx.measureText(wordText).width + 32);
    const wy = boss.y - boss.h - 46;
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    roundRect(ctx, boss.x - tw * 0.5, wy - 20, tw, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(wordText, boss.x, wy + 4);
    ctx.font = '700 10px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('斩击正确符文球破盾', boss.x, wy - 26);
    ctx.restore();
  }

  // Floating rune orbs (action slash-to-break!)
  shield.orbs.forEach((orb, idx) => {
    ctx.save();
    ctx.translate(orb.x, orb.y);
    const pulse = 1 + 0.08 * Math.sin(time * 6 + idx);
    ctx.shadowColor = orb.hitFlash > 0 ? '#ffffff' : '#38bdf8';
    ctx.shadowBlur = 14;
    ctx.fillStyle = orb.hitFlash > 0 ? '#ffffff' : 'rgba(15,23,42,0.92)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#fde047';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`斩 ${idx + 1}`, 0, -10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "PingFang SC", system-ui, sans-serif';
    const short = orb.label.length > 7 ? `${orb.label.slice(0, 6)}…` : orb.label;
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
    // Celestial Starfall beam with luminous inner core
    const w = s.radius * (0.42 + 0.58 * (1 - ratio));
    const outerGrad = ctx.createLinearGradient(0, -420, 0, 48);
    outerGrad.addColorStop(0, s.color + '00');
    outerGrad.addColorStop(0.45, s.color + 'AA');
    outerGrad.addColorStop(1, s.color);
    ctx.fillStyle = outerGrad;
    ctx.fillRect(-w * 0.6, -420, w * 1.2, 460);

    const coreGrad = ctx.createLinearGradient(0, -380, 0, 42);
    coreGrad.addColorStop(0, '#FFFFFF00');
    coreGrad.addColorStop(0.6, s.accent + 'DD');
    coreGrad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(-w * 0.24, -380, w * 0.48, 418);

    // Impact ring at base
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 4 * ratio;
    ctx.beginPath();
    ctx.ellipse(0, 14, w * 1.15, 14 * (0.6 + 0.6 * (1 - ratio)), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (s.kind === 'cross') {
    // Crisp dual-blade X-slash for Thief
    const len = s.radius * (0.85 + 0.25 * (1 - ratio));
    ctx.lineCap = 'round';
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 11 * ratio;
    ctx.beginPath();
    ctx.moveTo(-len * 0.65, -len * 0.55);
    ctx.lineTo(len * 0.65, len * 0.55);
    ctx.moveTo(-len * 0.65, len * 0.55);
    ctx.lineTo(len * 0.65, -len * 0.55);
    ctx.stroke();
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 4 * ratio;
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (s.kind === 'shockwave' || s.kind === 'burst') {
    const rad = s.radius * (1.18 - ratio * 0.62);
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 10 * ratio;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 4 * ratio;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else {
    // Tapered glowing crescent slash ribbon
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 16 * ratio;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, -Math.PI * 0.52, Math.PI * 0.44);
    ctx.stroke();
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 6 * ratio;
    ctx.beginPath();
    ctx.arc(5, 0, s.radius * 0.89, -Math.PI * 0.42, Math.PI * 0.34);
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
    ctx.strokeStyle = p.kind === 'feather' ? '#15803d' : '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(8, -5);
    ctx.lineTo(8, 5);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'bossWave') {
    // Jumpable fiery ground shockwave crest
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-p.radius, p.radius * 0.9);
    ctx.quadraticCurveTo(0, -p.radius * 1.45, p.radius, p.radius * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'star' || p.kind === 'petSpark') {
    ctx.fillStyle = p.color;
    ctx.rotate(time * 8);
    drawStarShape(ctx, 0, 0, 4, p.radius * 1.4, p.radius * 0.55);
    ctx.fill();
  } else if (p.kind === 'wave') {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-8, 0, p.radius * 1.3, -Math.PI * 0.38, Math.PI * 0.38);
    ctx.stroke();
  } else {
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 1.5);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, p.color);
    grad.addColorStop(1, p.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.5, 0, Math.PI * 2);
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
  } else {
    // scroll / chest / equipment relic drop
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
