import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Volume2, Search, BookOpen, AlertCircle, CheckCircle2, RotateCcw, Trophy } from 'lucide-react';
import { CONTINENTS, loadContinentUnits } from '../../data';
import { UI_ICON_URLS } from '../../game/assets';
import type { GameSave } from '../../game/types';
import type { ContinentId, VocabItem } from '../../types';

interface CodexModalProps {
  save: GameSave;
  initialTab?: CodexTab;
  onClose: () => void;
  onSpeakWord: (word: string) => void;
}

type CodexTab = 'codex' | 'mistakes' | 'sprint';
type SprintMode = 'meaning' | 'cloze';
type SprintPhase = 'ready' | 'running' | 'done';

interface SprintQuestion {
  target: VocabItem;
  prompt: string;
  subHint: string;
  options: { label: string; isCorrect: boolean }[];
}

interface SprintWrongEntry {
  word: string;
  phonetic?: string;
  meaning: string;
  exampleEn?: string;
}

const SPRINT_BEST_KEY = 'cet6_sprint_best_v1';
const SPRINT_DURATION = 60;

function loadSprintBest(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(SPRINT_BEST_KEY);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function saveSprintBest(score: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPRINT_BEST_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage errors
  }
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildClozePrompt(word: string, exampleEn: string): string {
  const stem = word.trim();
  if (!stem) return exampleEn;
  const re = new RegExp(`\\b${escapeRegExp(stem)}\\w*\\b`, 'ig');
  const masked = exampleEn.replace(re, '______');
  if (masked !== exampleEn) return masked;
  // Fallback: mask base prefix if inflected
  if (stem.length >= 5) {
    const prefixRe = new RegExp(`\\b${escapeRegExp(stem.slice(0, stem.length - 2))}\\w*\\b`, 'ig');
    const pMasked = exampleEn.replace(prefixRe, '______');
    if (pMasked !== exampleEn) return pMasked;
  }
  return `______ — ${exampleEn}`;
}

function pickSprintQuestion(pool: VocabItem[], mode: SprintMode): SprintQuestion | null {
  if (pool.length < 4) return null;
  const candidates =
    mode === 'cloze'
      ? pool.filter((w) => w.exampleEn && w.exampleEn.trim().length > 10)
      : pool;
  const sourcePool = candidates.length >= 4 ? candidates : pool;
  const target = sourcePool[Math.floor(Math.random() * sourcePool.length)];
  const distractors: VocabItem[] = [];
  const used = new Set<string>([target.id]);
  let guard = 0;
  while (distractors.length < 3 && guard < 80) {
    guard++;
    const cand = pool[Math.floor(Math.random() * pool.length)];
    if (!used.has(cand.id) && cand.meaning !== target.meaning && cand.word !== target.word) {
      used.add(cand.id);
      distractors.push(cand);
    }
  }
  if (distractors.length < 3) return null;

  const isCloze = mode === 'cloze' && Boolean(target.exampleEn && target.exampleEn.trim().length > 10);
  const options = [target, ...distractors]
    .sort(() => Math.random() - 0.5)
    .map((item) => ({
      label: isCloze ? item.word : item.meaning,
      isCorrect: item.id === target.id,
    }));

  return {
    target,
    prompt: isCloze ? buildClozePrompt(target.word, target.exampleEn!) : target.word,
    subHint: isCloze
      ? `${target.pos ? `[${target.pos}] ` : ''}${target.meaning}`
      : target.phonetic || '',
    options,
  };
}

function getSprintRankBadge(score: number): { label: string; pct: string; tone: string } {
  if (score >= 420) return { label: '星渊神话', pct: '超越 97% 玩家', tone: 'text-fuchsia-300' };
  if (score >= 300) return { label: '钻石王牌', pct: '超越 88% 玩家', tone: 'text-sky-300' };
  if (score >= 200) return { label: '黄金星使', pct: '超越 74% 玩家', tone: 'text-amber-300' };
  if (score >= 120) return { label: '白银猎手', pct: '超越 56% 玩家', tone: 'text-slate-200' };
  return { label: '青铜旅者', pct: '热身起步中', tone: 'text-orange-200' };
}

export const CodexModal: React.FC<CodexModalProps> = ({
  save,
  initialTab = 'codex',
  onClose,
  onSpeakWord,
}) => {
  const [tab, setTab] = useState<CodexTab>(initialTab);
  const [continentId, setContinentId] = useState<ContinentId>('c1');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [wordsByContinent, setWordsByContinent] = useState<Partial<Record<ContinentId, VocabItem[]>>>({});

  // 60s arcade sprint state
  const [sprintMode, setSprintMode] = useState<SprintMode>('meaning');
  const [sprintPhase, setSprintPhase] = useState<SprintPhase>('ready');
  const [sprintTimeLeft, setSprintTimeLeft] = useState(SPRINT_DURATION);
  const [sprintScore, setSprintScore] = useState(0);
  const [sprintCombo, setSprintCombo] = useState(0);
  const [sprintBestCombo, setSprintBestCombo] = useState(0);
  const [sprintCorrect, setSprintCorrect] = useState(0);
  const [sprintTotal, setSprintTotal] = useState(0);
  const [sprintBest, setSprintBest] = useState<number>(() => loadSprintBest());
  const [sprintQuestion, setSprintQuestion] = useState<SprintQuestion | null>(null);
  const [sprintFlash, setSprintFlash] = useState<'ok' | 'err' | null>(null);
  const [sprintWrongs, setSprintWrongs] = useState<SprintWrongEntry[]>([]);
  const [sprintLoading, setSprintLoading] = useState(false);
  const sprintPoolRef = useRef<VocabItem[]>([]);
  const sprintPoolKeyRef = useRef<string>('');
  const sprintFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (tab !== 'codex') return;
    if (wordsByContinent[continentId]) return;
    let alive = true;
    setLoading(true);
    loadContinentUnits(continentId)
      .then((units) => {
        if (!alive) return;
        const flat: VocabItem[] = [];
        for (const u of units) {
          for (const w of u.words) flat.push(w);
        }
        setWordsByContinent((prev) => ({ ...prev, [continentId]: flat }));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [tab, continentId, wordsByContinent]);

  // Countdown timer when sprint is running
  useEffect(() => {
    if (tab !== 'sprint' || sprintPhase !== 'running') return;
    const timer = window.setInterval(() => {
      setSprintTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tab, sprintPhase]);

  // Transition sprint phase outside the state updater (StrictMode-safe)
  useEffect(() => {
    if (sprintPhase === 'running' && sprintTimeLeft <= 0) {
      setSprintPhase('done');
    }
  }, [sprintPhase, sprintTimeLeft]);

  // Save best score when sprint completes
  useEffect(() => {
    if (sprintPhase !== 'done') return;
    setSprintBest((prev) => {
      if (sprintScore > prev) {
        saveSprintBest(sprintScore);
        return sprintScore;
      }
      return prev;
    });
  }, [sprintPhase, sprintScore]);

  useEffect(() => {
    return () => {
      if (sprintFlashTimerRef.current !== null) {
        window.clearTimeout(sprintFlashTimerRef.current);
      }
    };
  }, []);

  const ensureSprintPool = useCallback(async (): Promise<VocabItem[]> => {
    if (sprintPoolKeyRef.current === continentId && sprintPoolRef.current.length >= 20) {
      return sprintPoolRef.current;
    }
    // Load the selected continent plus one extra continent for rich variety & cloze sentences
    const ids: ContinentId[] = Array.from(new Set<ContinentId>([continentId, 'c1', 'c2']));
    const loaded: VocabItem[] = [];
    for (const cid of ids) {
      const cached = wordsByContinent[cid];
      if (cached && cached.length > 0) {
        loaded.push(...cached);
      } else {
        const units = await loadContinentUnits(cid);
        const flat: VocabItem[] = [];
        for (const u of units) {
          for (const w of u.words) flat.push(w);
        }
        setWordsByContinent((prev) => ({ ...prev, [cid]: flat }));
        loaded.push(...flat);
      }
    }
    sprintPoolRef.current = loaded;
    sprintPoolKeyRef.current = continentId;
    return loaded;
  }, [continentId, wordsByContinent]);

  const startSprint = useCallback(async () => {
    setSprintLoading(true);
    const pool = await ensureSprintPool();
    setSprintLoading(false);
    const q = pickSprintQuestion(pool, sprintMode);
    if (!q) return;
    setSprintScore(0);
    setSprintCombo(0);
    setSprintBestCombo(0);
    setSprintCorrect(0);
    setSprintTotal(0);
    setSprintWrongs([]);
    setSprintTimeLeft(SPRINT_DURATION);
    setSprintFlash(null);
    setSprintQuestion(q);
    setSprintPhase('running');
  }, [ensureSprintPool, sprintMode]);

  const answerSprint = useCallback(
    (idx: number) => {
      if (sprintPhase !== 'running' || !sprintQuestion) return;
      const opt = sprintQuestion.options[idx];
      if (!opt) return;
      const correct = opt.isCorrect;
      setSprintTotal((t) => t + 1);
      if (correct) {
        const nextCombo = sprintCombo + 1;
        const mul = nextCombo >= 8 ? 3 : nextCombo >= 3 ? 2 : 1;
        setSprintCombo(nextCombo);
        setSprintBestCombo((b) => Math.max(b, nextCombo));
        setSprintCorrect((c) => c + 1);
        setSprintScore((s) => s + 10 * mul);
        setSprintFlash('ok');
      } else {
        setSprintCombo(0);
        setSprintFlash('err');
        const tw = sprintQuestion.target;
        setSprintWrongs((prev) => {
          if (prev.some((w) => w.word === tw.word)) return prev;
          return [
            ...prev,
            { word: tw.word, phonetic: tw.phonetic, meaning: tw.meaning, exampleEn: tw.exampleEn },
          ];
        });
      }
      if (sprintFlashTimerRef.current !== null) {
        window.clearTimeout(sprintFlashTimerRef.current);
      }
      sprintFlashTimerRef.current = window.setTimeout(() => {
        setSprintFlash(null);
      }, 220);

      const nextQ = pickSprintQuestion(sprintPoolRef.current, sprintMode);
      setSprintQuestion(nextQ);
    },
    [sprintCombo, sprintMode, sprintPhase, sprintQuestion]
  );

  // Hotkeys 1-4 while sprint is active
  useEffect(() => {
    if (tab !== 'sprint' || sprintPhase !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        e.preventDefault();
        answerSprint(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answerSprint, sprintPhase, tab]);

  const activeWords = useMemo(() => {
    const list = wordsByContinent[continentId] ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (w) =>
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q)
    );
  }, [wordsByContinent, continentId, search]);

  const mistakes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(save.mistakes)
      .filter((m) =>
        !q
          ? true
          : m.word.toLowerCase().includes(q) || m.meaning.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(a.mastered) - Number(b.mastered) || b.errorCount - a.errorCount || b.lastWrongAt - a.lastWrongAt);
  }, [save.mistakes, search]);

  const pendingMistakeCount = useMemo(
    () => Object.values(save.mistakes).filter((m) => !m.mastered).length,
    [save.mistakes]
  );

  const masteredTotal = useMemo(
    () => Object.values(save.wordMastery).filter((m) => m.correct > 0).length,
    [save.wordMastery]
  );

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-slate-900/95 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <img src={UI_ICON_URLS.skill} alt="" className="h-9 w-9 shrink-0 object-contain" />
            <div>
              <h2 className="text-lg font-bold text-amber-100">星象图鉴 · 星渊狂飙</h2>
              <p className="text-xs text-slate-400 tabular-nums">
                已解锁 {masteredTotal}/2562 词 · 待刷错词 {pendingMistakeCount} · 狂飙段位「{getSprintRankBadge(sprintBest).label}」({sprintBest}分)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭词典"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-800/80 text-slate-200 hover:border-amber-300/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/50 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('codex')}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === 'codex'
                  ? 'border-amber-300/75 bg-amber-400/20 text-amber-100'
                  : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              六级词库图鉴
            </button>
            <button
              type="button"
              onClick={() => setTab('mistakes')}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === 'mistakes'
                  ? 'border-rose-300/75 bg-rose-500/20 text-rose-100'
                  : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              错题温习 ({Object.keys(save.mistakes).length})
            </button>
            <button
              type="button"
              onClick={() => setTab('sprint')}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === 'sprint'
                  ? 'border-sky-300/80 bg-sky-500/20 text-sky-100'
                  : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
              }`}
            >
              <img src={UI_ICON_URLS.sprint} alt="" className="h-4 w-4 object-contain" />
              星渊狂飙 60s
            </button>
          </div>
          {tab !== 'sprint' && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索英文或中文释义..."
                className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/90 pl-8 pr-3 text-xs text-slate-100 outline-none focus:border-amber-300/65"
              />
            </div>
          )}
        </div>

        {/* Continent Selector (codex tab) */}
        {tab === 'codex' && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2 sm:px-5">
            {CONTINENTS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setContinentId(c.id)}
                className={`h-8 rounded-lg border px-2.5 text-xs whitespace-nowrap shrink-0 transition ${
                  continentId === c.id
                    ? 'border-sky-300/70 bg-sky-400/20 font-semibold text-sky-100'
                    : 'border-white/10 bg-slate-950/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                {c.shortName} ({c.wordCount})
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'sprint' ? (
            <div className="mx-auto flex max-w-2xl flex-col gap-4">
              {sprintPhase === 'ready' && (
                <div className="flex flex-col items-center gap-4 rounded-2xl border border-amber-200/20 bg-slate-950/70 p-6 text-center">
                  <img src={UI_ICON_URLS.sprint} alt="考前冲刺" className="h-20 w-20 object-contain drop-shadow" />
                  <div>
                    <h3 className="text-xl font-bold text-amber-100">星渊狂飙 · 60 秒连斩</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      键盘 1–4 极速斩词！3 连斩起 ×2、8 连斩起 ×3 得分，冲击「星渊神话」段位。
                    </p>
                  </div>

                  {/* Mode Switch */}
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/90 p-1">
                    <button
                      type="button"
                      onClick={() => setSprintMode('meaning')}
                      className={`h-9 rounded-lg px-4 text-xs font-semibold transition ${
                        sprintMode === 'meaning'
                          ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/60'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      极速释义斩
                    </button>
                    <button
                      type="button"
                      onClick={() => setSprintMode('cloze')}
                      className={`h-9 rounded-lg px-4 text-xs font-semibold transition ${
                        sprintMode === 'cloze'
                          ? 'bg-sky-400/25 text-sky-100 ring-1 ring-sky-300/60'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      语境盲盒空
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={sprintLoading}
                    onClick={() => void startSprint()}
                    className="h-11 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-8 text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-60"
                  >
                    {sprintLoading ? '正在召集词魂...' : '开启 60s 狂飙'}
                  </button>
                  <p className="text-xs text-slate-400 tabular-nums">
                    当前最高：{sprintBest} 分 · <span className={getSprintRankBadge(sprintBest).tone}>{getSprintRankBadge(sprintBest).label}</span>（{getSprintRankBadge(sprintBest).pct}）
                  </p>
                </div>
              )}

              {sprintPhase === 'running' && sprintQuestion && (
                <div
                  className={`flex flex-col gap-4 rounded-2xl border bg-slate-950/80 p-5 transition-colors ${
                    sprintFlash === 'ok'
                      ? 'border-emerald-400/80'
                      : sprintFlash === 'err'
                      ? 'border-rose-400/80'
                      : 'border-amber-200/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-xs tabular-nums">
                    <span className={`font-bold ${sprintTimeLeft <= 10 ? 'text-rose-300' : 'text-amber-200'}`}>
                      剩余 {sprintTimeLeft}s
                    </span>
                    <span className="font-semibold text-sky-200">
                      得分 {sprintScore} · 连对 {sprintCombo}
                      {sprintCombo >= 8 ? ' (×3)' : sprintCombo >= 3 ? ' (×2)' : ''}
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-[width] duration-300 ${
                        sprintTimeLeft <= 10 ? 'bg-rose-400' : 'bg-amber-300'
                      }`}
                      style={{ width: `${(sprintTimeLeft / SPRINT_DURATION) * 100}%` }}
                    />
                  </div>

                  <div className="flex flex-col items-center gap-2 py-3 text-center">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-bold text-white ${
                          sprintMode === 'cloze' ? 'text-base leading-relaxed sm:text-lg' : 'text-2xl sm:text-3xl'
                        }`}
                      >
                        {sprintQuestion.prompt}
                      </span>
                      {sprintMode === 'meaning' && (
                        <button
                          type="button"
                          onClick={() => onSpeakWord(sprintQuestion.target.word)}
                          title="朗读"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:border-amber-300/60 hover:text-amber-200"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    {sprintQuestion.subHint && (
                      <p className="text-xs text-slate-300">{sprintQuestion.subHint}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {sprintQuestion.options.map((opt, idx) => (
                      <button
                        key={`${sprintQuestion.target.id}-${idx}`}
                        type="button"
                        onClick={() => answerSprint(idx)}
                        className="flex min-h-[48px] items-center gap-2.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-left text-xs font-medium text-slate-100 transition hover:border-amber-300/70 hover:bg-slate-800 sm:text-sm"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-[11px] font-bold text-amber-300">
                          {idx + 1}
                        </span>
                        <span className="flex-1">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sprintPhase === 'done' && (
                <div className="flex flex-col gap-4 rounded-2xl border border-amber-200/25 bg-slate-950/80 p-6">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/40">
                      <Trophy className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-bold text-amber-100">狂飙战绩：{sprintScore} 分</h3>
                    <div className={`text-sm font-black tracking-wide ${getSprintRankBadge(sprintScore).tone}`}>
                      段位：{getSprintRankBadge(sprintScore).label} · {getSprintRankBadge(sprintScore).pct}
                    </div>
                    <p className="text-xs text-slate-300 tabular-nums">
                      命中 {sprintCorrect}/{sprintTotal}（{sprintTotal > 0 ? Math.round((sprintCorrect / sprintTotal) * 100) : 0}%）· 最高连斩 {sprintBestCombo} · 历史最佳 {sprintBest} 分
                    </p>
                    <button
                      type="button"
                      onClick={() => void startSprint()}
                      className="mt-2 flex h-10 items-center gap-1.5 rounded-xl bg-amber-400 px-5 text-xs font-bold text-slate-950 transition hover:brightness-110"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      再来一局
                    </button>
                  </div>

                  {sprintWrongs.length > 0 && (
                    <div className="border-t border-white/10 pt-3">
                      <h4 className="mb-2 text-xs font-semibold text-rose-200">
                        本局失误词汇复盘（{sprintWrongs.length} 词）
                      </h4>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {sprintWrongs.map((w) => (
                          <div
                            key={w.word}
                            className="flex items-start justify-between gap-2 rounded-xl border border-rose-300/20 bg-slate-900/75 p-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-1.5">
                                <span className="text-sm font-bold text-white">{w.word}</span>
                                {w.phonetic && (
                                  <span className="text-[11px] text-slate-400">{w.phonetic}</span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-200">{w.meaning}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSpeakWord(w.word)}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-950 text-slate-300 hover:border-amber-300/60"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : tab === 'codex' ? (
            loading ? (
              <div className="py-12 text-center text-sm text-slate-400">
                正在载入本大陆六级词典...
              </div>
            ) : activeWords.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                未找到匹配词汇
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeWords.map((w) => {
                  const rec = save.wordMastery[w.id];
                  return (
                    <div
                      key={w.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/65 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-sm font-bold text-white">{w.word}</span>
                          {w.phonetic && (
                            <span className="text-[11px] text-slate-400">{w.phonetic}</span>
                          )}
                          {rec && rec.correct > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] text-emerald-300 tabular-nums">
                              <CheckCircle2 className="h-3 w-3" />
                              ×{rec.correct}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-slate-200">
                          {w.pos && (
                            <span className="mr-1 font-mono text-[10px] text-amber-300">
                              {w.pos}
                            </span>
                          )}
                          {w.meaning}
                        </div>
                        {w.exampleEn && (
                          <p className="mt-1 text-[11px] text-slate-400">
                            {w.exampleEn}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSpeakWord(w.word)}
                        title="朗读"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 transition hover:border-amber-300/60 hover:text-amber-200"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          ) : mistakes.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              错题本目前为空。在冒险中不小心点错的六级词魂会自动收录到这里。
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {mistakes.map((m) => (
                <div
                  key={m.vocabId}
                  className="flex items-start justify-between gap-2 rounded-xl border border-rose-300/20 bg-slate-950/65 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-bold text-white">{m.word}</span>
                      {m.phonetic && (
                        <span className="text-[11px] text-slate-400">{m.phonetic}</span>
                      )}
                      <span className="text-[10px] tabular-nums text-rose-300">
                        错 {m.errorCount} 次
                      </span>
                      {m.mastered && (
                        <span className="text-[10px] text-emerald-300">已复习掌握</span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-200">{m.meaning}</div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      来源：{m.unitLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakWord(m.word)}
                    title="朗读"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 transition hover:border-amber-300/60 hover:text-amber-200"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
