import React, { useState } from 'react';
import {
  Play,
  Pause,
  FastForward,
  Cpu,
  BookOpen,
  Volume2,
  VolumeX,
  RotateCcw,
  LogOut,
  Zap,
  Shield,
  ArrowUpCircle,
  X,
  Star,
  AlertTriangle,
  Mic,
  ArrowRight,
  Radio,
  BookmarkPlus,
  BookmarkCheck,
} from 'lucide-react';
import { OPERATOR_BADGES, OPERATOR_ORDER, OPERATORS } from '../../game/td/data';
import type { OperatorId, TargetPriority, TdHudSnapshot, TdSave } from '../../game/td/types';

interface TdGameHudProps {
  hud: TdHudSnapshot;
  save: TdSave;
  onSelectCard: (id: OperatorId | null) => void;
  onDeselect: () => void;
  onToggleSpeed: () => void;
  onToggleContinuousDeploy: () => void;
  onSetPaused: (paused: boolean) => void;
  onCallNextWaveEarly: () => void;
  onTriggerCipher: () => void;
  onAnswerCipher: (choiceIndex: number) => void;
  onSpeakWord: (word?: string) => void;
  onBookmarkWord: (vocabId: string) => void;
  onRevealCipherWord: () => void;
  onDismissOnboarding: () => void;
  onUpgradeOp: () => void;
  onRetreatOp: () => void;
  onTriggerOpSkill: () => void;
  onCycleOpPriority: () => void;
  onTriggerQuickSkill: (uid: number) => void;
  onRetryFinalWave: () => void;
  onOpenSectors: (tab?: 'sectors' | 'tech') => void;
  onOpenCodex: (tab?: 'codex' | 'mistakes' | 'sprint') => void;
  onToggleAudio: (key: 'bgm' | 'sfx' | 'autoSpeak') => void;
  onRestartOp: () => void;
  onStartNextOp: (opId: string) => void;
  onReturnToTitle: () => void;
  onHardReset: () => void;
}

const OperatorEmblem: React.FC<{ id: OperatorId; accent: string }> = ({ id, accent }) => {
  switch (id) {
    case 'vanguard':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke={accent} strokeWidth="1.8">
          <path d="M12 2.5L19.5 6v5.5c0 4.6-3.2 8.4-7.5 10-4.3-1.6-7.5-5.4-7.5-10V6L12 2.5z" />
          <path d="M12 7v9M9 11l3-4 3 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'sniper':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke={accent} strokeWidth="1.8">
          <circle cx="12" cy="12" r="6.5" />
          <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" strokeLinecap="round" />
          <circle cx="12" cy="12" r="1.8" fill={accent} stroke="none" />
        </svg>
      );
    case 'arcanist':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke={accent} strokeWidth="1.8">
          <polygon points="12,3 20,12 12,21 4,12" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'cryo':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke={accent} strokeWidth="1.8">
          <path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill={accent} stroke="none" />
        </svg>
      );
    case 'reaper':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke={accent} strokeWidth="1.8">
          <path d="M6 5c5.5 0 11 3.2 12.5 9.5-3.2-2.6-6.7-3.4-10.5-2.6" strokeLinecap="round" />
          <path d="M16 4.5L7.5 19.5" strokeLinecap="round" />
          <circle cx="11.5" cy="12.5" r="1.6" fill={accent} stroke="none" />
        </svg>
      );
  }
};

const CHOICE_KEYS = ['Q', 'W', 'E'];
const PRIORITY_LABELS: Record<TargetPriority, string> = {
  first: '最前',
  low_hp: '残血',
  armored: '重甲',
};

export const TdGameHud: React.FC<TdGameHudProps> = ({
  hud,
  save,
  onSelectCard,
  onDeselect,
  onToggleSpeed,
  onToggleContinuousDeploy,
  onSetPaused,
  onCallNextWaveEarly,
  onTriggerCipher,
  onAnswerCipher,
  onSpeakWord,
  onBookmarkWord,
  onRevealCipherWord,
  onDismissOnboarding,
  onUpgradeOp,
  onRetreatOp,
  onTriggerOpSkill,
  onCycleOpPriority,
  onTriggerQuickSkill,
  onRetryFinalWave,
  onOpenSectors,
  onOpenCodex,
  onToggleAudio,
  onRestartOp,
  onStartNextOp,
  onReturnToTitle,
  onHardReset,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [hoveredCardId, setHoveredCardId] = useState<OperatorId | null>(null);

  const previewCardId = hoveredCardId ?? hud.selectedCardId;
  const previewCardDef = previewCardId ? OPERATORS[previewCardId] : null;

  const corePct = Math.max(0, Math.min(100, (hud.coreHp / Math.max(1, hud.maxCoreHp)) * 100));
  const dpPct = Math.max(0, Math.min(100, (hud.dp / Math.max(1, hud.maxDp)) * 100));

  const toastBorder =
    hud.toast?.tone === 'amber'
      ? 'border-amber-400/50 text-amber-200'
      : hud.toast?.tone === 'rose'
        ? 'border-rose-400/50 text-rose-200'
        : hud.toast?.tone === 'emerald'
          ? 'border-emerald-400/50 text-emerald-200'
          : 'border-cyan-400/50 text-cyan-200';

  // Keep top board rows clear: put WORD STREAM in top strip only when top isn't holding prep/boss/toast/intermission banners;
  // otherwise dock it cleanly above the bottom deck.
  const wordStreamInTop =
    Boolean(hud.ambientWord) &&
    !hud.cipher &&
    !hud.prepPhase &&
    !hud.bossAlert &&
    !hud.toast &&
    (hud.waveActive || hud.nextWavePreview.length === 0);
  const wordStreamInBottom =
    Boolean(hud.ambientWord) && !wordStreamInTop && !hud.cipher && !hud.selectedDeployed;

  const renderWordStreamBar = (compactBottom: boolean) => {
    if (!hud.ambientWord) return null;
    const isBookmarked = Boolean(save.mistakes[hud.ambientWord.vocabId]);
    const seenCount = save.wordMastery[hud.ambientWord.vocabId]?.seen ?? 0;
    return (
      <div
        className={`pointer-events-auto flex items-center justify-between gap-2.5 border border-cyan-400/30 bg-[#070f1e]/90 px-3 py-1 text-xs backdrop-blur-md ${
          compactBottom ? 'w-full max-w-4xl' : 'max-w-full flex-wrap justify-center'
        }`}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span
            className={`shrink-0 font-mono text-[9px] font-bold tracking-wider ${
              hud.ambientWord.source === 'kill'
                ? 'text-emerald-300'
                : hud.ambientWord.source === 'spawn'
                  ? 'text-cyan-300'
                  : hud.ambientWord.source === 'wave'
                    ? 'text-amber-300'
                    : 'text-slate-400'
            }`}
          >
            {hud.ambientWord.source === 'kill'
              ? '击破收录'
              : hud.ambientWord.source === 'spawn'
                ? '密盾词频'
                : hud.ambientWord.source === 'wave'
                  ? '波间词频'
                  : '战前词频'}
          </span>
          <span className="font-bold tracking-wide text-white">{hud.ambientWord.word}</span>
          {hud.ambientWord.phonetic && (
            <span className="font-mono text-[10px] text-slate-400">
              {hud.ambientWord.phonetic}
            </span>
          )}
          <span className="truncate text-slate-200">
            {hud.ambientWord.pos && (
              <span className="mr-1 font-mono text-[10px] text-amber-300">
                {hud.ambientWord.pos}
              </span>
            )}
            {hud.ambientWord.meaning}
          </span>
          {seenCount > 1 && (
            <span className="shrink-0 font-mono text-[9px] text-cyan-300/85 tabular-nums">
              复现×{seenCount}
            </span>
          )}
          {hud.ambientWord.exampleEn && (
            <span className="hidden max-w-xs truncate font-sans text-[11px] italic text-slate-400 lg:inline">
              · {hud.ambientWord.exampleEn}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onSpeakWord(hud.ambientWord!.word)}
            className="flex h-5 items-center gap-1 border border-white/15 bg-[#0c1629] px-1.5 font-mono text-[9px] text-slate-300 transition hover:border-cyan-400/60 hover:text-cyan-200"
            title="朗读该词汇 [R]"
            aria-label={`朗读 ${hud.ambientWord.word}`}
          >
            <Volume2 className="h-3 w-3" />
            <span className="hidden sm:inline opacity-70">[R]</span>
          </button>
          <button
            type="button"
            onClick={() => onBookmarkWord(hud.ambientWord!.vocabId)}
            className={`flex h-5 items-center gap-1 border px-1.5 font-mono text-[9px] transition ${
              isBookmarked
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                : 'border-white/15 bg-[#0c1629] text-slate-300 hover:border-amber-400/55 hover:text-amber-200'
            }`}
            title={isBookmarked ? '已收入错题档案' : '标为生词并记入错题档案 [B]'}
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-3 w-3 text-amber-300" />
            ) : (
              <BookmarkPlus className="h-3 w-3" />
            )}
            <span>{isBookmarked ? '已标记' : '标生词 [B]'}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between text-slate-100 select-none">
      {/* ─── TOP COMMAND BAR ─── */}
      <div className="flex flex-wrap items-start justify-between gap-2 px-3 pt-2.5 sm:px-4 sm:pt-3">
        {/* Left: Operation / Wave / Core HP */}
        <div className="pointer-events-auto flex items-center gap-3 border border-white/12 bg-[#080d18]/90 px-3 py-2 backdrop-blur-md">
          <div className="min-w-[116px]">
            <div className="font-mono text-[10px] tracking-[0.18em] text-cyan-300/90">
              {hud.opCode}
            </div>
            <div className="truncate text-xs font-bold text-slate-50">{hud.opName}</div>
          </div>

          <div className="h-7 w-px bg-white/10" />

          <div className="text-center font-mono">
            <div className="text-[9px] tracking-[0.18em] text-slate-400">WAVE</div>
            <div className="text-xs font-bold text-slate-100 tabular-nums">
              {Math.max(1, hud.waveIndex)}/{hud.totalWaves}
            </div>
          </div>

          <div className="h-7 w-px bg-white/10" />

          <div className="min-w-[88px]">
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="flex items-center gap-1 text-slate-400">
                <Shield className="h-3 w-3 text-rose-400" />
                CORE
              </span>
              <span
                className={`font-bold tabular-nums ${
                  corePct <= 35 ? 'text-rose-400' : 'text-slate-100'
                }`}
              >
                {hud.coreHp}/{hud.maxCoreHp}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full bg-slate-800">
              <div
                className={`h-full transition-all ${
                  corePct <= 35 ? 'bg-rose-500' : 'bg-emerald-400'
                }`}
                style={{ width: `${corePct}%` }}
              />
            </div>
          </div>

          {hud.overclockTimer > 0 && (
            <>
              <div className="h-7 w-px bg-white/10" />
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-cyan-300 tabular-nums animate-pulse">
                <Zap className="h-3.5 w-3.5 fill-cyan-300" />
                <span>+35% {hud.overclockTimer.toFixed(1)}s</span>
              </div>
            </>
          )}
        </div>

        {/* Right: Tactical controls */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          {!hud.waveActive && hud.waveIndex < hud.totalWaves && (
            <button
              type="button"
              onClick={onCallNextWaveEarly}
              className={`clip-tactical-sm flex items-center gap-1.5 border px-3 py-2 font-mono text-[11px] font-bold tracking-wider transition ${
                hud.prepPhase
                  ? 'border-emerald-400/80 bg-emerald-400 text-[#060911] shadow-[0_0_16px_rgba(52,211,153,0.3)] hover:bg-emerald-300'
                  : 'border-amber-400/60 bg-amber-400/15 text-amber-200 hover:bg-amber-400 hover:text-[#060911]'
              }`}
              title={hud.prepPhase ? '结束战前整备并开始第一波出怪 [Space]' : '提前开启下一波并获得额外 DP [Space]'}
            >
              {hud.prepPhase ? <Play className="h-3.5 w-3.5 fill-[#060911]" /> : <Radio className="h-3.5 w-3.5" />}
              <span>
                {hud.prepPhase ? '开始作战' : `开波 +${hud.waveBonusDp}DP`}
              </span>
              <span className="hidden opacity-75 sm:inline">[Space]</span>
            </button>
          )}

          <button
            type="button"
            onClick={onTriggerCipher}
            disabled={!hud.cipherReady && !hud.canForceCipher && !(hud.cipher && !hud.cipher.resolved)}
            className={`clip-tactical-sm flex items-center gap-1.5 border px-3 py-2 font-mono text-[11px] font-bold tracking-wider transition ${
              hud.cipherReady
                ? 'border-cyan-400/80 bg-cyan-400/20 text-cyan-100 hover:bg-cyan-400 hover:text-[#060911]'
                : hud.canForceCipher
                  ? 'border-amber-400/80 bg-amber-400/20 text-amber-100 hover:bg-amber-400 hover:text-[#060911]'
                  : 'cursor-not-allowed border-white/10 bg-[#080d18]/80 text-slate-500'
            }`}
            title={
              hud.canForceCipher
                ? '消耗 2 DP 强制破译场上敌军密盾 [C]'
                : '启动 CET-6 破译超频 [C]'
            }
          >
            <Zap className="h-3.5 w-3.5" />
            <span>
              {hud.cipherReady
                ? '破译超频'
                : hud.canForceCipher
                  ? '强破 -2DP'
                  : `冷却 ${Math.ceil(hud.cipherCooldown)}s`}
            </span>
            <span className="opacity-70">[C]</span>
          </button>

          <button
            type="button"
            onClick={onToggleSpeed}
            className={`flex items-center gap-1 border px-2.5 py-2 font-mono text-[11px] font-bold transition ${
              hud.speedMul === 2
                ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                : 'border-white/12 bg-[#080d18]/90 text-slate-200 hover:border-white/30'
            }`}
            title="切换倍速 [F]"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span className="tabular-nums">{hud.speedMul}×</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSectors('tech')}
            className="flex items-center gap-1.5 border border-white/12 bg-[#080d18]/90 px-2.5 py-2 font-mono text-[11px] text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
            title="战区与科技"
          >
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">战区/科技</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenCodex('codex')}
            className="flex items-center gap-1.5 border border-white/12 bg-[#080d18]/90 px-2.5 py-2 font-mono text-[11px] text-slate-200 transition hover:border-amber-400/50 hover:text-amber-200"
            title="词库 / 错题 / 60s 冲刺"
          >
            <BookOpen className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">词库</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleAudio('bgm')}
            className={`flex h-[34px] w-[34px] items-center justify-center border transition ${
              save.audio.bgm
                ? 'border-white/15 bg-[#080d18]/90 text-slate-200 hover:border-white/35'
                : 'border-white/10 bg-[#080d18]/70 text-slate-500'
            }`}
            title="切换背景音乐"
          >
            {save.audio.bgm ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => onSetPaused(hud.screen !== 'PAUSED')}
            className="flex h-[34px] w-[34px] items-center justify-center border border-white/15 bg-[#080d18]/90 text-slate-100 transition hover:border-cyan-400/60 hover:text-cyan-200"
            title="暂停 [P]"
          >
            {hud.screen === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* ─── CENTER FLOATING STRIP: Boss bar / Next wave preview / Onboarding / Toast (keeps lanes clear!) ─── */}
      <div className="pointer-events-none flex flex-1 flex-col items-center justify-start gap-1.5 px-3 pt-1.5">
        {hud.bossAlert && (
          <div className="w-full max-w-md border border-rose-500/60 bg-[#14070d]/92 px-3.5 py-1.5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="flex items-center gap-1.5 font-bold tracking-wider text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{hud.bossAlert.name}</span>
              </span>
              <span className="tabular-nums text-rose-200">
                {Math.ceil(hud.bossAlert.hp)} / {Math.ceil(hud.bossAlert.maxHp)}
              </span>
            </div>
            <div className="mt-0.5 truncate font-mono text-[10px] text-amber-300/90">
              {hud.bossAlert.abilityLabel}
            </div>
            <div className="mt-1 h-1.5 w-full bg-rose-950">
              <div
                className="h-full bg-gradient-to-r from-rose-600 to-amber-400 transition-all"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.bossAlert.hp / Math.max(1, hud.bossAlert.maxHp)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Merged single-bar Prep Phase + Wave 1 Preview */}
        {hud.prepPhase && !hud.bossAlert && (
          <div className="pointer-events-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-3 gap-y-1 border border-emerald-400/45 bg-[#061414]/90 px-3 py-1 font-mono text-[10px] text-emerald-100 backdrop-blur-md">
            <span className="font-bold tracking-wider text-emerald-300">
              战前整备 · 100%返还
            </span>
            {hud.nextWavePreview.length > 0 && (
              <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-l border-white/15 pl-2.5 text-slate-200">
                <span className="font-bold text-rose-300">W1</span>
                {hud.nextWavePreview.map((lp) => (
                  <span key={lp.laneIndex} className="flex flex-wrap items-center gap-1.5">
                    {hud.nextWavePreview.length > 1 && (
                      <span className="text-slate-500">L{lp.laneIndex + 1}</span>
                    )}
                    {lp.enemies.map((e) => (
                      <span key={`${lp.laneIndex}-${e.kind}`} className="inline-flex items-center gap-1 tabular-nums">
                        <span
                          className="inline-block h-2 w-2 rounded-sm"
                          style={{ backgroundColor: e.color }}
                        />
                        <span>{e.name.slice(0, 2)}</span>
                        <span className="text-slate-400">({e.hint})</span>
                        <span className="font-bold text-white">×{e.count}</span>
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            )}
            <button
              type="button"
              onClick={onCallNextWaveEarly}
              className="border border-emerald-400/70 bg-emerald-400/20 px-2.5 py-0.5 font-bold text-emerald-200 transition hover:bg-emerald-400 hover:text-[#060911]"
            >
              开始作战 [Space]
            </button>
          </div>
        )}

        {/* Between-wave Next Wave composition preview strip */}
        {!hud.prepPhase && !hud.waveActive && hud.nextWavePreview.length > 0 && !hud.bossAlert && (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border border-rose-400/35 bg-[#0e0a14]/88 px-3 py-1 font-mono text-[10px] backdrop-blur-md">
            <span className="font-bold tracking-wider text-rose-300">
              {`下波来袭 W${hud.waveIndex + 1}`}
            </span>
            {hud.nextWavePreview.map((lp) => (
              <span key={lp.laneIndex} className="flex flex-wrap items-center gap-2 text-slate-200">
                {hud.nextWavePreview.length > 1 && (
                  <span className="text-slate-500">L{lp.laneIndex + 1}</span>
                )}
                {lp.enemies.map((e) => (
                  <span key={`${lp.laneIndex}-${e.kind}`} className="inline-flex items-center gap-1 tabular-nums">
                    <span
                      className="inline-block h-2 w-2 rounded-sm"
                      style={{ backgroundColor: e.color }}
                    />
                    <span>{e.name.slice(0, 2)}</span>
                    <span className="text-slate-400">({e.hint})</span>
                    <span className="font-bold text-white">×{e.count}</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        )}

        {/* Zero-interruption CET-6 Ambient Word Immersion Stream (Top slot when clear) */}
        {wordStreamInTop && renderWordStreamBar(false)}

        {/* Concise onboarding strip */}
        {hud.onboardingStep !== 'done' && !hud.cipher && (
          <div className="pointer-events-auto flex items-center gap-3 border border-amber-400/35 bg-[#090f1d]/90 px-3.5 py-1 text-xs text-slate-200 backdrop-blur-md">
            <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-amber-300">
              {hud.onboardingStep === 'deploy' ? '布阵引导' : '主动超频'}
            </span>
            <span>
              {hud.onboardingStep === 'deploy'
                ? '点击下方干员放置于主路（可阻挡）或高台'
                : '需要爆费、全员提速或秒破密盾时，随时按 [C] 主动破译'}
            </span>
            <button
              type="button"
              onClick={onDismissOnboarding}
              className="text-slate-400 transition hover:text-white"
              aria-label="关闭提示"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Transient tactical toast */}
        {hud.toast && !hud.cipher && (
          <div
            className={`border bg-[#080d18]/92 px-3.5 py-1 font-mono text-[11px] backdrop-blur-md ${toastBorder}`}
          >
            {hud.toast.word && (
              <span className="mr-2 font-bold text-white">{hud.toast.word}</span>
            )}
            <span>{hud.toast.text}</span>
          </div>
        )}
      </div>

      {/* ─── BOTTOM STACK: Non-blocking Cipher / Compact Operator Inspector + Deployment Dock ─── */}
      <div className="pointer-events-none flex flex-col items-center gap-1.5 px-2 pb-2 sm:px-4 sm:pb-2.5">
        {/* Non-blocking CET-6 Cipher Overclock Terminal (docked at bottom — upper lanes always clear!) */}
        {hud.cipher && (
          <div className="pointer-events-auto clip-tactical-sm w-full max-w-4xl border border-cyan-400/65 bg-[#06101f]/96 px-3.5 py-2.5 shadow-[0_0_28px_rgba(34,211,238,0.22)] backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-cyan-300 uppercase">
                <Zap className="h-3.5 w-3.5 fill-cyan-300" />
                <span>
                  {hud.cipher.mode === 'cloze'
                    ? 'CLOZE DECRYPT · 语境填空'
                    : hud.cipher.mode === 'audio'
                      ? 'AUDIO DECRYPT · 听音辨义'
                      : 'CIPHER OVERCLOCK · 词义破译'}
                </span>
                {hud.slowMoActive && (
                  <span className="border border-cyan-400/40 bg-cyan-400/15 px-1.5 py-0.5 text-[9px] text-cyan-200">
                    TIME 0.35×
                  </span>
                )}
                {hud.cipher.isShieldLocked && hud.cipher.targetEnemyName && (
                  <span className="border border-amber-400/45 bg-amber-400/15 px-1.5 py-0.5 text-[9px] text-amber-200">
                    锁定破盾 · {hud.cipher.targetEnemyName}
                  </span>
                )}
                {hud.cipherStreak > 0 && (
                  <span className="text-amber-300">连对 ×{hud.cipherStreak}</span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {hud.cipher.mode === 'audio' && !hud.cipher.revealWord && (
                  <button
                    type="button"
                    onClick={onRevealCipherWord}
                    className="border border-amber-400/40 bg-amber-400/10 px-2 py-1 font-mono text-[10px] text-amber-200 hover:bg-amber-400/20"
                  >
                    显示拼写
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSpeakWord(hud.cipher?.word.word)}
                  className="flex items-center gap-1 border border-white/15 bg-[#0c1629] px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
                >
                  <Mic className="h-3 w-3" />
                  <span>重读 [R]</span>
                </button>
              </div>
            </div>

            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div
                  className={`font-bold tracking-wide text-white ${
                    hud.cipher.mode === 'cloze' ? 'text-sm leading-snug sm:text-base' : 'text-lg sm:text-xl'
                  }`}
                >
                  {hud.cipher.mode === 'audio' && hud.cipher.revealWord
                    ? hud.cipher.word.word
                    : hud.cipher.prompt}
                </div>
                {hud.cipher.subHint && (
                  <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {hud.cipher.subHint}
                  </div>
                )}
              </div>
              <span className="shrink-0 font-mono text-[10px] text-slate-500">
                误译 -3 DP 并换词（连错 2 次锁定 5s）
              </span>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {hud.cipher.choices.map((ch) => {
                const isWrong = hud.cipher!.wrongPickedIndices.includes(ch.index);
                const isRightFlash = hud.cipher!.resolved && ch.isCorrect;
                return (
                  <button
                    key={ch.index}
                    type="button"
                    disabled={hud.cipher!.resolved || isWrong}
                    onClick={() => onAnswerCipher(ch.index)}
                    className={`flex items-center gap-2 border px-2.5 py-1.5 text-left text-xs transition ${
                      isRightFlash
                        ? 'border-emerald-400 bg-emerald-400/20 text-emerald-100'
                        : isWrong
                          ? 'cursor-not-allowed border-rose-500/40 bg-rose-500/10 text-rose-300/60 line-through'
                          : 'border-white/15 bg-[#0c1629] text-slate-100 hover:border-cyan-400/70 hover:bg-cyan-400/12'
                    }`}
                  >
                    <span className="shrink-0 border border-white/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                      {CHOICE_KEYS[ch.index] ?? ch.index + 1}
                    </span>
                    <span className="line-clamp-1 leading-snug">{ch.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 h-1 w-full bg-slate-800">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.cipher.resolved ? 'bg-emerald-400' : 'bg-cyan-400'
                }`}
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.cipher.expiresIn / Math.max(0.1, hud.cipher.maxTime)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Compact horizontal Operator Inspector docked above bottom bar (Core never covered!) */}
        {hud.selectedDeployed && !hud.cipher && (
          <div className="pointer-events-auto clip-tactical-sm flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-slate-300/22 bg-[#080e1c]/95 px-3.5 py-2 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em]">
                  <span style={{ color: hud.selectedDeployed.accent }}>
                    {hud.selectedDeployed.code}
                  </span>
                  <span className="text-amber-300">{'▲'.repeat(hud.selectedDeployed.level)}</span>
                  {hud.selectedDeployed.stunTimer > 0 && (
                    <span className="bg-amber-500/25 px-1 py-0.5 text-[9px] font-bold text-amber-200">
                      瘫痪 {hud.selectedDeployed.stunTimer.toFixed(1)}s
                    </span>
                  )}
                  {hud.selectedDeployed.blockMax > 0 && (
                    <span
                      className={`px-1 py-0.5 text-[9px] ${
                        hud.selectedDeployed.onLane
                          ? 'bg-amber-400/15 text-amber-300'
                          : 'bg-slate-700/60 text-slate-400'
                      }`}
                    >
                      {hud.selectedDeployed.onLane ? '主路阻挡' : '非主路'}
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-white">{hud.selectedDeployed.name}</div>
              </div>

              <div className="hidden h-7 w-px bg-white/10 sm:block" />

              <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                <span><span className="text-slate-500">ATK </span>{Math.round(hud.selectedDeployed.damage)}</span>
                <span><span className="text-slate-500">RNG </span>{hud.selectedDeployed.range.toFixed(1)}</span>
                <span>
                  <span className="text-slate-500">BLK </span>
                  {hud.selectedDeployed.blockCount}/{hud.selectedDeployed.blockMax}
                </span>
                <span className="hidden text-slate-400 md:inline">KILL {hud.selectedDeployed.kills}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onCycleOpPriority}
                className="border border-white/15 bg-[#0e1628] px-2 py-1.5 font-mono text-[10px] text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-200"
                title="切换该干员优先索敌目标"
              >
                优先:{PRIORITY_LABELS[hud.selectedDeployed.priority]}
              </button>

              <div className="flex items-center gap-2 font-mono text-[10px]">
                <div className="flex flex-col items-end gap-0.5">
                  <span className="text-[9px] leading-none text-slate-400 tabular-nums">
                    SP {Math.floor(hud.selectedDeployed.sp)}/{hud.selectedDeployed.maxSp}
                  </span>
                  <div className="h-1.5 w-14 bg-slate-800 sm:w-16">
                    <div
                      className={`h-full transition-all ${
                        hud.selectedDeployed.skillReady ? 'bg-cyan-300' : 'bg-cyan-600'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          (hud.selectedDeployed.sp / Math.max(1, hud.selectedDeployed.maxSp)) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!hud.selectedDeployed.skillReady}
                  onClick={onTriggerOpSkill}
                  className={`clip-tactical-sm flex items-center gap-1 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-wider transition ${
                    hud.selectedDeployed.skillReady
                      ? 'bg-cyan-400 text-[#060911] hover:bg-cyan-300'
                      : 'cursor-not-allowed border border-white/10 bg-slate-900 text-slate-600'
                  }`}
                  title={hud.selectedDeployed.skillDesc}
                >
                  <Zap className="h-3 w-3" />
                  <span>{hud.selectedDeployed.skillName} [Space]</span>
                </button>
              </div>

              <button
                type="button"
                disabled={
                  hud.selectedDeployed.upgradeCost === null ||
                  hud.dp < hud.selectedDeployed.upgradeCost
                }
                onClick={onUpgradeOp}
                className={`flex items-center gap-1 border px-2.5 py-1.5 font-mono text-[10px] font-bold transition ${
                  hud.selectedDeployed.upgradeCost !== null &&
                  hud.dp >= hud.selectedDeployed.upgradeCost
                    ? 'border-amber-400/60 bg-amber-400/15 text-amber-200 hover:bg-amber-400 hover:text-[#060911]'
                    : 'cursor-not-allowed border-white/10 bg-slate-900 text-slate-600'
                }`}
              >
                <ArrowUpCircle className="h-3 w-3" />
                <span>
                  {hud.selectedDeployed.upgradeCost === null
                    ? '满阶'
                    : hud.selectedDeployed.nextStats
                      ? `升阶 [U] ${hud.selectedDeployed.upgradeCost} (ATK→${hud.selectedDeployed.nextStats.damage}${
                          hud.selectedDeployed.nextStats.blockMax > hud.selectedDeployed.blockMax
                            ? ` · 阻${hud.selectedDeployed.nextStats.blockMax}`
                            : ''
                        })`
                      : `升阶 [U] ${hud.selectedDeployed.upgradeCost}`}
                </span>
              </button>

              <button
                type="button"
                onClick={onRetreatOp}
                className="border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 font-mono text-[10px] font-bold text-rose-300 transition hover:bg-rose-500 hover:text-white"
              >
                撤离 +{hud.selectedDeployed.retreatRefund}{hud.prepPhase ? ' (100%)' : ''}
              </button>

              <button
                type="button"
                onClick={onDeselect}
                className="border border-white/12 bg-[#101829] p-1.5 text-slate-400 transition hover:border-white/35 hover:text-white"
                aria-label="关闭面板"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Quick-Cast Skill Strip (fire ready operator skills directly without clicking tiles!) */}
        {!hud.cipher && !hud.selectedDeployed && hud.quickSkills.length > 0 && (
          <div className="pointer-events-auto flex w-full max-w-4xl items-center gap-1.5 overflow-x-auto border border-white/10 bg-[#070d19]/90 px-2.5 py-1.5 backdrop-blur-md">
            <span className="shrink-0 font-mono text-[9px] tracking-[0.18em] text-slate-500">
              SKILLS
            </span>
            {hud.quickSkills.map((qs) => {
              const pct = Math.min(100, (qs.sp / Math.max(1, qs.maxSp)) * 100);
              return (
                <button
                  key={qs.uid}
                  type="button"
                  disabled={!qs.skillReady}
                  onClick={() => onTriggerQuickSkill(qs.uid)}
                  className={`relative shrink-0 overflow-hidden border px-2 py-1 font-mono text-[10px] transition ${
                    qs.skillReady
                      ? 'border-amber-300/80 bg-amber-400/20 font-bold text-amber-100 hover:bg-amber-300 hover:text-[#060911]'
                      : 'cursor-default border-white/10 bg-[#0c1424] text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    {qs.skillReady && <Zap className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />}
                    <span>{qs.name.slice(0, 2)}·{qs.skillName}</span>
                  </span>
                  <span
                    className="absolute bottom-0 left-0 h-0.5 transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: qs.skillReady ? '#fde047' : qs.color,
                    }}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* WORD STREAM docked cleanly above deck whenever top bar is occupied by prep/boss/toast */}
        {wordStreamInBottom && renderWordStreamBar(true)}

        {/* Hovered or Selected Card tactical brief strip */}
        {!hud.cipher && !hud.selectedDeployed && previewCardDef && (
          <div className="pointer-events-none flex w-full max-w-4xl items-center justify-between gap-3 border border-white/10 bg-[#070d19]/90 px-3 py-1 font-mono text-[10px] backdrop-blur-md">
            <span style={{ color: previewCardDef.accent }} className="font-bold">
              {previewCardDef.roleLabel}
            </span>
            <span className="truncate text-slate-300">{previewCardDef.summary}</span>
            <span className="hidden shrink-0 text-slate-500 sm:inline">
              ATK {previewCardDef.damage} · RNG {previewCardDef.range}
            </span>
          </div>
        )}

        {/* Bottom Operator Deployment Dock */}
        <div className="pointer-events-auto flex w-full max-w-4xl items-stretch gap-2 border border-white/12 bg-[#070c17]/92 p-2 backdrop-blur-md">
          {/* Live DP + Deploy Cap + Continuous Toggle */}
          <div className="flex min-w-[96px] flex-col justify-between border-r border-white/10 pr-2.5 pl-1 sm:min-w-[112px]">
            <div className="flex items-start justify-between gap-1">
              <div>
                <div className="font-mono text-[9px] tracking-[0.18em] text-amber-300/90">DP</div>
                <div className="font-mono text-2xl leading-none font-bold text-amber-300 tabular-nums sm:text-3xl">
                  {Math.floor(hud.dp)}
                </div>
              </div>
              <div className="text-right font-mono text-[9px] leading-tight">
                <div className="text-slate-500">编制</div>
                <div
                  className={`font-bold tabular-nums ${
                    hud.deployedCount >= hud.maxDeployCap ? 'text-rose-300' : 'text-slate-200'
                  }`}
                >
                  {hud.deployedCount}/{hud.maxDeployCap}
                </div>
              </div>
            </div>
            <div>
              <div className="h-1 w-full bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${dpPct}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between gap-1 font-mono text-[9px] text-slate-400 tabular-nums">
                <span>+{hud.dpRegenRate.toFixed(1)}/s</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onToggleContinuousDeploy}
                    className={`border px-1 py-0.5 text-[8px] transition ${
                      hud.continuousDeploy
                        ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                        : 'border-white/10 text-slate-500 hover:text-slate-300'
                    }`}
                    title="开启后放置干员不取消选卡（按住 Shift 也可连放）"
                  >
                    {hud.continuousDeploy ? '连放ON' : '单放'}
                  </button>
                  {hud.selectedCardId && (
                    <button
                      type="button"
                      onClick={onDeselect}
                      className="text-rose-300/90 hover:text-rose-200"
                      title="取消布阵 [Esc]"
                    >
                      取消
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 5 Operator Cards */}
          <div className="grid flex-1 grid-cols-5 gap-1.5">
            {OPERATOR_ORDER.map((id, idx) => {
              const def = OPERATORS[id];
              const isSelected = hud.selectedCardId === id;
              const affordable = hud.dp >= def.cost;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectCard(id)}
                  onMouseEnter={() => setHoveredCardId(id)}
                  onMouseLeave={() => setHoveredCardId((prev) => (prev === id ? null : prev))}
                  className={`clip-tactical-sm relative flex flex-col justify-between border px-2 py-2 text-left transition sm:px-2.5 ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-400/15 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                      : affordable
                        ? 'border-white/12 bg-[#0c1424] hover:border-slate-300/40'
                        : 'border-white/8 bg-[#080d17] opacity-50'
                  }`}
                >
                  <div
                    className="h-0.5 w-full"
                    style={{ backgroundColor: isSelected ? '#22d3ee' : def.color }}
                  />

                  <div className="mt-1 flex items-center justify-between font-mono text-[10px]">
                    <span className="text-slate-500">[{idx + 1}]</span>
                    <span
                      className={`font-bold tabular-nums ${
                        affordable ? 'text-amber-300' : 'text-rose-400'
                      }`}
                    >
                      {def.cost}
                    </span>
                  </div>

                  <div className="mt-0.5 flex items-center gap-1.5">
                    <OperatorEmblem id={id} accent={def.accent} />
                    <span className="truncate text-xs font-bold text-slate-50">{def.name}</span>
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-1 font-mono text-[9px] text-slate-400">
                    <span className={def.placement === 'high' ? 'text-cyan-300/90' : 'text-amber-300/90'}>
                      {def.placement === 'high' ? '高台' : '地面'}
                    </span>
                    <span className="hidden truncate text-slate-300/90 sm:inline">
                      {OPERATOR_BADGES[id]}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── PAUSE OVERLAY ─── */}
      {hud.screen === 'PAUSED' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/78 p-4 backdrop-blur-sm">
          <div className="clip-tactical w-full max-w-sm border border-slate-300/20 bg-[#0b111e] p-6 shadow-2xl">
            <div className="font-mono text-[10px] tracking-[0.26em] text-cyan-300 uppercase">
              OPERATION SUSPENDED
            </div>
            <h2 className="mt-1 text-xl font-bold tracking-[0.14em] text-white">行动已暂停</h2>
            <p className="mt-1 font-mono text-xs text-slate-400">
              {hud.opCode} · {hud.opName}
            </p>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onSetPaused(false)}
                className="clip-tactical-sm flex items-center justify-center gap-2 bg-amber-400 py-2.5 text-xs font-bold tracking-[0.16em] text-[#060911] hover:bg-amber-300"
              >
                <Play className="h-3.5 w-3.5 fill-[#060911]" />
                <span>继续部署</span>
              </button>
              <button
                type="button"
                onClick={onRestartOp}
                className="flex items-center justify-center gap-2 border border-white/15 bg-[#10192b] py-2.5 text-xs font-semibold tracking-wider text-slate-100 hover:border-cyan-400/50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>重新部署本战区</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenSectors('sectors')}
                className="flex items-center justify-center gap-2 border border-white/15 bg-[#10192b] py-2.5 text-xs font-semibold tracking-wider text-slate-100 hover:border-cyan-400/50"
              >
                <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                <span>战区与科技</span>
              </button>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="flex items-center justify-center gap-2 border border-white/10 bg-[#0d1422] py-2.5 text-xs font-semibold tracking-wider text-slate-300 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>返回主界面</span>
              </button>
            </div>

            {/* Audio toggles */}
            <div className="mt-4 grid grid-cols-3 gap-1.5 border-t border-white/10 pt-4 font-mono text-[10px]">
              {(['bgm', 'sfx', 'autoSpeak'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onToggleAudio(k)}
                  className={`border py-1.5 tracking-wider transition ${
                    save.audio[k]
                      ? 'border-cyan-400/45 bg-cyan-400/10 text-cyan-200'
                      : 'border-white/10 text-slate-500'
                  }`}
                >
                  {k === 'autoSpeak' ? 'TTS' : k.toUpperCase()} {save.audio[k] ? 'ON' : 'OFF'}
                </button>
              ))}
            </div>

            {/* Inline reset save confirm */}
            <div className="mt-4 border-t border-white/10 pt-3 text-center">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="font-mono text-[10px] tracking-wider text-rose-400/80 hover:text-rose-300"
                >
                  重置全部存档数据
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 text-xs">
                  <span className="text-rose-300">确认清空进度？</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onHardReset();
                    }}
                    className="border border-rose-500 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-rose-200 hover:bg-rose-500 hover:text-white"
                  >
                    确认
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="border border-white/15 px-2.5 py-0.5 font-mono text-[10px] text-slate-300"
                  >
                    取消
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── VICTORY / DEFEAT RESULT OVERLAY ─── */}
      {hud.summary && (hud.screen === 'VICTORY' || hud.screen === 'DEFEAT') && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/84 p-4 backdrop-blur-sm">
          <div className="clip-tactical flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden border border-slate-300/20 bg-[#0b111e] shadow-2xl">
            <div
              className={`border-b border-white/10 px-6 py-5 ${
                hud.summary.victory ? 'bg-amber-400/10' : 'bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div
                    className={`font-mono text-[10px] tracking-[0.26em] uppercase ${
                      hud.summary.victory ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  >
                    {hud.summary.victory ? 'OPERATION ACCOMPLISHED' : 'CORE BREACHED'}
                  </div>
                  <h2 className="mt-1 text-2xl font-bold tracking-[0.12em] text-white">
                    {hud.summary.victory ? '防线守卫成功' : '核心防线失守'}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-slate-400">
                    {hud.summary.opCode} · {hud.summary.opName}
                    {hud.summary.usedFinalWaveRetry && (
                      <span className="ml-2 text-amber-300">· 终波回溯（上限 2★）</span>
                    )}
                  </p>
                </div>

                {hud.summary.victory && (
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((i) => (
                      <Star
                        key={i}
                        className={`h-7 w-7 ${
                          i <= hud.summary!.stars
                            ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                            : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-3 gap-2 font-mono sm:grid-cols-5">
                <div className="border border-white/10 bg-[#0d1526] p-2.5 text-center">
                  <div className="text-[9px] text-slate-500">耗时</div>
                  <div className="mt-0.5 text-sm font-bold text-slate-100 tabular-nums">
                    {Math.floor(hud.summary.clearTimeSec)}s
                  </div>
                </div>
                <div className="border border-white/10 bg-[#0d1526] p-2.5 text-center">
                  <div className="text-[9px] text-slate-500">击破</div>
                  <div className="mt-0.5 text-sm font-bold text-slate-100 tabular-nums">
                    {hud.summary.kills}
                  </div>
                </div>
                <div className="border border-white/10 bg-[#0d1526] p-2.5 text-center">
                  <div className="text-[9px] text-slate-500">漏怪</div>
                  <div className="mt-0.5 text-sm font-bold text-rose-300 tabular-nums">
                    {hud.summary.leaks}
                  </div>
                </div>
                <div className="border border-white/10 bg-[#0d1526] p-2.5 text-center">
                  <div className="text-[9px] text-slate-500">破译</div>
                  <div className="mt-0.5 text-sm font-bold text-cyan-300 tabular-nums">
                    {hud.summary.ciphersSolved}
                  </div>
                </div>
                <div className="col-span-2 border border-white/10 bg-[#0d1526] p-2.5 text-center sm:col-span-1">
                  <div className="text-[9px] text-slate-500">碎片</div>
                  <div className="mt-0.5 text-sm font-bold text-amber-300 tabular-nums">
                    +{hud.summary.shardsGained}
                  </div>
                </div>
              </div>

              {hud.summary.wrongWords.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-[0.2em] text-rose-300 uppercase">
                      本战误译错词 ({hud.summary.wrongWords.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenCodex('mistakes')}
                      className="font-mono text-[10px] text-amber-300 hover:text-amber-200"
                    >
                      打开错题本复核 →
                    </button>
                  </div>
                  <div className="mt-1.5 max-h-32 divide-y divide-white/8 overflow-y-auto border border-rose-500/25 bg-[#120a12]">
                    {hud.summary.wrongWords.map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-rose-200">{w.word}</span>
                          <span className="ml-2 truncate text-[11px] text-slate-400">{w.meaning}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSpeakWord(w.word)}
                          className="shrink-0 border border-white/12 p-1 text-slate-400 hover:border-rose-400/50 hover:text-rose-200"
                          aria-label={`朗读 ${w.word}`}
                        >
                          <Mic className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {hud.summary.unlockedWords.length > 0 && (
                <div className="mt-4">
                  <div className="font-mono text-[10px] tracking-[0.2em] text-slate-400 uppercase">
                    本战焦点沉浸词汇 ({hud.summary.unlockedWords.length} 词 · 局内高频复现)
                  </div>
                  <div className="mt-2 max-h-40 divide-y divide-white/8 overflow-y-auto border border-white/10 bg-[#090f1d]">
                    {hud.summary.unlockedWords.map((w) => {
                      const isBookmarked = Boolean(save.mistakes[w.id]);
                      const seenCount = save.wordMastery[w.id]?.seen ?? 0;
                      return (
                        <div
                          key={w.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-cyan-200">{w.word}</span>
                            {w.phonetic && (
                              <span className="ml-2 font-mono text-[10px] text-slate-500">
                                {w.phonetic}
                              </span>
                            )}
                            {seenCount > 0 && (
                              <span className="ml-2 font-mono text-[10px] text-emerald-300/90 tabular-nums">
                                沉浸×{seenCount}
                              </span>
                            )}
                            <div className="truncate text-[11px] text-slate-400">{w.meaning}</div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onBookmarkWord(w.id)}
                              className={`flex items-center gap-1 border px-2 py-1 font-mono text-[10px] transition ${
                                isBookmarked
                                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                                  : 'border-white/12 text-slate-400 hover:border-amber-400/50 hover:text-amber-200'
                              }`}
                              title={isBookmarked ? '已收入错题档案' : '标为生词并记入错题档案'}
                            >
                              {isBookmarked ? (
                                <BookmarkCheck className="h-3 w-3 text-amber-300" />
                              ) : (
                                <BookmarkPlus className="h-3 w-3" />
                              )}
                              <span>{isBookmarked ? '已入错题' : '标生词'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onSpeakWord(w.word)}
                              className="border border-white/12 p-1.5 text-slate-400 hover:border-cyan-400/50 hover:text-cyan-200"
                              aria-label={`朗读 ${w.word}`}
                            >
                              <Mic className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onOpenSectors('tech')}
                  className="border border-white/15 bg-[#10192b] px-4 py-2.5 text-xs font-semibold tracking-wider text-slate-200 hover:border-cyan-400/50"
                >
                  战区与科技
                </button>
                <button
                  type="button"
                  onClick={onRestartOp}
                  className="flex items-center gap-1.5 border border-white/15 bg-[#10192b] px-4 py-2.5 text-xs font-semibold tracking-wider text-slate-100 hover:border-amber-400/50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重新部署</span>
                </button>
                {!hud.summary.victory && hud.summary.canRetryFinalWave && (
                  <button
                    type="button"
                    onClick={onRetryFinalWave}
                    className="clip-tactical-sm flex items-center gap-1.5 bg-amber-400 px-5 py-2.5 text-xs font-bold tracking-[0.12em] text-[#060911] hover:bg-amber-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>重战最终波</span>
                  </button>
                )}
                {hud.summary.victory && hud.summary.nextOpId && (
                  <button
                    type="button"
                    onClick={() => onStartNextOp(hud.summary!.nextOpId!)}
                    className="clip-tactical-sm flex items-center gap-1.5 bg-amber-400 px-5 py-2.5 text-xs font-bold tracking-[0.14em] text-[#060911] hover:bg-amber-300"
                  >
                    <span>下一战区</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
