import React, { useMemo, useState } from 'react';
import {
  Map as MapIcon,
  Backpack,
  Home,
  Volume2,
  VolumeX,
  Pause,
  Play,
  RotateCcw,
  Download,
  Flame,
  ShieldAlert,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Lock,
  ClipboardList,
  Zap,
  Gift,
  HelpCircle,
} from 'lucide-react';
import { TutorialCoach } from './TutorialCoach';
import { JOBS, POTION_MAP } from '../../game/data';
import { JOB_SPRITE_URLS, UI_ICON_URLS } from '../../game/assets';
import type {
  GameSave,
  HudSnapshot,
  InputState,
  PotionId,
} from '../../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  save: GameSave;
  onOpenWorldMap: () => void;
  onOpenInventory: (initialTab?: 'gear' | 'skills' | 'class' | 'cosmetics' | 'save') => void;
  onOpenProgression: () => void;
  onOpenCodex: () => void;
  onEnterTown: () => void;
  onTogglePause: () => void;
  onReturnTitle: () => void;
  onToggleAudio: (key: 'bgm' | 'sfx' | 'autoSpeak') => void;
  onUsePotion: (id: PotionId) => void;
  onAnswerChallenge: (idx: number) => void;
  onPickRunBuff: (idx: number) => void;
  onResolveGamble: (idx: number) => void;
  onSkipGamble: () => void;
  onSpeakWord: () => void;
  onInteract: () => void;
  onTriggerPetSkill: () => void;
  onTouchInput: (key: keyof InputState, pressed: boolean) => void;
  onHardReset: () => void;
  onExportSave: () => void;
  renderMode: '3d' | '2d';
  onToggleRenderMode: () => void;
  onOpenGuide: () => void;
  onQuickStartStage: () => void;
  onAdvanceTutorialStep: () => void;
  onSkipTutorial: () => void;
}

function pickBestHpPotion(potions: Record<PotionId, number>): PotionId {
  if (potions['hp-sm'] > 0) return 'hp-sm';
  if (potions['hp-md'] > 0) return 'hp-md';
  if (potions['hp-lg'] > 0) return 'hp-lg';
  if (potions['elixir'] > 0) return 'elixir';
  return 'hp-sm';
}

function pickBestMpPotion(potions: Record<PotionId, number>): PotionId {
  if (potions['mp-sm'] > 0) return 'mp-sm';
  if (potions['elixir'] > 0) return 'elixir';
  return 'mp-sm';
}

const TOAST_TONES: Record<'gold' | 'green' | 'amber' | 'sky', string> = {
  gold: 'border-amber-300/60 bg-slate-950/90 text-amber-200',
  green: 'border-emerald-300/60 bg-slate-950/90 text-emerald-200',
  amber: 'border-orange-300/60 bg-slate-950/90 text-orange-200',
  sky: 'border-sky-300/60 bg-slate-950/90 text-sky-200',
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  save,
  onOpenWorldMap,
  onOpenInventory,
  onOpenProgression,
  onOpenCodex,
  onEnterTown,
  onTogglePause,
  onReturnTitle,
  onToggleAudio,
  onUsePotion,
  onAnswerChallenge,
  onPickRunBuff,
  onResolveGamble,
  onSkipGamble,
  onSpeakWord,
  onInteract,
  onTriggerPetSkill,
  onTouchInput,
  onHardReset,
  onExportSave,
  renderMode,
  onToggleRenderMode,
  onOpenGuide,
  onQuickStartStage,
  onAdvanceTutorialStep,
  onSkipTutorial,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const jobDef = JOBS[hud.player.job];
  const hpPct = Math.max(0, Math.min(100, (hud.player.hp / Math.max(1, hud.player.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (hud.player.mp / Math.max(1, hud.player.maxMp)) * 100));
  const expPct = Math.max(0, Math.min(100, (hud.player.exp / Math.max(1, hud.player.expNext)) * 100));
  const feverPct = Math.max(0, Math.min(100, hud.player.fever));

  const bestHpId = pickBestHpPotion(hud.potions);
  const bestMpId = pickBestMpPotion(hud.potions);
  const totalHpCount = hud.potions['hp-sm'] + hud.potions['hp-md'] + hud.potions['hp-lg'];
  const totalMpCount = hud.potions['mp-sm'] + hud.potions['elixir'];

  const miniW = 148;
  const miniH = 56;
  const miniDots = useMemo(() => {
    const mw = Math.max(1, hud.player.mapW);
    const mh = Math.max(1, hud.player.mapH);
    return {
      px: Math.max(3, Math.min(miniW - 3, (hud.player.x / mw) * miniW)),
      py: Math.max(3, Math.min(miniH - 3, (hud.player.y / mh) * miniH)),
      items: hud.miniEntities.map((e, i) => ({
        key: `${e.kind}-${i}`,
        x: Math.max(2, Math.min(miniW - 2, (e.x / mw) * miniW)),
        y: Math.max(2, Math.min(miniH - 2, (e.y / mh) * miniH)),
        kind: e.kind,
      })),
    };
  }, [hud.miniEntities, hud.player.mapW, hud.player.mapH, hud.player.x, hud.player.y]);

  const bindTouch = (key: keyof InputState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onTouchInput(key, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onTouchInput(key, false);
    },
    onPointerCancel: () => onTouchInput(key, false),
  });

  const challenge = hud.challenge;
  const anyAudioOn = save.audio.bgm || save.audio.sfx;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-2 sm:p-3">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Classic Player Status Frame + Live Tutorial Coach */}
        <div className="flex flex-col items-start">
          <div className="pointer-events-auto flex w-[224px] flex-col gap-1.5 rounded-xl border border-amber-200/20 bg-slate-950/80 p-2.5 text-slate-100 shadow-lg backdrop-blur-md sm:w-[258px]">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 items-center gap-2">
              {!avatarFailed && (
                <span
                  className="flex h-8 w-8 shrink-0 items-end justify-center overflow-hidden rounded-lg border border-white/20"
                  style={{
                    background: `radial-gradient(circle at 50% 65%, ${jobDef.accentColor}40, ${jobDef.primaryColor}28 70%, rgba(15,23,42,0.55))`,
                  }}
                >
                  <img
                    src={JOB_SPRITE_URLS[hud.player.job]}
                    alt={jobDef.name}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-contain"
                  />
                </span>
              )}
              <div className="flex min-w-0 items-baseline gap-1.5">
                <span className="text-xs font-bold tabular-nums text-amber-300">
                  Lv.{hud.player.level}
                </span>
                <span className="truncate text-xs font-semibold text-slate-100">
                  {hud.player.jobTitle}
                </span>
              </div>
            </div>
            {hud.player.canAdvanceJob && (
              <button
                type="button"
                onClick={() => onOpenInventory('class')}
                className="rounded border border-amber-300/70 bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 whitespace-nowrap shrink-0 transition hover:bg-amber-400/35"
              >
                可转职
              </button>
            )}
            {!hud.player.canAdvanceJob && hud.player.skillPoints > 0 && (
              <button
                type="button"
                onClick={() => onOpenInventory('skills')}
                className="rounded border border-sky-300/70 bg-sky-400/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200 whitespace-nowrap shrink-0 transition hover:bg-sky-400/35"
              >
                +{hud.player.skillPoints} SP
              </button>
            )}
          </div>

          {/* HP / MP / EXP Bars */}
          <div className="flex flex-col gap-1 tabular-nums">
            <div className="relative h-3.5 w-full overflow-hidden rounded bg-slate-900/95 ring-1 ring-white/10">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-[width] duration-100"
                style={{ width: `${hpPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-between px-1.5 text-[10px] font-semibold text-white drop-shadow">
                <span>HP</span>
                <span>
                  {Math.ceil(hud.player.hp)}/{hud.player.maxHp}
                </span>
              </span>
            </div>
            <div className="relative h-3.5 w-full overflow-hidden rounded bg-slate-900/95 ring-1 ring-white/10">
              <div
                className="h-full bg-gradient-to-r from-sky-600 to-cyan-400 transition-[width] duration-100"
                style={{ width: `${mpPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-between px-1.5 text-[10px] font-semibold text-white drop-shadow">
                <span>MP</span>
                <span>
                  {Math.ceil(hud.player.mp)}/{hud.player.maxMp}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative h-2 flex-1 overflow-hidden rounded bg-slate-900/95 ring-1 ring-white/10">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-[width] duration-150"
                  style={{ width: `${expPct}%` }}
                />
              </div>
              <span className="text-[10px] font-medium text-amber-200/90">
                EXP {Math.floor(expPct)}%
              </span>
            </div>
          </div>

          {/* Coins, Materials & Fever */}
          <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] tabular-nums">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 font-semibold text-amber-300">
                <img src={UI_ICON_URLS.coin} alt="金币" className="h-4 w-4 object-contain" />
                {hud.player.coins}
              </span>
              <span className="flex items-center gap-0.5 text-[10px] text-sky-300" title="星辉强化卷">
                <img src={UI_ICON_URLS.scroll} alt="卷轴" className="h-4 w-4 object-contain" />
                {hud.player.starScrolls}
              </span>
              <span className="flex items-center gap-0.5 text-[10px] text-purple-300" title="洗练星石">
                <img src={UI_ICON_URLS.stone} alt="星石" className="h-4 w-4 object-contain" />
                {hud.player.reforgeStones}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Flame
                className={`h-3.5 w-3.5 ${
                  hud.player.feverActive ? 'text-orange-400' : 'text-amber-500/80'
                }`}
              />
              <div className="h-2 w-12 overflow-hidden rounded bg-slate-900 ring-1 ring-white/10">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    hud.player.feverActive
                      ? 'bg-gradient-to-r from-orange-500 via-amber-300 to-yellow-200'
                      : 'bg-gradient-to-r from-amber-600 to-amber-300'
                  }`}
                  style={{ width: `${hud.player.feverActive ? 100 : feverPct}%` }}
                />
              </div>
              <span className="text-[10px] font-semibold text-amber-200">
                {hud.player.feverActive
                  ? `${hud.player.feverTimeLeft.toFixed(0)}s`
                  : `${Math.floor(feverPct)}%`}
              </span>
            </div>
          </div>
          </div>
          {hud.tutorial?.active && hud.screen === 'PLAYING' && (
            <TutorialCoach
              tutorial={hud.tutorial}
              isTown={hud.isTown}
              onQuickStartStage={onQuickStartStage}
              onAdvanceStep={onAdvanceTutorialStep}
              onSkip={onSkipTutorial}
              onOpenGuide={onOpenGuide}
            />
          )}
        </div>

        {/* Top-Center: Stage Progress / Boss Bar / Word Resonance Bar */}
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 px-1">
          {/* Stage & Boss Bar */}
          <div className="flex w-full max-w-md flex-col items-center gap-1 rounded-xl border border-amber-200/20 bg-slate-950/75 px-3 py-1.5 text-slate-100 backdrop-blur-md">
            <div className="flex w-full items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-amber-100">
                {hud.mapName}
              </span>
              {hud.isJumpQuest ? (
                <span className="whitespace-nowrap shrink-0 tabular-nums text-[11px] font-bold text-emerald-300">
                  剩余 {Math.ceil(hud.bonusTimeLeft)}s · 冲向终点
                </span>
              ) : hud.isBonusRoom ? (
                <span className="whitespace-nowrap shrink-0 tabular-nums text-[11px] font-bold text-amber-300">
                  剩余 {Math.ceil(hud.bonusTimeLeft)}s · 秘境狂捞中
                </span>
              ) : hud.isTowerFloor ? (
                <span className="whitespace-nowrap shrink-0 tabular-nums text-[11px] font-bold text-sky-300">
                  第 {hud.towerFloor} 层 · 守卫 {hud.stageProgress.kills}/{hud.stageProgress.goal}
                </span>
              ) : !hud.isTown && (
                <span className="whitespace-nowrap shrink-0 tabular-nums text-[11px] text-slate-300">
                  讨伐 {hud.stageProgress.kills}/{hud.stageProgress.goal} · 词魂{' '}
                  {hud.stageProgress.wordsCleared}/{hud.stageProgress.wordsTotal}
                </span>
              )}
            </div>
            {!hud.isTown && !hud.isJumpQuest && !hud.isBonusRoom && (
              <div className="flex w-full items-center gap-2 pt-0.5 text-[10px] tabular-nums">
                <span className="flex shrink-0 items-center gap-0.5 font-semibold text-sky-300">
                  <Zap className="h-3 w-3" />
                  觉醒
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900 ring-1 ring-white/10">
                  <div
                    className={`h-full transition-[width] duration-150 ${
                      hud.resonanceCharge >= 100
                        ? 'bg-gradient-to-r from-sky-300 via-amber-200 to-amber-400'
                        : 'bg-gradient-to-r from-sky-600 to-cyan-300'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, hud.resonanceCharge))}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right font-semibold text-sky-200">
                  {hud.resonanceCharge >= 100 ? 'MAX' : `${hud.resonanceCharge}%`}
                </span>
              </div>
            )}
            {hud.wordStreak >= 2 && !hud.isTown && (
              <div className="w-full rounded bg-indigo-500/25 px-2 py-0.5 text-center text-[10px] font-bold text-indigo-100">
                🔥 觉醒连斩 ×{hud.wordStreak}
                {hud.wordStreakTierLabel ? ` · ${hud.wordStreakTierLabel}` : ' · 再破即可激活Ⅰ阶增益'}
              </div>
            )}
            {hud.runBuffTags.length > 0 && !hud.isTown && (
              <div className="flex w-full flex-wrap items-center justify-center gap-1 pt-0.5 text-[9px] font-bold text-amber-200/90">
                {hud.synergyActive && (
                  <span className="rounded bg-gradient-to-r from-fuchsia-500/80 to-amber-500/80 px-1.5 py-0.5 text-white ring-1 ring-amber-200/70">
                    SYNERGY! 暴击×1.25
                  </span>
                )}
                {hud.runBuffTags.slice(0, 5).map((tag) => (
                  <span key={tag} className="rounded bg-amber-400/15 px-1.5 py-0.5 ring-1 ring-amber-300/30">
                    {tag}
                  </span>
                ))}
              </div>
            )}
            {hud.bonusPortalHint && (
              <div className="w-full rounded bg-amber-400/20 px-2 py-0.5 text-center text-[10px] font-bold text-amber-200">
                ✨ 隐藏奖励房光门已在上方平台开启！（金色圆点）
              </div>
            )}
            {hud.boss && (
              <div className="flex w-full flex-col gap-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 font-bold text-rose-200">
                    {hud.boss.shieldActive && (
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />
                    )}
                    {hud.boss.name}
                    <span className="rounded bg-rose-500/25 px-1 text-[9px] font-bold text-amber-200">
                      {hud.boss.enraged ? '狂暴P3' : `P${hud.boss.phase}`}
                    </span>
                    <span className="hidden font-normal text-slate-400 sm:inline">· {hud.boss.title}</span>
                  </span>
                  <span className="tabular-nums text-[10px] text-rose-200">
                    {hud.boss.shieldActive
                      ? `盾词：${hud.boss.shieldWord ?? ''} · 挥斩符文球!`
                      : hud.boss.stunned
                        ? '破盾眩晕易伤！'
                        : `${Math.ceil(hud.boss.hp)}/${hud.boss.maxHp}`}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded bg-slate-900 ring-1 ring-rose-400/30">
                  <div
                    className={`h-full transition-[width] duration-100 ${
                      hud.boss.shieldActive
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                        : 'bg-gradient-to-r from-rose-700 via-red-500 to-orange-400'
                    }`}
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Non-blocking Word Resonance Bar */}
          {challenge && (
            <div
              className={`pointer-events-auto flex w-full max-w-xl flex-col gap-1.5 rounded-xl border px-3 py-2 backdrop-blur-md transition ${
                challenge.isBossShield
                  ? 'border-amber-300/80 bg-slate-950/90 shadow-[0_0_24px_rgba(245,158,11,0.3)]'
                  : challenge.flashCorrect
                    ? 'border-emerald-300/80 bg-emerald-950/75'
                    : 'border-sky-300/35 bg-slate-950/82'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex items-center gap-1 text-[11px] font-bold whitespace-nowrap shrink-0 ${
                      challenge.isBossShield ? 'text-amber-300' : 'text-sky-300'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {challenge.isBossShield ? '破盾' : '星落觉醒'}
                  </span>
                  <span className="truncate text-sm font-bold tracking-wide text-white sm:text-base">
                    {challenge.word.word}
                  </span>
                  {challenge.word.phonetic && (
                    <span className="hidden truncate text-[11px] text-slate-300/85 sm:inline">
                      {challenge.word.phonetic}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onSpeakWord}
                  title="朗读单词 (R)"
                  className="flex h-7 items-center gap-1 rounded-md border border-slate-600/80 bg-slate-900/90 px-2 text-[11px] text-slate-200 whitespace-nowrap shrink-0 transition hover:border-amber-300/60 hover:text-amber-200"
                >
                  <Volume2 className="h-3 w-3" />
                  R
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {challenge.choices.map((c) => {
                  const isWrong = challenge.wrongPickedIndices.includes(c.index);
                  const isCorrectFlash = challenge.flashCorrect && c.isCorrect;
                  return (
                    <button
                      key={c.index}
                      type="button"
                      disabled={challenge.resolved || isWrong}
                      onClick={() => onAnswerChallenge(c.index)}
                      className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-xs leading-tight transition active:scale-[0.98] ${
                        isCorrectFlash
                          ? 'border-emerald-300 bg-emerald-500/30 font-semibold text-emerald-100'
                          : isWrong
                            ? 'cursor-not-allowed border-rose-500/50 bg-rose-950/50 text-rose-300/70 line-through'
                            : 'border-white/15 bg-slate-900/85 text-slate-100 hover:border-amber-300/65 hover:bg-slate-800/95'
                      }`}
                    >
                      <kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-amber-300 shrink-0">
                        {c.index + 1}
                      </kbd>
                      <span className="line-clamp-2">{c.meaning}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Toast Notification */}
          {hud.toast && (
            <div
              className={`rounded-lg border px-3 py-1 text-xs font-semibold shadow-lg backdrop-blur-md transition ${TOAST_TONES[hud.toast.tone]}`}
            >
              {hud.toast.word && (
                <span className="mr-1.5 font-mono text-white">{hud.toast.word}</span>
              )}
              {hud.toast.text}
            </div>
          )}
        </div>

        {/* Top-Right: Mini-Map Radar + Quick Action Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {/* Compact Mini-Map (hidden on very narrow screens) */}
          <div className="hidden overflow-hidden rounded-xl border border-amber-200/20 bg-slate-950/80 p-1.5 backdrop-blur-md sm:block">
            <div
              className="relative rounded border border-white/10 bg-slate-900/90"
              style={{ width: miniW, height: miniH }}
            >
              {miniDots.items.map((dot) => {
                let cls = 'h-1.5 w-1.5 bg-rose-400';
                if (dot.kind === 'boss') cls = 'h-2.5 w-2.5 bg-rose-500 ring-1 ring-amber-300';
                else if (dot.kind === 'npc') cls = 'h-2 w-2 bg-emerald-400';
                else if (dot.kind === 'portal') cls = 'h-2 w-2 bg-sky-400';
                else if (dot.kind === 'bonus') cls = 'h-2.5 w-2.5 bg-amber-300 ring-2 ring-white animate-pulse';
                else if (dot.kind === 'target') cls = 'h-2 w-2 bg-amber-300 ring-1 ring-white';
                return (
                  <span
                    key={dot.key}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${cls}`}
                    style={{ left: dot.x, top: dot.y }}
                  />
                );
              })}
              <span
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-amber-400"
                style={{ left: miniDots.px, top: miniDots.py }}
              />
            </div>
          </div>

          {/* Action Icon Row */}
          <div className="flex flex-wrap justify-end gap-1">
            <button
              type="button"
              onClick={onOpenWorldMap}
              className="flex h-9 items-center gap-1 rounded-lg border border-amber-200/20 bg-slate-950/80 px-2.5 text-xs font-medium text-amber-100 whitespace-nowrap shrink-0 backdrop-blur-md transition hover:border-amber-300/60"
            >
              <MapIcon className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">地图</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenInventory(hud.player.skillPoints > 0 ? 'skills' : 'gear')}
              className="relative flex h-9 items-center gap-1 rounded-lg border border-amber-200/20 bg-slate-950/80 px-2.5 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0 backdrop-blur-md transition hover:border-amber-300/60"
            >
              <Backpack className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden md:inline">{hud.player.skillPoints > 0 ? `加点(${hud.player.skillPoints})` : '背包'}</span>
              {hud.player.skillPoints > 0 && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-sky-400 ring-2 ring-slate-950" />
              )}
            </button>
            {!hud.isTown && (
              <button
                type="button"
                onClick={onEnterTown}
                className="flex h-9 items-center gap-1 rounded-lg border border-amber-200/20 bg-slate-950/80 px-2.5 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0 backdrop-blur-md transition hover:border-emerald-300/60"
              >
                <Home className="h-3.5 w-3.5 text-emerald-300" />
                <span className="hidden md:inline">星语村</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenProgression}
              className="relative flex h-9 items-center gap-1 rounded-lg border border-amber-200/20 bg-slate-950/80 px-2.5 text-xs font-medium text-amber-100 whitespace-nowrap shrink-0 backdrop-blur-md transition hover:border-amber-300/60"
            >
              <ClipboardList className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">委托</span>
              {hud.claimableCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-slate-950">
                  {hud.claimableCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenCodex}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-amber-200/20 bg-slate-950/80 px-2.5 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0 backdrop-blur-md transition hover:border-sky-300/60"
            >
              <img src={UI_ICON_URLS.skill} alt="图鉴" className="h-4.5 w-4.5 object-contain" />
              <span className="hidden md:inline">图鉴·狂飙</span>
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              title="新手操作教学与按键速查"
              className="flex h-9 items-center gap-1 rounded-lg border border-amber-300/35 bg-slate-950/85 px-2.5 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 transition hover:border-amber-300/80 hover:text-amber-100"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span className="hidden md:inline">教学</span>
            </button>
            <button
              type="button"
              onClick={onToggleRenderMode}
              title={renderMode === '3d' ? '切换为 2D 手绘模式' : '切换为 Q 版全 3D 模式'}
              className={`flex h-9 items-center justify-center rounded-lg border px-2.5 text-[11px] font-bold whitespace-nowrap shrink-0 transition ${
                renderMode === '3d'
                  ? 'border-sky-300/65 bg-sky-950/90 text-sky-200 hover:border-sky-200'
                  : 'border-amber-200/25 bg-slate-950/90 text-amber-200 hover:border-amber-300/60'
              }`}
            >
              {renderMode === '3d' ? '3D' : '2D'}
            </button>
            <button
              type="button"
              onClick={() => onToggleAudio('sfx')}
              title="切换音效"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-200/20 bg-slate-950/80 text-slate-200 shrink-0 transition hover:border-amber-300/60"
            >
              {anyAudioOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-slate-500" />}
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              title="暂停 (Esc)"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-200/20 bg-slate-950/80 text-slate-200 shrink-0 backdrop-blur-md transition hover:border-amber-300/60"
            >
              {hud.screen === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Arcade Style Rank & Combo Badge (right side) */}
      {hud.player.combo >= 2 && (
        <div className="pointer-events-none absolute right-4 top-28 flex flex-col items-end">
          <div className="flex items-baseline gap-1.5">
            <span
              className={`text-4xl font-black italic tracking-tight drop-shadow-[0_4px_14px_rgba(245,158,11,0.6)] sm:text-5xl ${
                hud.styleRank === 'SSS'
                  ? 'text-fuchsia-300'
                  : hud.styleRank === 'SS'
                    ? 'text-rose-300'
                    : hud.styleRank === 'S'
                      ? 'text-amber-300'
                      : hud.styleRank === 'A'
                        ? 'text-orange-300'
                        : 'text-sky-200'
              }`}
            >
              {hud.styleRank}
            </span>
            <span className="text-xl font-extrabold italic tabular-nums text-white drop-shadow sm:text-2xl">
              {hud.player.combo}
            </span>
          </div>
          <span className="text-[11px] font-black tracking-[0.2em] text-amber-100/95">
            {hud.styleTag}
          </span>
          {hud.dodgeCounters > 0 && (
            <span className="mt-0.5 text-[10px] font-bold tabular-nums text-cyan-300">
              DODGE ×{hud.dodgeCounters}
            </span>
          )}
        </div>
      )}

      {/* BOTTOM AREA */}
      <div className="flex items-end justify-between gap-2">
        {/* Mobile Touch D-Pad (shown on touch/narrow viewports) */}
        <div className="pointer-events-auto flex items-end gap-2 lg:hidden">
          <div className="grid grid-cols-3 gap-1.5">
            <div />
            <button
              type="button"
              {...bindTouch('up')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-slate-950/65 text-slate-100 active:bg-amber-400/40"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
            <div />
            <button
              type="button"
              {...bindTouch('left')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-slate-950/65 text-slate-100 active:bg-amber-400/40"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              {...bindTouch('down')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-slate-950/65 text-slate-100 active:bg-amber-400/40"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
            <button
              type="button"
              {...bindTouch('right')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-slate-950/65 text-slate-100 active:bg-amber-400/40"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Center Contextual Interact Prompt */}
        <div className="flex flex-1 flex-col items-center justify-end gap-1.5 pb-1">
          {hud.nearbyNpc && (
            <button
              type="button"
              onClick={onInteract}
              className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl border border-emerald-300/70 bg-slate-950/90 px-4 text-xs font-semibold text-emerald-200 whitespace-nowrap shrink-0 shadow-lg backdrop-blur-md transition hover:bg-emerald-950/80"
            >
              <kbd className="rounded bg-emerald-400/20 px-1.5 py-0.5 font-mono text-[10px]">F</kbd>
              与 {hud.nearbyNpc.name}（{hud.nearbyNpc.title}）对话
            </button>
          )}
          {!hud.nearbyNpc && hud.nearbyPortal && (
            <button
              type="button"
              onClick={onInteract}
              className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl border border-sky-300/70 bg-slate-950/90 px-4 text-xs font-semibold text-sky-200 whitespace-nowrap shrink-0 shadow-lg backdrop-blur-md transition hover:bg-sky-950/80"
            >
              <kbd className="rounded bg-sky-400/20 px-1.5 py-0.5 font-mono text-[10px]">F</kbd>
              进入 {hud.nearbyPortal.label}
            </button>
          )}
        </div>

        {/* Bottom-Right: Potions + Skill Bar (+ Jump touch on mobile) */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {/* Touch Jump Button on narrower screens */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              {...bindTouch('jump')}
              className="flex h-11 items-center justify-center rounded-xl border border-sky-300/50 bg-sky-950/75 px-4 text-xs font-bold text-sky-100 active:bg-sky-500/40"
            >
              跳跃
            </button>
            <button
              type="button"
              {...bindTouch('attack')}
              className="flex h-11 items-center justify-center rounded-xl border border-amber-300/60 bg-amber-950/80 px-5 text-xs font-bold text-amber-100 active:bg-amber-500/40"
            >
              攻击
            </button>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-amber-200/20 bg-slate-950/80 p-1.5 backdrop-blur-md">
            {/* Potions */}
            <button
              type="button"
              onClick={() => onUsePotion(bestHpId)}
              disabled={totalHpCount <= 0}
              title={`使用${POTION_MAP[bestHpId].name} (Q)`}
              className="relative flex h-11 w-11 flex-col items-center justify-center rounded-lg border border-rose-400/40 bg-rose-950/60 text-rose-200 transition hover:border-rose-300 disabled:opacity-40"
            >
              <kbd className="absolute left-1 top-0.5 font-mono text-[9px] text-rose-200/80">Q</kbd>
              <span className="mt-1 text-[10px] font-bold">红药</span>
              <span className="text-[10px] tabular-nums text-white">{totalHpCount}</span>
            </button>
            <button
              type="button"
              onClick={() => onUsePotion(bestMpId)}
              disabled={totalMpCount <= 0}
              title={`使用${POTION_MAP[bestMpId].name} (E)`}
              className="relative flex h-11 w-11 flex-col items-center justify-center rounded-lg border border-sky-400/40 bg-sky-950/60 text-sky-200 transition hover:border-sky-300 disabled:opacity-40"
            >
              <kbd className="absolute left-1 top-0.5 font-mono text-[9px] text-sky-200/80">E</kbd>
              <span className="mt-1 text-[10px] font-bold">蓝药</span>
              <span className="text-[10px] tabular-nums text-white">{totalMpCount}</span>
            </button>

            <div className="mx-0.5 h-8 w-px bg-white/10" />

            {/* Mobility Dash Skill (Shift / L) */}
            <button
              type="button"
              title={`${jobDef.mobility.name} (Shift / L) · ${jobDef.mobility.desc}`}
              {...bindTouch('dash')}
              className={`relative flex h-11 w-12 flex-col items-center justify-center overflow-hidden rounded-lg border transition sm:w-14 ${
                hud.player.dashCooldown > 0
                  ? 'border-slate-600 bg-slate-900/90 text-slate-300'
                  : 'border-emerald-300/45 bg-emerald-950/55 text-emerald-100 hover:border-emerald-200'
              }`}
            >
              <kbd className="absolute left-1 top-0.5 font-mono text-[8px] text-emerald-300">SFT</kbd>
              <span className="mt-2 truncate px-0.5 text-[10px] font-bold" style={{ color: hud.player.dashCooldown > 0 ? undefined : jobDef.mobility.accent }}>
                {jobDef.mobility.name.slice(0, 4)}
              </span>
              <span className="text-[9px] text-emerald-200/80">机动</span>
              {hud.player.dashCooldown > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-xs font-bold tabular-nums text-emerald-200">
                  {hud.player.dashCooldown.toFixed(1)}
                </div>
              )}
            </button>

            {/* Pet Active Skill (G) */}
            {!hud.isTown && (
              <button
                type="button"
                title={`灵伴技：${hud.player.petSkillName} (G)`}
                onClick={onTriggerPetSkill}
                className={`relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-lg border transition sm:w-13 ${
                  hud.player.petSkillCooldown > 0
                    ? 'border-slate-600 bg-slate-900/90 text-slate-400'
                    : 'border-amber-300/50 bg-amber-950/45 text-amber-100 hover:border-amber-200'
                }`}
              >
                <kbd className="absolute left-1 top-0.5 font-mono text-[9px] text-amber-300">G</kbd>
                <span
                  className="mt-2 truncate px-0.5 text-[10px] font-bold"
                  style={{ color: hud.player.petSkillCooldown > 0 ? undefined : hud.player.petSkillColor }}
                >
                  {hud.player.petSkillName.slice(0, 4)}
                </span>
                <span className="text-[9px] text-amber-200/80">灵伴</span>
                {hud.player.petSkillCooldown > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-xs font-bold tabular-nums text-amber-200">
                    {hud.player.petSkillCooldown.toFixed(1)}
                  </div>
                )}
              </button>
            )}

            {/* Basic Attack */}
            <button
              type="button"
              {...bindTouch('attack')}
              className="relative flex h-11 w-11 flex-col items-center justify-center rounded-lg border border-amber-300/40 bg-amber-950/55 text-amber-100 transition hover:border-amber-200"
            >
              <kbd className="absolute left-1 top-0.5 font-mono text-[9px] text-amber-300">Z</kbd>
              <span className="mt-1.5 text-[11px] font-bold">普攻</span>
            </button>

            {/* 3 Class Skills */}
            {jobDef.skills.map((skill) => {
              const cd = hud.player.skillCooldowns[skill.key] ?? 0;
              const locked = hud.player.level > 0 && hud.player.jobTier < skill.minTier;
              const touchKey: keyof InputState =
                skill.key === 'X' ? 'skillX' : skill.key === 'C' ? 'skillC' : 'skillV';
              return (
                <button
                  key={skill.id}
                  type="button"
                  disabled={locked}
                  title={`${skill.name} (${skill.key}) · MP ${skill.mpCost} · ${skill.desc}`}
                  {...(!locked ? bindTouch(touchKey) : {})}
                  className={`relative flex h-11 w-12 flex-col items-center justify-center overflow-hidden rounded-lg border transition sm:w-14 ${
                    locked
                      ? 'cursor-not-allowed border-slate-700 bg-slate-900/80 text-slate-500'
                      : cd > 0
                        ? 'border-slate-600 bg-slate-900/90 text-slate-300'
                        : 'border-white/25 bg-slate-900/85 text-white hover:border-amber-300/70'
                  }`}
                >
                  <kbd className="absolute left-1 top-0.5 font-mono text-[9px] text-amber-300">
                    {skill.key}
                  </kbd>
                  {locked ? (
                    <>
                      <Lock className="mt-1 h-3 w-3" />
                      <span className="text-[9px]">{skill.minTier}转</span>
                    </>
                  ) : (
                    <>
                      <span
                        className="mt-2 truncate px-0.5 text-[10px] font-bold"
                        style={{ color: cd > 0 ? undefined : skill.accent }}
                      >
                        {skill.name}
                      </span>
                      <span className="text-[9px] tabular-nums text-sky-300/90">
                        {skill.mpCost}MP
                      </span>
                    </>
                  )}
                  {cd > 0 && !locked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-xs font-bold tabular-nums text-amber-200">
                      {cd.toFixed(1)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* PAUSE MODAL */}
      {hud.screen === 'PAUSED' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-amber-200/25 bg-slate-900/95 p-5 text-slate-100 shadow-2xl">
            <div className="text-center">
              <h2 className="text-xl font-bold text-amber-200">冒险已暂停</h2>
              <p className="mt-1 text-xs text-slate-400">
                {hud.mapName} · Lv.{hud.player.level} {hud.player.jobTitle}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onToggleAudio('bgm')}
                className={`h-10 rounded-lg border text-xs font-medium transition ${
                  save.audio.bgm
                    ? 'border-amber-300/50 bg-amber-400/15 text-amber-200'
                    : 'border-slate-700 bg-slate-950/60 text-slate-400'
                }`}
              >
                配乐 {save.audio.bgm ? '开' : '关'}
              </button>
              <button
                type="button"
                onClick={() => onToggleAudio('sfx')}
                className={`h-10 rounded-lg border text-xs font-medium transition ${
                  save.audio.sfx
                    ? 'border-sky-300/50 bg-sky-400/15 text-sky-200'
                    : 'border-slate-700 bg-slate-950/60 text-slate-400'
                }`}
              >
                音效 {save.audio.sfx ? '开' : '关'}
              </button>
              <button
                type="button"
                onClick={() => onToggleAudio('autoSpeak')}
                className={`h-10 rounded-lg border text-xs font-medium transition ${
                  save.audio.autoSpeak
                    ? 'border-emerald-300/50 bg-emerald-400/15 text-emerald-200'
                    : 'border-slate-700 bg-slate-950/60 text-slate-400'
                }`}
              >
                读词 {save.audio.autoSpeak ? '开' : '关'}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-400 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
              >
                <Play className="h-4 w-4 fill-current" />
                继续游戏
              </button>
              <button
                type="button"
                onClick={onOpenGuide}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-amber-300/40 bg-amber-950/45 text-sm font-semibold text-amber-200 transition hover:border-amber-300/80 hover:bg-amber-900/45"
              >
                <HelpCircle className="h-4 w-4" />
                操作教学与引导
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onEnterTown();
                }}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-800/80 text-sm font-medium text-slate-100 transition hover:border-emerald-300/50"
              >
                <Home className="h-4 w-4 text-emerald-300" />
                返回星语村
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onReturnTitle();
                }}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-800/80 text-sm font-medium text-slate-100 transition hover:border-amber-300/50"
              >
                返回标题界面
              </button>
              <button
                type="button"
                onClick={onExportSave}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-800/60 text-xs font-medium text-slate-200 transition hover:border-sky-300/50"
              >
                <Download className="h-3.5 w-3.5 text-sky-300" />
                导出本地存档 (JSON)
              </button>
            </div>

            <div className="border-t border-white/10 pt-3">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs text-rose-300/80 transition hover:bg-rose-950/50 hover:text-rose-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  重置全部存档进度
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="text-center text-xs text-rose-300">
                    确认清空等级、装备、金币与学习记录？此操作不可撤销。
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="h-9 rounded-lg border border-white/15 bg-slate-800 text-xs text-slate-200"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onHardReset();
                      }}
                      className="h-9 rounded-lg bg-rose-600 text-xs font-bold text-white hover:bg-rose-500"
                    >
                      确认清空
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ROGUELITE 3-CARD BUILD PICK (Stealth CET-6 Word Cards!) */}
      {hud.buffChoice && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="flex w-full max-w-2xl flex-col gap-4 rounded-2xl border border-amber-300/35 bg-slate-900/95 p-5 text-slate-100 shadow-2xl">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                星魂强化 · 3 选 1
              </div>
              <h2 className="mt-1 text-xl font-bold text-white">选一张本局流派卡继续割草！</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {hud.buffChoice.map((opt, idx) => (
                <button
                  key={`${opt.id}-${idx}`}
                  type="button"
                  onClick={() => onPickRunBuff(idx)}
                  className="group flex flex-col items-start gap-2 rounded-xl border border-white/15 bg-slate-950/85 p-4 text-left transition hover:-translate-y-1 hover:border-amber-300/80 hover:bg-slate-800/90"
                >
                  <div className="flex w-full items-center justify-between">
                    <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {idx + 1}
                    </kbd>
                    <span className="flex items-center gap-1 text-xs font-black tracking-wide" style={{ color: opt.accent }}>
                      {opt.isMechanic && (
                        <span className="rounded bg-fuchsia-500/25 px-1 py-0.5 text-[9px] text-fuchsia-200 ring-1 ring-fuchsia-300/40">
                          机制
                        </span>
                      )}
                      {opt.effectTitle}
                    </span>
                  </div>
                  <div className="pt-1">
                    <div className="text-lg font-extrabold tracking-wide text-white group-hover:text-amber-200">
                      {opt.word.word}
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-300">
                      {opt.word.meaning}
                    </div>
                  </div>
                  <div className="mt-auto w-full border-t border-white/10 pt-2 text-xs font-semibold text-slate-200">
                    {opt.effectDesc}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TREASURE CHEST DOUBLE GAMBLE */}
      {hud.gamble && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-amber-300/55 bg-slate-900/95 p-5 text-slate-100 shadow-2xl">
            <div className="flex flex-col items-center gap-1.5 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/50">
                <Gift className="h-6 w-6" />
              </div>
              <span className="text-[11px] font-bold tracking-[0.2em] text-amber-300">
                DOUBLE OR BASE · 双倍宝箱赌局
              </span>
              <div className="text-2xl font-black tracking-wide text-white">
                {hud.gamble.word.word}
              </div>
              <p className="text-xs text-slate-300">
                猜对爆 +{hud.gamble.jackpotCoins} 金币 &amp; +{hud.gamble.jackpotScrolls} 星辉卷 · 猜错保底 +{hud.gamble.baseCoins} 金币
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {hud.gamble.choices.map((c) => (
                <button
                  key={c.index}
                  type="button"
                  onClick={() => onResolveGamble(c.index)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/85 px-3.5 py-2 text-left text-xs font-semibold text-slate-100 transition hover:border-amber-300/75 hover:bg-slate-800"
                >
                  <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    {c.index + 1}
                  </kbd>
                  <span className="flex-1">{c.meaning}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onSkipGamble}
              className="h-9 rounded-lg border border-white/10 text-xs text-slate-400 hover:text-slate-200"
            >
              跳过赌局，稳拿保底 +{hud.gamble.baseCoins} 金币
            </button>
          </div>
        </div>
      )}

      {/* V2.5 Boss Title Card Intro Splash */}
      {hud.bossIntro && (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between">
          <div className="h-14 w-full bg-gradient-to-b from-slate-950 via-slate-950/90 to-transparent" />
          <div className="flex flex-col items-center gap-1 px-4 text-center">
            <span className="text-[11px] font-black tracking-[0.42em] text-amber-300 drop-shadow-[0_2px_10px_rgba(251,191,36,0.6)]">
              {hud.bossIntro.englishTag}
            </span>
            <h2 className="text-4xl font-black tracking-[0.14em] text-white drop-shadow-[0_4px_24px_rgba(244,63,94,0.8)] sm:text-6xl">
              {hud.bossIntro.name}
            </h2>
            <p className="text-sm font-bold tracking-[0.25em] text-rose-200 drop-shadow">
              {hud.bossIntro.title}
            </p>
          </div>
          <div className="h-14 w-full bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent" />
        </div>
      )}

      {/* V2.5 V-key Ultimate English Flash Banner */}
      {hud.ultBanner && (
        <div className="pointer-events-none fixed inset-x-0 top-[26%] z-30 flex justify-center">
          <div
            className="flex flex-col items-center rounded-xl border border-white/30 bg-slate-950/75 px-10 py-3 shadow-2xl backdrop-blur-sm"
            style={{ boxShadow: `0 0 42px ${hud.ultBanner.accent}55` }}
          >
            <div
              className="text-3xl font-black italic tracking-[0.22em] sm:text-5xl"
              style={{ color: hud.ultBanner.accent }}
            >
              {hud.ultBanner.word}
            </div>
            <div className="mt-0.5 text-xs font-bold tracking-[0.18em] text-slate-200">
              {hud.ultBanner.meaning}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
