import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import type { TutorialHudState, TutorialStepId } from '../../game/types';

interface TutorialCoachProps {
  tutorial: TutorialHudState;
  isTown: boolean;
  onQuickStartStage: () => void;
  onAdvanceStep: () => void;
  onSkip: () => void;
  onOpenGuide: () => void;
}

const STEP_COPY: Record<
  Exclude<TutorialStepId, 'done'>,
  {
    badge: string;
    title: string;
    tip: string;
    keys?: string[];
  }
> = {
  move_jump: {
    badge: '第 1 步 · 走动与跳跃',
    title: '左右走两步，再跳一下！',
    tip: '电脑用方向键/AD 和空格；手机点左下方向键和「跳跃」',
    keys: ['A / D', '空格'],
  },
  enter_stage: {
    badge: '第 2 步 · 出发冒险',
    title: '去打第 1 关爆装备！',
    tip: '向右走到「冒险光门」按 F，或直接点下面按钮出发',
    keys: ['→', 'F'],
  },
  attack: {
    badge: '第 3 步 · 挥出招式',
    title: '先挥一刀或放个技能！',
    tip: 'J / Z 是普攻，X / C 是强力技能（手机点右下按钮）',
    keys: ['J / Z', 'X'],
  },
  dash: {
    badge: '第 4 步 · 酷炫闪避',
    title: '按一下冲刺闪避！',
    tip: '闪避可以立刻取消攻击后摇，躲开怪招还会触发暴击反击',
    keys: ['Shift / L'],
  },
  kill: {
    badge: '第 5 步 · 首次讨伐',
    title: '击败 1 只小怪爆金币！',
    tip: '靠近怪物连按攻击，怪物血条变红时按 F 可直接斩杀',
    keys: ['J / Z', 'F'],
  },
  word: {
    badge: '第 6 步 · 星落觉醒',
    title: '选对词意，引爆全屏闪电！',
    tip: '上方已弹出六级词题，按 1 / 2 / 3 或直接点击正确意思，立刻送毕业礼',
    keys: ['1', '2', '3'],
  },
};

export const TutorialCoach: React.FC<TutorialCoachProps> = ({
  tutorial,
  isTown,
  onQuickStartStage,
  onAdvanceStep,
  onSkip,
  onOpenGuide,
}) => {
  if (!tutorial.active || tutorial.step === 'done') return null;

  const info = STEP_COPY[tutorial.step];
  const progressPct = Math.round((tutorial.index / Math.max(1, tutorial.total)) * 100);

  return (
    <div className="pointer-events-auto mt-1.5 flex w-[236px] flex-col gap-2 rounded-xl border border-amber-300/65 bg-slate-950/92 p-2.5 text-slate-100 shadow-[0_10px_28px_rgba(0,0,0,0.55),0_0_18px_rgba(251,191,36,0.18)] sm:w-[272px]">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-[10px] font-bold tracking-wide text-amber-300">
          <Sparkles className="h-3 w-3 shrink-0" />
          {info.badge}
        </span>
        <span className="text-[10px] font-bold tabular-nums text-slate-400">
          {tutorial.index}/{tutorial.total}
        </span>
      </div>

      {/* Slim progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-[width] duration-300"
          style={{ width: `${Math.max(14, progressPct)}%` }}
        />
      </div>

      {/* Main prompt */}
      <div className="flex flex-col gap-1">
        <div className="text-sm font-extrabold leading-snug text-white">
          {info.title}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-300">
          {info.tip}
        </p>
      </div>

      {/* Step 1 dual checklist */}
      {tutorial.step === 'move_jump' && (
        <div className="flex items-center gap-2 text-[11px] font-bold">
          <span
            className={`flex items-center gap-1 rounded-md border px-2 py-0.5 ${
              tutorial.moved
                ? 'border-emerald-300/70 bg-emerald-500/20 text-emerald-200'
                : 'border-white/15 bg-slate-900/90 text-slate-300'
            }`}
          >
            <CheckCircle2 className={`h-3 w-3 ${tutorial.moved ? 'text-emerald-300' : 'text-slate-500'}`} />
            走动
          </span>
          <span
            className={`flex items-center gap-1 rounded-md border px-2 py-0.5 ${
              tutorial.jumped
                ? 'border-emerald-300/70 bg-emerald-500/20 text-emerald-200'
                : 'border-white/15 bg-slate-900/90 text-slate-300'
            }`}
          >
            <CheckCircle2 className={`h-3 w-3 ${tutorial.jumped ? 'text-emerald-300' : 'text-slate-500'}`} />
            跳跃
          </span>
        </div>
      )}

      {/* Keycaps row */}
      {info.keys && info.keys.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {info.keys.map((k) => (
            <kbd
              key={k}
              className="rounded-md border border-amber-300/50 bg-amber-400/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200"
            >
              {k}
            </kbd>
          ))}
        </div>
      )}

      {/* Primary shortcut when in town */}
      {isTown && (tutorial.step === 'enter_stage' || tutorial.step === 'move_jump') && (
        <button
          type="button"
          onClick={onQuickStartStage}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 px-3 text-xs font-extrabold text-slate-950 shadow transition hover:from-amber-300 hover:to-amber-400 active:scale-[0.98]"
        >
          一键出发第 1 关
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Subtle secondary controls */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-1.5 text-[11px]">
        <button
          type="button"
          onClick={onOpenGuide}
          className="flex items-center gap-1 font-medium text-sky-300 transition hover:text-sky-200"
        >
          <HelpCircle className="h-3 w-3" />
          按键速查
        </button>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onAdvanceStep}
            className="font-medium text-amber-200/90 transition hover:text-amber-100"
          >
            下一步
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="text-slate-400 transition hover:text-slate-200"
          >
            跳过
          </button>
        </div>
      </div>
    </div>
  );
};

interface TutorialGuideModalProps {
  isTown: boolean;
  onClose: () => void;
  onRestartTutorial: () => void;
  onQuickStartStage: () => void;
}

const KEY_ITEMS: Array<{ keys: string; label: string; desc: string; tone: string }> = [
  { keys: 'A / D · ← →', label: '左右移动', desc: '靠近梯子按 W/S 上下攀爬', tone: 'text-slate-100' },
  { keys: '空格 / K', label: '跳跃 / 二段跳', desc: 'S+空格 可从单向平台跳下', tone: 'text-sky-200' },
  { keys: 'J / Z', label: '普通攻击', desc: '↑+J 挑飞敌人 · 空中 ↓+J 下砸', tone: 'text-amber-200' },
  { keys: 'X / C / V', label: '职业技能', desc: '二转、三转解锁更强范围大招', tone: 'text-orange-200' },
  { keys: 'Shift / L', label: '冲刺闪避', desc: '取消后摇，极限躲招必触发反击暴击', tone: 'text-emerald-200' },
  { keys: 'F / Enter', label: '互动 / 斩杀', desc: '对话 NPC、进光门；残血小怪直接斩杀', tone: 'text-rose-200' },
  { keys: '1 / 2 / 3', label: '星落觉醒选词', desc: '答对瞬间清屏暴击，连对额外送卷轴', tone: 'text-cyan-200' },
  { keys: 'Q / E / G', label: '红药 · 蓝药 · 灵伴', desc: 'G 可主动释放当前出战灵伴技能', tone: 'text-purple-200' },
  { keys: 'R / Esc', label: '朗读单词 / 暂停', desc: '右上角可随时切换 3D / 2D 画面', tone: 'text-slate-200' },
];

export const TutorialGuideModal: React.FC<TutorialGuideModalProps> = ({
  isTown,
  onClose,
  onRestartTutorial,
  onQuickStartStage,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4">
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-300/40 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/80 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/20 text-amber-300">
              <Compass className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-amber-100 sm:text-lg">
                30 秒上手 · 操作与玩法速查
              </h2>
              <p className="text-[11px] text-slate-400">
                8 成爽快动作冒险 + 2 成顺手记忆六级核心词
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭教学"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 transition hover:border-amber-300/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex flex-col gap-4 overflow-y-auto p-4 sm:p-5">
          {/* 3-Step Core Loop */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5 rounded-xl border border-amber-300/25 bg-slate-950/75 p-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                <Swords className="h-4 w-4" />
                ① 爽快割草连招
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                跳、砍、闪避打小怪攒能量，打碎炸药桶和宝箱爆金币与卷轴。
              </p>
            </div>
            <div className="flex flex-col gap-1.5 rounded-xl border border-sky-300/25 bg-slate-950/75 p-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-300">
                <BookOpen className="h-4 w-4" />
                ② 选词觉醒破盾
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                满能或遇到词魂时按 <b className="text-white">1/2/3</b> 秒选词意触发全屏暴击；Boss 开盾时挥斩正确符文球破盾！
              </p>
            </div>
            <div className="flex flex-col gap-1.5 rounded-xl border border-emerald-300/25 bg-slate-950/75 p-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                <Sparkles className="h-4 w-4" />
                ③ 强化装备转职
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                回星语村找铁匠买装备、用卷轴升星、找导师转职解锁大招，挑战 132 关与无尽塔。
              </p>
            </div>
          </div>

          {/* Controls Grid */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-bold tracking-wide text-slate-300">
              电脑键盘操作（手机/平板直接使用屏幕左右两侧触控按钮）
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {KEY_ITEMS.map((item) => (
                <div
                  key={item.keys}
                  className="flex flex-col gap-1 rounded-xl border border-white/10 bg-slate-950/65 p-2.5"
                >
                  <kbd className="w-fit rounded border border-amber-200/35 bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                    {item.keys}
                  </kbd>
                  <div className={`text-xs font-bold ${item.tone}`}>{item.label}</div>
                  <div className="text-[10.5px] leading-snug text-slate-400">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer CTAs */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 bg-slate-950/80 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onRestartTutorial();
              onClose();
            }}
            className="flex h-10 items-center gap-1.5 rounded-lg border border-sky-300/45 bg-sky-950/65 px-3.5 text-xs font-bold text-sky-200 transition hover:border-sky-300 hover:bg-sky-900/70"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重新开启分步引导
          </button>
          {isTown && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickStartStage();
              }}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-emerald-300/50 bg-emerald-950/70 px-3.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-900/70"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              直接进第 1 关
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 items-center gap-1.5 rounded-lg bg-amber-400 px-5 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            继续游玩
          </button>
        </div>
      </div>
    </div>
  );
};
