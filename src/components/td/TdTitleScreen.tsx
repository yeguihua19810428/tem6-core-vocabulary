import React, { useEffect, useMemo } from 'react';
import { BookOpen, Cpu, Play, Volume2, VolumeX, Mic, MicOff, Crosshair } from 'lucide-react';
import { OPERATIONS, TD_KEYART_URL } from '../../game/td/data';
import type { TdSave } from '../../game/td/types';

interface TdTitleScreenProps {
  save: TdSave;
  onStartDeploy: () => void;
  onOpenSectors: () => void;
  onOpenCodex: (tab?: 'codex' | 'mistakes' | 'sprint') => void;
  onToggleAudio: (key: 'bgm' | 'sfx' | 'autoSpeak') => void;
}

export const TdTitleScreen: React.FC<TdTitleScreenProps> = ({
  save,
  onStartDeploy,
  onOpenSectors,
  onOpenCodex,
  onToggleAudio,
}) => {
  const stats = useMemo(() => {
    const cleared = Object.keys(save.opStars).length;
    const totalStars = Object.values(save.opStars).reduce((acc, s) => acc + s, 0);
    const maxStars = OPERATIONS.length * 3;
    const mastered = Object.values(save.wordMastery).filter((w) => w.correct > 0).length;
    const exposed = Object.values(save.wordMastery).filter((w) => (w.seen ?? 0) > 0 || w.correct > 0).length;
    return {
      cleared,
      totalOps: OPERATIONS.length,
      totalStars,
      maxStars,
      mastered,
      exposed,
      mistakes: Object.values(save.mistakes).filter((m) => !m.mastered).length,
    };
  }, [save]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        e.preventDefault();
        onStartDeploy();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartDeploy]);

  return (
    <div className="relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#060911] text-slate-100 select-none">
      {/* Full-bleed eclipse citadel key art */}
      <img
        src={TD_KEYART_URL}
        alt="裂隙防线要塞主视觉"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
        draggable={false}
      />

      {/* Directional obsidian scrim preserving center luminance & crisp left typography */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060911]/92 via-[#060911]/58 to-[#060911]/72" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/95 via-transparent to-[#060911]/60" />

      {/* Subtle architectural reticle grid overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.4) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Top tactical chrome */}
      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.22em] text-slate-300/80 uppercase">
          <span>RIFT PROTOCOL</span>
          <span className="text-slate-600">·</span>
          <span className="text-cyan-300/90">CET-6 TACTICAL TD</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleAudio('bgm')}
            className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] tracking-wider transition ${
              save.audio.bgm
                ? 'border-cyan-400/40 bg-[#0c1220]/80 text-cyan-200 hover:border-cyan-300'
                : 'border-white/10 bg-[#0c1220]/60 text-slate-500 hover:text-slate-300'
            }`}
            title="切换背景音乐"
          >
            {save.audio.bgm ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>BGM</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleAudio('sfx')}
            className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] tracking-wider transition ${
              save.audio.sfx
                ? 'border-amber-400/40 bg-[#0c1220]/80 text-amber-200 hover:border-amber-300'
                : 'border-white/10 bg-[#0c1220]/60 text-slate-500 hover:text-slate-300'
            }`}
            title="切换音效"
          >
            <span>SFX</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleAudio('autoSpeak')}
            className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] tracking-wider transition ${
              save.audio.autoSpeak
                ? 'border-cyan-400/40 bg-[#0c1220]/80 text-cyan-200 hover:border-cyan-300'
                : 'border-white/10 bg-[#0c1220]/60 text-slate-500 hover:text-slate-300'
            }`}
            title="切换自动朗读"
          >
            {save.audio.autoSpeak ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
            <span>TTS</span>
          </button>
        </div>
      </header>

      {/* Main focal lockup */}
      <main className="relative z-10 flex flex-1 flex-col justify-center px-6 pb-8 sm:px-10 md:px-16">
        <div className="max-w-2xl">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px w-8 bg-amber-400/80" />
            <span className="font-mono text-xs tracking-[0.24em] text-amber-300/95 uppercase">
              SECTOR 01–07 · 2,562 CORE WORDS
            </span>
          </div>

          <h1 className="text-5xl font-bold tracking-[0.14em] text-slate-50 drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)] sm:text-7xl">
            裂隙防线
          </h1>

          <p className="mt-3 font-mono text-xs tracking-[0.26em] text-cyan-300/85 uppercase sm:text-sm">
            RIFT PROTOCOL · 暗黑战术塔防
          </p>

          <p className="mt-5 max-w-lg text-sm leading-relaxed text-slate-300/90 sm:text-base">
            暗黑战术塔防 × 2,562 六级核心词 · 伴随式词场潜移默化沉浸。部署五类干员封锁双线裂隙，
            战斗视听高频浸润核心词汇，关键时刻可随时按 [C] 主动破译击碎密盾、触发全员超频。
          </p>

          {/* Primary actions */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartDeploy}
              className="clip-tactical-sm group flex items-center gap-3 bg-amber-400 px-7 py-3.5 text-sm font-bold tracking-[0.16em] text-[#060911] transition hover:bg-amber-300 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-[#060911]" />
              <span>开始部署</span>
              <span className="border-l border-[#060911]/25 pl-2.5 font-mono text-[11px] font-semibold tracking-wider text-[#060911]/75">
                ENTER
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSectors}
              className="clip-tactical-sm flex items-center gap-2.5 border border-slate-300/25 bg-[#0c1220]/85 px-5 py-3.5 text-sm font-semibold tracking-[0.12em] text-slate-100 backdrop-blur-sm transition hover:border-cyan-400/60 hover:text-cyan-200"
            >
              <Cpu className="h-4 w-4 text-cyan-400" />
              <span>战区与科技</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCodex('codex')}
              className="clip-tactical-sm flex items-center gap-2.5 border border-slate-300/20 bg-[#0c1220]/75 px-5 py-3.5 text-sm font-semibold tracking-[0.12em] text-slate-200 backdrop-blur-sm transition hover:border-amber-400/50 hover:text-amber-200"
            >
              <BookOpen className="h-4 w-4 text-amber-400" />
              <span>词库 / 60s</span>
            </button>
          </div>

          {stats.mistakes > 0 && (
            <button
              type="button"
              onClick={() => onOpenCodex('mistakes')}
              className="mt-4 inline-flex items-center gap-2 border-b border-rose-400/40 pb-0.5 font-mono text-xs text-rose-300/90 transition hover:border-rose-300 hover:text-rose-200"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>错题档案待复核：{stats.mistakes} 词</span>
            </button>
          )}
        </div>
      </main>

      {/* Hairline tactical telemetry footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#060911]/75 backdrop-blur-md">
        <div className="grid grid-cols-2 divide-x divide-white/10 sm:grid-cols-4">
          <div className="px-6 py-3.5 sm:px-10">
            <div className="font-mono text-[10px] tracking-[0.2em] text-slate-400 uppercase">CLEARED OPS</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-slate-100 tabular-nums">
              {stats.cleared}
              <span className="text-sm font-normal text-slate-500"> / {stats.totalOps}</span>
            </div>
          </div>
          <div className="px-6 py-3.5">
            <div className="font-mono text-[10px] tracking-[0.2em] text-slate-400 uppercase">EVALUATION STARS</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-amber-300 tabular-nums">
              {stats.totalStars}
              <span className="text-sm font-normal text-slate-500"> / {stats.maxStars}</span>
            </div>
          </div>
          <div className="border-t border-white/10 px-6 py-3.5 sm:border-t-0">
            <div className="font-mono text-[10px] tracking-[0.2em] text-slate-400 uppercase">TACTICAL SHARDS</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-cyan-300 tabular-nums">{save.shards}</div>
          </div>
          <div className="border-t border-white/10 px-6 py-3.5 sm:border-t-0">
            <div className="font-mono text-[10px] tracking-[0.2em] text-slate-400 uppercase">CET-6 IMMERSION</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-slate-100 tabular-nums">
              {stats.exposed}
              <span className="ml-2 text-[11px] font-normal text-slate-500">
                已破译 {stats.mastered} · {save.totalCiphersSolved} 次
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
