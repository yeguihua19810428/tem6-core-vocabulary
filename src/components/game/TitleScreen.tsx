import React, { useState } from 'react';
import {
  Sword,
  Wand2,
  Crosshair,
  Zap,
  Volume2,
  VolumeX,
  Play,
  Sparkles,
  BookOpen,
  Flame,
} from 'lucide-react';
import { JOB_ORDER, JOBS } from '../../game/data';
import { getTodayKey } from '../../game/systems';
import { JOB_SPRITE_URLS, TITLE_HERO_URL } from '../../game/assets';
import type { GameSave, JobId } from '../../game/types';

interface TitleScreenProps {
  save: GameSave;
  onStart: (job: JobId, playerName: string) => void;
  onOpenSprint: () => void;
  onEnterDailyRun: () => void;
  onToggleAudio: (key: 'bgm' | 'sfx' | 'autoSpeak') => void;
}

const JOB_ICONS: Record<JobId, React.ComponentType<{ className?: string }>> = {
  warrior: Sword,
  mage: Wand2,
  archer: Crosshair,
  thief: Zap,
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  onStart,
  onOpenSprint,
  onEnterDailyRun,
  onToggleAudio,
}) => {
  const dailyDone = save.lastDailyClearDate === getTodayKey();
  const [selectedJob, setSelectedJob] = useState<JobId>(save.job);
  const [playerName, setPlayerName] = useState<string>(save.playerName || '星旅者');

  const [heroLoaded, setHeroLoaded] = useState(true);
  const [portraitFailed, setPortraitFailed] = useState<Partial<Record<JobId, boolean>>>({});

  const activeJob = JOBS[selectedJob];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = playerName.trim().slice(0, 12) || '星旅者';
    onStart(selectedJob, cleaned);
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-sky-900 via-slate-900 to-slate-950 px-4 py-6">
      {/* Full-bleed illustrated key art backdrop */}
      {heroLoaded && (
        <img
          src={TITLE_HERO_URL}
          alt="星象浮岛全景插画"
          referrerPolicy="no-referrer"
          onError={() => setHeroLoaded(false)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
      )}
      {/* Measured scrim for crisp WCAG AA contrast over sunlit illustration */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/45 via-slate-950/35 to-slate-950/80" />

      {/* Top-right audio toggles */}
      <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onToggleAudio('bgm')}
          className={`flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 backdrop-blur-md transition ${
            save.audio.bgm
              ? 'border-amber-300/40 bg-slate-900/80 text-amber-200'
              : 'border-slate-700/80 bg-slate-950/75 text-slate-400'
          }`}
        >
          {save.audio.bgm ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          配乐
        </button>
        <button
          type="button"
          onClick={() => onToggleAudio('sfx')}
          className={`flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 backdrop-blur-md transition ${
            save.audio.sfx
              ? 'border-sky-300/40 bg-slate-900/80 text-sky-200'
              : 'border-slate-700/80 bg-slate-950/75 text-slate-400'
          }`}
        >
          {save.audio.sfx ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          音效
        </button>
        <button
          type="button"
          onClick={() => onToggleAudio('autoSpeak')}
          className={`flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 backdrop-blur-md transition ${
            save.audio.autoSpeak
              ? 'border-emerald-300/40 bg-slate-900/80 text-emerald-200'
              : 'border-slate-700/80 bg-slate-950/75 text-slate-400'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          自动读词
        </button>
      </div>

      {/* Main title & job cards */}
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-5"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2 text-xs font-medium tracking-[0.25em] text-amber-300/90">
            <Sparkles className="h-3.5 w-3.5" />
            横版动作冒险 RPG · 六级词魂共鸣
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <h1 className="text-4xl font-bold tracking-wider text-amber-50 drop-shadow-[0_4px_18px_rgba(245,158,11,0.45)] sm:text-6xl">
            星象浮岛
          </h1>
          <p className="max-w-xl text-sm text-slate-200/90 sm:text-base">
            穿梭星语村与七大大陆，自由跳跃、连击爆装、转职觉醒；战斗中顺手击破六级词魂，触发暴击狂热与 Boss 破盾。
          </p>
          {!save.hasStarted && (
            <p className="text-xs font-semibold text-emerald-300/95">
              首次进入自动开启手把手新手引导 · 30 秒轻松上手（完成即送金币与强化卷）
            </p>
          )}
        </div>

        {/* 4 Job Cards */}
        <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
          {JOB_ORDER.map((jobId) => {
            const job = JOBS[jobId];
            const Icon = JOB_ICONS[jobId];
            const selected = selectedJob === jobId;
            return (
              <button
                key={jobId}
                type="button"
                onClick={() => setSelectedJob(jobId)}
                className={`group flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left backdrop-blur-md transition duration-150 ${
                  selected
                    ? 'scale-[1.02] border-amber-300/80 bg-slate-900/90 shadow-[0_0_24px_rgba(251,191,36,0.22)]'
                    : 'border-slate-700/70 bg-slate-950/75 hover:border-slate-500/80 hover:bg-slate-900/80'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className="flex h-16 w-16 shrink-0 items-end justify-center overflow-hidden rounded-xl border border-white/20 p-1"
                    style={{
                      background: `radial-gradient(circle at 50% 65%, ${job.accentColor}40, ${job.primaryColor}22 70%, rgba(15,23,42,0.45))`,
                      color: job.accentColor,
                    }}
                  >
                    {!portraitFailed[jobId] ? (
                      <img
                        src={JOB_SPRITE_URLS[jobId]}
                        alt={job.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setPortraitFailed((prev) => ({ ...prev, [jobId]: true }))
                        }
                        className="h-full w-full object-contain drop-shadow-[0_4px_8px_rgba(15,23,42,0.65)] transition-transform duration-150 group-hover:scale-110"
                      />
                    ) : (
                      <Icon className="h-7 w-7 self-center" />
                    )}
                  </span>
                  <span className="self-start text-[11px] font-medium text-slate-300/80">
                    {job.englishTag}
                  </span>
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-base font-bold text-slate-50">{job.name}</span>
                    <span className="text-[11px] text-amber-200/85">
                      {job.tiers[1].title}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300/85">
                    {job.tagline}
                  </p>
                </div>
                <div className="mt-auto grid w-full grid-cols-3 gap-1 border-t border-white/10 pt-2 text-[11px] tabular-nums text-slate-300">
                  <div>
                    <span className="text-slate-500">HP </span>
                    {job.baseHp}
                  </div>
                  <div>
                    <span className="text-slate-500">ATK </span>
                    {job.baseAtk}
                  </div>
                  <div>
                    <span className="text-slate-500">暴击 </span>
                    {Math.round(job.critBase * 100)}%
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Job Skill Preview + Nickname + Start */}
        <div className="flex w-full flex-col gap-3 rounded-xl border border-amber-200/20 bg-slate-950/80 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
            <span className="font-semibold text-amber-200">
              {activeJob.name}招牌技：
            </span>
            {activeJob.skills.map((s) => (
              <span key={s.id} className="whitespace-nowrap">
                <kbd className="mr-1 rounded border border-amber-200/30 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                  {s.key}
                </kbd>
                {s.name}
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <span className="whitespace-nowrap shrink-0 text-slate-400">旅者昵称</span>
              <input
                type="text"
                maxLength={12}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="星旅者"
                className="h-11 w-32 rounded-lg border border-slate-700 bg-slate-900/90 px-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/70"
              />
            </label>
            <button
              type="button"
              onClick={onEnterDailyRun}
              className={`flex h-11 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-xs font-bold whitespace-nowrap shrink-0 transition ${
                dailyDone
                  ? 'border-emerald-300/45 bg-emerald-950/65 text-emerald-100 hover:bg-emerald-900/60'
                  : 'border-fuchsia-300/55 bg-fuchsia-950/75 text-fuchsia-100 hover:bg-fuchsia-900/70'
              }`}
            >
              <Flame className={`h-3.5 w-3.5 ${dailyDone ? 'text-emerald-300' : 'text-amber-300'}`} />
              {dailyDone ? `每日已通${save.dailyStreak ? `·${save.dailyStreak}天` : ''}` : '每日挑战'}
            </button>
            <button
              type="button"
              onClick={onOpenSprint}
              className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-sky-300/50 bg-sky-950/75 px-4 text-xs font-bold text-sky-100 whitespace-nowrap shrink-0 transition hover:border-sky-300 hover:bg-sky-900/70"
            >
              <Zap className="h-3.5 w-3.5 text-sky-300" />
              星渊狂飙 60s
            </button>
            <button
              type="submit"
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 px-6 text-sm font-bold text-slate-950 whitespace-nowrap shrink-0 shadow-[0_6px_20px_rgba(245,158,11,0.35)] transition hover:from-amber-300 hover:to-amber-400 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              {save.hasStarted ? '继续冒险' : '开始冒险'}
            </button>
          </div>
        </div>

        {/* Concise progress & controls hint */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-300/80 tabular-nums">
          {save.hasStarted && (
            <span className="text-amber-200/90">
              当前存档：Lv.{save.level} {JOBS[save.job].tiers[save.jobTier].title} · 通关 {save.clearedStageIds.length}/132 关 · 金币 {save.coins}
            </span>
          )}
          <span>操作：WASD/方向键 移动 · 空格 二段跳 · Shift 极限闪避 · J/Z 普攻 · X/C/V 技能 · 满能 1/2/3 星落觉醒</span>
        </div>
      </form>
    </div>
  );
};
