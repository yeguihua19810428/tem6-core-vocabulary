import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Volume2,
  Search,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Trophy,
  BookmarkPlus,
  BookmarkCheck,
  Trash2,
} from 'lucide-react';
import { CONTINENTS, loadContinentUnits } from '../../data';
import type { GameSave } from '../../game/types';
import type { ContinentId, VocabItem } from '../../types';

interface CodexModalProps {
  save: GameSave;
  initialTab?: CodexTab;
  onClose: () => void;
  onSpeakWord: (word: string) => void;
  onBookmarkWord?: (word: VocabItem, unitLabel?: string) => void;
  onToggleMistakeMastered?: (vocabId: string) => void;
  onRemoveMistake?: (vocabId: string) => void;
  onClearMasteredMistakes?: () => void;
}

type CodexTab = 'codex' | 'mistakes' | 'sprint';
type SprintMode = 'meaning' | 'cloze' | 'mistakes';
type SprintPhase = 'ready' | 'running' | 'done';

interface SprintQuestion {
  target: VocabItem;
  prompt: string;
  subHint: string;
  options: { label: string; isCorrect: boolean }[];
}

interface SprintWrongEntry {
  vocabItem: VocabItem;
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
  if (score >= 420) return { label: 'SSS 裂隙统帅', pct: '超越 97% 指挥官', tone: 'text-amber-300' };
  if (score >= 300) return { label: 'S 首席顾问', pct: '超越 88% 指挥官', tone: 'text-cyan-300' };
  if (score >= 200) return { label: 'A 战术军官', pct: '超越 74% 指挥官', tone: 'text-emerald-300' };
  if (score >= 120) return { label: 'B 高级破译员', pct: '超越 56% 指挥官', tone: 'text-slate-200' };
  return { label: 'C 见习观测员', pct: '破译校准中', tone: 'text-slate-400' };
}

export const CodexModal: React.FC<CodexModalProps> = ({
  save,
  initialTab = 'codex',
  onClose,
  onSpeakWord,
  onBookmarkWord,
  onToggleMistakeMastered,
  onRemoveMistake,
  onClearMasteredMistakes,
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

  const pendingMistakeVocab = useMemo<VocabItem[]>(() => {
    return Object.values(save.mistakes)
      .filter((m) => !m.mastered)
      .map((m) => ({
        id: m.vocabId,
        word: m.word,
        ukIpa: m.ukIpa,
        usIpa: m.usIpa,
        phonetic: m.phonetic,
        meaning: m.meaning,
        pos: '',
        variant: m.variant,
        hint: m.hint,
        exampleEn: m.exampleEn,
        exampleZh: m.exampleZh,
        continentId: m.continentId,
      }));
  }, [save.mistakes]);

  const startSprint = useCallback(async () => {
    setSprintLoading(true);
    const basePool = await ensureSprintPool();
    setSprintLoading(false);
    const effectivePool =
      sprintMode === 'mistakes' && pendingMistakeVocab.length >= 4
        ? pendingMistakeVocab
        : basePool;
    sprintPoolRef.current = effectivePool;
    const q = pickSprintQuestion(effectivePool, sprintMode === 'mistakes' ? 'meaning' : sprintMode);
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
  }, [ensureSprintPool, pendingMistakeVocab, sprintMode]);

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
            {
              vocabItem: tw,
              word: tw.word,
              phonetic: tw.phonetic,
              meaning: tw.meaning,
              exampleEn: tw.exampleEn,
            },
          ];
        });
      }
      if (sprintFlashTimerRef.current !== null) {
        window.clearTimeout(sprintFlashTimerRef.current);
      }
      sprintFlashTimerRef.current = window.setTimeout(() => {
        setSprintFlash(null);
      }, 220);

      const nextQ = pickSprintQuestion(
        sprintPoolRef.current,
        sprintMode === 'mistakes' ? 'meaning' : sprintMode,
      );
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

  const exposedTotal = useMemo(
    () => Object.values(save.wordMastery).filter((m) => (m.seen ?? 0) > 0 || m.correct > 0).length,
    [save.wordMastery]
  );

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#04070d]/84 p-3 backdrop-blur-sm sm:p-5">
      <div className="clip-tactical flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden border border-slate-400/20 bg-[#0b111e] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#080d17] px-5 py-4 sm:px-6">
          <div>
            <div className="font-mono text-[10px] tracking-[0.22em] text-cyan-300/90 uppercase">
              CET-6 ARCHIVE · TERMINAL
            </div>
            <h2 className="mt-0.5 text-lg font-bold tracking-[0.1em] text-slate-50">
              六级战术词库 · 极速破译训练
            </h2>
            <p className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
              已沉浸 {exposedTotal}/2562 词（精熟 {masteredTotal}）· 待复核生词 {pendingMistakeCount} · 极速评级「{getSprintRankBadge(sprintBest).label}」({sprintBest} 分)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭词典"
            className="flex h-9 w-9 items-center justify-center border border-white/12 bg-[#101829] text-slate-300 transition hover:border-cyan-400/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#070b14] px-5 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center border border-white/10 bg-[#060911]">
            <button
              type="button"
              onClick={() => setTab('codex')}
              className={`flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === 'codex'
                  ? 'border-b-2 border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>六级词库档案</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('mistakes')}
              className={`flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === 'mistakes'
                  ? 'border-b-2 border-rose-400 bg-rose-500/15 text-rose-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              <span>误译复盘本 ({Object.keys(save.mistakes).length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('sprint')}
              className={`flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === 'sprint'
                  ? 'border-b-2 border-cyan-400 bg-cyan-400/15 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>60s 极速破译</span>
            </button>
          </div>
          {tab !== 'sprint' && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="检索英文词条或中文释义..."
                className="h-9 w-full border border-white/12 bg-[#060911] pl-8 pr-3 text-xs text-slate-100 outline-none focus:border-cyan-400/65"
              />
            </div>
          )}
        </div>

        {/* Sector Selector (codex tab) */}
        {tab === 'codex' && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 bg-[#080d17] px-5 py-2 sm:px-6">
            {CONTINENTS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setContinentId(c.id)}
                className={`h-8 border px-3 font-mono text-xs whitespace-nowrap shrink-0 transition ${
                  continentId === c.id
                    ? 'border-cyan-400/70 bg-cyan-400/15 font-semibold text-cyan-100'
                    : 'border-white/10 bg-[#0c1322] text-slate-400 hover:border-white/25 hover:text-slate-200'
                }`}
              >
                SEC-0{c.index} {c.shortName} ({c.wordCount})
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'sprint' ? (
            <div className="mx-auto flex max-w-2xl flex-col gap-4">
              {sprintPhase === 'ready' && (
                <div className="clip-tactical-sm flex flex-col items-center gap-4 border border-white/12 bg-[#0d1526] p-6 text-center">
                  <div>
                    <div className="font-mono text-[10px] tracking-[0.22em] text-cyan-300 uppercase">
                      60S DRILL PROTOCOL
                    </div>
                    <h3 className="mt-1 text-xl font-bold tracking-wider text-slate-50">
                      60 秒极速破译考核
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      键盘 1–4 快速判定词条释义与语境填空；3 连对起 ×2、8 连对起 ×3 积分。
                    </p>
                  </div>

                  {/* Mode Switch */}
                  <div className="flex flex-wrap items-center justify-center border border-white/12 bg-[#060911] p-1">
                    <button
                      type="button"
                      onClick={() => setSprintMode('meaning')}
                      className={`h-9 px-4 text-xs font-semibold transition ${
                        sprintMode === 'meaning'
                          ? 'bg-amber-400 text-[#060911]'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      释义速判
                    </button>
                    <button
                      type="button"
                      onClick={() => setSprintMode('cloze')}
                      className={`h-9 px-4 text-xs font-semibold transition ${
                        sprintMode === 'cloze'
                          ? 'bg-cyan-400 text-[#060911]'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      语境盲盒填空
                    </button>
                    <button
                      type="button"
                      disabled={pendingMistakeVocab.length < 4}
                      onClick={() => setSprintMode('mistakes')}
                      title={
                        pendingMistakeVocab.length < 4
                          ? '需先积攒或标记至少 4 个待复核生词'
                          : '专攻个人错题/生词档案'
                      }
                      className={`h-9 px-4 text-xs font-semibold transition ${
                        pendingMistakeVocab.length < 4
                          ? 'cursor-not-allowed text-slate-600'
                          : sprintMode === 'mistakes'
                            ? 'bg-rose-400 text-[#060911]'
                            : 'text-rose-300/90 hover:text-rose-200'
                      }`}
                    >
                      生词专项 ({pendingMistakeVocab.length})
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={sprintLoading}
                    onClick={() => void startSprint()}
                    className="clip-tactical-sm h-11 bg-amber-400 px-8 text-sm font-bold tracking-[0.14em] text-[#060911] transition hover:bg-amber-300 disabled:opacity-60"
                  >
                    {sprintLoading ? '正在载入六级词库...' : '开始 60s 考核'}
                  </button>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    历史最高：{sprintBest} 分 · <span className={getSprintRankBadge(sprintBest).tone}>{getSprintRankBadge(sprintBest).label}</span>（{getSprintRankBadge(sprintBest).pct}）
                  </p>
                </div>
              )}

              {sprintPhase === 'running' && sprintQuestion && (
                <div
                  className={`clip-tactical-sm flex flex-col gap-4 border bg-[#0d1526] p-5 transition-colors ${
                    sprintFlash === 'ok'
                      ? 'border-emerald-400/80'
                      : sprintFlash === 'err'
                        ? 'border-rose-500/80'
                        : 'border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 font-mono text-xs tabular-nums">
                    <span className={`font-bold ${sprintTimeLeft <= 10 ? 'text-rose-400' : 'text-amber-300'}`}>
                      TIME {sprintTimeLeft}s
                    </span>
                    <span className="font-semibold text-cyan-300">
                      SCORE {sprintScore} · 连对 {sprintCombo}
                      {sprintCombo >= 8 ? ' (×3)' : sprintCombo >= 3 ? ' (×2)' : ''}
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden bg-slate-800">
                    <div
                      className={`h-full transition-[width] duration-300 ${
                        sprintTimeLeft <= 10 ? 'bg-rose-500' : 'bg-cyan-400'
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
                          className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/15 bg-[#080d17] text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    {sprintQuestion.subHint && (
                      <p className="text-xs text-slate-400">{sprintQuestion.subHint}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {sprintQuestion.options.map((opt, idx) => (
                      <button
                        key={`${sprintQuestion.target.id}-${idx}`}
                        type="button"
                        onClick={() => answerSprint(idx)}
                        className="flex min-h-[48px] items-center gap-2.5 border border-white/12 bg-[#080d17] px-3.5 py-2.5 text-left text-xs font-medium text-slate-100 transition hover:border-cyan-400/70 hover:bg-cyan-400/10 sm:text-sm"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center border border-white/15 font-mono text-[11px] font-bold text-cyan-300">
                          {idx + 1}
                        </span>
                        <span className="flex-1">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sprintPhase === 'done' && (
                <div className="clip-tactical-sm flex flex-col gap-4 border border-white/15 bg-[#0d1526] p-6">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="flex h-12 w-12 items-center justify-center border border-amber-400/40 bg-amber-400/15 text-amber-300">
                      <Trophy className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-50">考核得分：{sprintScore} 分</h3>
                    <div className={`font-mono text-sm font-bold tracking-wide ${getSprintRankBadge(sprintScore).tone}`}>
                      评定：{getSprintRankBadge(sprintScore).label} · {getSprintRankBadge(sprintScore).pct}
                    </div>
                    <p className="font-mono text-xs text-slate-400 tabular-nums">
                      命中 {sprintCorrect}/{sprintTotal}（{sprintTotal > 0 ? Math.round((sprintCorrect / sprintTotal) * 100) : 0}%）· 最高连对 {sprintBestCombo} · 历史最佳 {sprintBest} 分
                    </p>
                    <button
                      type="button"
                      onClick={() => void startSprint()}
                      className="clip-tactical-sm mt-2 flex h-10 items-center gap-1.5 bg-amber-400 px-5 text-xs font-bold tracking-wider text-[#060911] transition hover:bg-amber-300"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>再次考核</span>
                    </button>
                  </div>

                  {sprintWrongs.length > 0 && (
                    <div className="border-t border-white/10 pt-3">
                      <h4 className="mb-2 font-mono text-xs font-semibold text-rose-300">
                        本轮误译复盘 ({sprintWrongs.length} 词)
                      </h4>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {sprintWrongs.map((w) => {
                          const isBookmarked = Boolean(save.mistakes[w.vocabItem.id]);
                          return (
                            <div
                              key={w.word}
                              className="flex items-start justify-between gap-2 border border-rose-500/25 bg-[#120b12] p-2.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline gap-1.5">
                                  <span className="text-sm font-bold text-white">{w.word}</span>
                                  {w.phonetic && (
                                    <span className="font-mono text-[11px] text-slate-400">{w.phonetic}</span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-slate-300">{w.meaning}</p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                {onBookmarkWord && (
                                  <button
                                    type="button"
                                    onClick={() => onBookmarkWord(w.vocabItem, '60s 极速考核')}
                                    className={`flex h-8 items-center gap-1 border px-2 font-mono text-[10px] transition ${
                                      isBookmarked
                                        ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                                        : 'border-white/12 bg-[#080d17] text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
                                    }`}
                                    title={isBookmarked ? '已收入生词本' : '收入生词/错题档案'}
                                  >
                                    {isBookmarked ? (
                                      <BookmarkCheck className="h-3.5 w-3.5 text-amber-300" />
                                    ) : (
                                      <BookmarkPlus className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onSpeakWord(w.word)}
                                  className="flex h-8 w-8 items-center justify-center border border-white/12 bg-[#080d17] text-slate-300 hover:border-cyan-400/60"
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : tab === 'codex' ? (
            loading ? (
              <div className="py-12 text-center font-mono text-sm text-slate-400">
                正在读取战区 CET-6 词汇档案...
              </div>
            ) : activeWords.length === 0 ? (
              <div className="py-12 text-center font-mono text-sm text-slate-400">
                未检索到匹配词汇
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeWords.map((w) => {
                  const rec = save.wordMastery[w.id];
                  const isBookmarked = Boolean(save.mistakes[w.id]);
                  return (
                    <div
                      key={w.id}
                      className="flex items-start justify-between gap-2 border border-white/10 bg-[#0d1526] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-sm font-bold text-white">{w.word}</span>
                          {w.phonetic && (
                            <span className="font-mono text-[11px] text-slate-400">{w.phonetic}</span>
                          )}
                          {rec && rec.correct > 0 ? (
                            <span className="flex items-center gap-0.5 font-mono text-[10px] text-emerald-300 tabular-nums">
                              <CheckCircle2 className="h-3 w-3" />
                              精熟×{rec.correct}
                            </span>
                          ) : rec && (rec.seen ?? 0) > 0 ? (
                            <span className="font-mono text-[10px] text-cyan-300/85 tabular-nums">
                              沉浸×{rec.seen}
                            </span>
                          ) : null}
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
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => onSpeakWord(w.word)}
                          title="朗读"
                          className="flex h-8 w-8 items-center justify-center border border-white/12 bg-[#080d17] text-slate-300 transition hover:border-cyan-400/60 hover:text-cyan-200"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        {onBookmarkWord && (
                          <button
                            type="button"
                            onClick={() => onBookmarkWord(w, `SEC-${continentId.toUpperCase()}`)}
                            title={isBookmarked ? '已收入生词/错题档案' : '标为生词优先强化'}
                            className={`flex h-8 w-8 items-center justify-center border transition ${
                              isBookmarked
                                ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                                : 'border-white/12 bg-[#080d17] text-slate-400 hover:border-amber-400/60 hover:text-amber-200'
                            }`}
                          >
                            {isBookmarked ? (
                              <BookmarkCheck className="h-3.5 w-3.5" />
                            ) : (
                              <BookmarkPlus className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : mistakes.length === 0 ? (
            <div className="py-16 text-center font-mono text-sm text-slate-400">
              生词与误译档案为空。战斗中按 [B] 标生词或破译误译的词汇将归档至此，并优先出现在后续词频流中。
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {mistakes.some((m) => m.mastered) && onClearMasteredMistakes && (
                <div className="flex items-center justify-between border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 font-mono text-xs text-slate-300">
                  <span>
                    已掌握 {mistakes.filter((m) => m.mastered).length} 词，可一键清理已稳固词汇
                  </span>
                  <button
                    type="button"
                    onClick={onClearMasteredMistakes}
                    className="border border-emerald-400/50 bg-emerald-400/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-400 hover:text-[#060911]"
                  >
                    清理已掌握
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {mistakes.map((m) => (
                  <div
                    key={m.vocabId}
                    className={`flex items-start justify-between gap-2 border p-3 transition ${
                      m.mastered
                        ? 'border-emerald-500/25 bg-[#091412]/80 opacity-75'
                        : 'border-rose-500/25 bg-[#120b12]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-bold text-white">{m.word}</span>
                        {m.phonetic && (
                          <span className="font-mono text-[11px] text-slate-400">{m.phonetic}</span>
                        )}
                        <span className="font-mono text-[10px] tabular-nums text-rose-300">
                          标记 {m.errorCount} 次
                        </span>
                        {m.mastered && (
                          <span className="font-mono text-[10px] text-emerald-300">已掌握</span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-200">{m.meaning}</div>
                      <div className="mt-1 font-mono text-[11px] text-slate-400">
                        来源：{m.unitLabel}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSpeakWord(m.word)}
                        title="朗读"
                        className="flex h-8 w-8 items-center justify-center border border-white/12 bg-[#080d17] text-slate-300 transition hover:border-cyan-400/60 hover:text-cyan-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      {onToggleMistakeMastered && (
                        <button
                          type="button"
                          onClick={() => onToggleMistakeMastered(m.vocabId)}
                          title={m.mastered ? '重新标为待复核' : '标记已掌握'}
                          className={`flex h-8 w-8 items-center justify-center border transition ${
                            m.mastered
                              ? 'border-emerald-400/60 bg-emerald-400/20 text-emerald-200'
                              : 'border-white/12 bg-[#080d17] text-slate-400 hover:border-emerald-400/60 hover:text-emerald-200'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {onRemoveMistake && (
                        <button
                          type="button"
                          onClick={() => onRemoveMistake(m.vocabId)}
                          title="移出档案"
                          className="flex h-8 w-8 items-center justify-center border border-white/12 bg-[#080d17] text-slate-400 transition hover:border-rose-400/60 hover:text-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
