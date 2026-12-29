import { JOB_SPRITE_URLS } from './assets';
import { getPlayerTitle } from './cosmetics';
import { JOBS } from './data';
import type { GameSave, StageSummary } from './types';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function exportBattlePosterPng(summary: StageSummary, save: GameSave): Promise<void> {
  const W = 720;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Starfield night gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.5, '#1e1b4b');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative stars
  for (let i = 0; i < 64; i++) {
    const sx = (i * 197 + 41) % W;
    const sy = (i * 131 + 29) % H;
    const sr = (i % 3) + 0.8;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(253,224,71,0.7)' : 'rgba(226,232,240,0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer gold frame
  ctx.strokeStyle = 'rgba(251,191,36,0.55)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 28);
  ctx.stroke();

  // Top brand header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.font = '800 20px system-ui, "PingFang SC", sans-serif';
  ctx.fillText('星象浮岛 · BATTLE POSTER', W / 2, 82);

  // Title & stage
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, "PingFang SC", sans-serif';
  ctx.fillText(summary.victory ? (summary.isDailyRun ? '每日挑战突破' : '关卡突破') : '惜败撤退', W / 2, 138);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 20px system-ui, "PingFang SC", sans-serif';
  ctx.fillText(
    `${summary.stageName}${summary.clearTimeSec ? ` · ${summary.clearTimeSec}s` : ''}`,
    W / 2,
    174,
  );

  // Hero portrait glow halo
  const halo = ctx.createRadialGradient(W / 2, 340, 30, W / 2, 340, 180);
  halo.addColorStop(0, 'rgba(251,191,36,0.34)');
  halo.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(W / 2, 340, 180, 0, Math.PI * 2);
  ctx.fill();

  const sprite = await loadImage(JOB_SPRITE_URLS[save.job]);
  if (sprite) {
    ctx.drawImage(sprite, W / 2 - 115, 220, 230, 230);
  }

  // Big Rank Stamp
  const rank = summary.styleRank ?? 'A';
  const rankColor =
    rank === 'SSS'
      ? '#e879f9'
      : rank === 'SS'
        ? '#fb7185'
        : rank === 'S'
          ? '#fbbf24'
          : '#38bdf8';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('STYLE RANK', W - 78, 265);
  ctx.fillStyle = rankColor;
  ctx.font = 'italic 900 104px system-ui, sans-serif';
  ctx.fillText(rank, W - 72, 355);

  // Player info line
  const job = JOBS[save.job];
  const title = getPlayerTitle(save.activeTitleId);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7';
  ctx.font = '800 24px system-ui, "PingFang SC", sans-serif';
  ctx.fillText(`${save.playerName} · Lv.${save.level} ${job.tiers[save.jobTier].title}`, W / 2, 488);
  ctx.fillStyle = title.color;
  ctx.font = '700 16px system-ui, "PingFang SC", sans-serif';
  ctx.fillText(`「${title.label} · ${title.englishTag}」`, W / 2, 518);

  // Stats grid
  const stats = [
    { label: '最高连击', value: `${summary.maxCombo}`, color: '#34d399' },
    { label: '讨伐数', value: `${summary.kills}`, color: '#f8fafc' },
    { label: '极限闪避', value: `${summary.dodgeCounters ?? 0}`, color: '#67e8f9' },
    { label: '获得金币', value: `+${summary.coinsGained}`, color: '#fde047' },
  ];
  const cardW = 148;
  const startX = (W - cardW * 4 - 36) / 2;
  stats.forEach((s, i) => {
    const cx = startX + i * (cardW + 12);
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cx, 558, cardW, 96, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 15px system-ui, "PingFang SC", sans-serif';
    ctx.fillText(s.label, cx + cardW / 2, 592);
    ctx.fillStyle = s.color;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(s.value, cx + cardW / 2, 634);
  });

  // Unlocked CET-6 words trophy box
  ctx.fillStyle = 'rgba(15,23,42,0.78)';
  ctx.strokeStyle = 'rgba(56,189,248,0.35)';
  drawRoundedRect(ctx, 52, 686, W - 104, 184, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '800 18px system-ui, "PingFang SC", sans-serif';
  ctx.fillText(
    `战利品 · 顺手解锁 ${summary.wordsMasteredInStage.length} 个六级词魂`,
    78,
    724,
  );
  const words = summary.wordsMasteredInStage.slice(0, 6);
  if (words.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 17px system-ui, "PingFang SC", sans-serif';
    ctx.fillText('纯动作狂飙局！下次满能觉醒可顺手斩获词魂。', 78, 782);
  } else {
    words.forEach((w, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const wx = 78 + col * 290;
      const wy = 768 + row * 38;
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px system-ui, sans-serif';
      const shortM = w.meaning.length > 11 ? `${w.meaning.slice(0, 10)}…` : w.meaning;
      ctx.fillText(`${w.word}`, wx, wy);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 15px system-ui, "PingFang SC", sans-serif';
      ctx.fillText(shortM, wx + 132, wy);
    });
  }

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = '600 15px system-ui, "PingFang SC", sans-serif';
  ctx.fillText('8成爽游 · 2成六级词 · 随时开一局', W / 2, 912);

  // Download PNG
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `star-island-${rank}-${Date.now()}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
