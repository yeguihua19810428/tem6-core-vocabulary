import { ContinentId, CurriculumUnit, VocabItem } from '../types';

export interface ParsedImportResult {
  units: CurriculumUnit[];
  wordCount: number;
  skippedCount: number;
  format: 'json' | 'csv' | 'tsv' | 'text';
}

function cleanCell(raw: string): string {
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

function normIpa(raw: string): string {
  const s = cleanCell(raw);
  if (!s) return '';
  if (s.startsWith('[') && s.endsWith(']')) return s;
  if (s.startsWith('/') && s.endsWith('/')) return `[${s.slice(1, -1).trim()}]`;
  return `[${s.replace(/^\[|\]$/g, '').trim()}]`;
}

function extractPos(meaning: string): string {
  const m = meaning.match(/^(?:[a-zA-Z]+\.\s*)+/);
  if (!m) return '';
  return m[0].trim();
}

function extractHint(meaning: string): string {
  const cleaned = meaning
    .replace(/^(?:[a-zA-Z]+\.\s*)+/, '')
    .split(/[；;，,]/)[0]
    .trim();
  return cleaned.slice(0, 12) || meaning.slice(0, 12);
}

/** 判断两个中文释义是否明显冲突（用于干扰项筛选防歧义） */
export function isMeaningConflicting(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .replace(/^(?:[a-zA-Z]+\.\s*)+/, '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/（[^）]*）|\([^)]*\)/g, '')
      .trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const tokensA = na
    .split(/[；;，,、/\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const tokensB = nb
    .split(/[；;，,、/\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const setB = new Set(tokensB);
  for (const t of tokensA) {
    if (setB.has(t)) return true;
  }
  return false;
}

function splitDelimitedLine(line: string, delimiter: ',' | '\t'): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map(cleanCell);
  }
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result.map(cleanCell);
}

function chunkIntoUnits(
  words: VocabItem[],
  continentId: ContinentId,
  titlePrefix: string,
  batchSize = 20
): CurriculumUnit[] {
  const units: CurriculumUnit[] = [];
  const total = words.length;
  if (total === 0) return units;
  const stamp = Date.now().toString(36).slice(-4);

  let idx = 0;
  let stage = 1;
  while (idx < total) {
    const slice = words.slice(idx, idx + batchSize);
    units.push({
      id: `custom-${continentId}-${stamp}-${stage}`,
      continentId,
      stageNumber: stage,
      label: `自建 ${stage}`,
      title: total <= batchSize ? titlePrefix : `${titlePrefix} · 第 ${stage} 组`,
      wordCount: slice.length,
      source: 'custom',
      previewWords: slice.slice(0, 3).map((w) => w.word),
      words: slice,
    });
    idx += batchSize;
    stage++;
  }
  return units;
}

function makeVocabItem(
  raw: {
    word: string;
    meaning: string;
    ukIpa?: string;
    usIpa?: string;
    variant?: string;
    exampleEn?: string;
    exampleZh?: string;
  },
  continentId: ContinentId,
  idx: number
): VocabItem {
  const ukIpa = raw.ukIpa ? normIpa(raw.ukIpa) : '';
  const usIpa = raw.usIpa ? normIpa(raw.usIpa) : ukIpa;
  const meaning = raw.meaning.trim();
  const safeSlug = raw.word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `w${idx}`;
  return {
    id: `custom-${continentId}-${safeSlug}-${idx}`,
    word: raw.word.trim(),
    ukIpa,
    usIpa,
    phonetic: ukIpa || usIpa,
    meaning,
    pos: extractPos(meaning),
    variant: raw.variant?.trim() || undefined,
    hint: extractHint(meaning),
    exampleEn: raw.exampleEn?.trim() || '',
    exampleZh: raw.exampleZh?.trim() || '',
    continentId,
  };
}

/** 离线解析本地词表文本（支持 JSON / CSV / TSV / Markdown / 纯文本） */
export function parseTextbookContent(
  rawContent: string,
  options?: { continentId?: ContinentId; titlePrefix?: string; batchSize?: number }
): ParsedImportResult {
  const continentId: ContinentId = options?.continentId ?? 'c1';
  const titlePrefix = options?.titlePrefix?.trim() || '自建六级词集';
  const batchSize = options?.batchSize ?? 20;
  const trimmed = rawContent.replace(/^\uFEFF/, '').trim();

  if (!trimmed) {
    return { units: [], wordCount: 0, skippedCount: 0, format: 'text' };
  }

  // 1) JSON 解析（支持单词数组或单元数组）
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const units: CurriculumUnit[] = [];
      const looseWords: VocabItem[] = [];
      let skipped = 0;

      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).units)
          ? ((parsed as Record<string, unknown>).units as unknown[])
          : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).words)
            ? ((parsed as Record<string, unknown>).words as unknown[])
            : [];

      list.forEach((entry, idx) => {
        if (!entry || typeof entry !== 'object') {
          skipped++;
          return;
        }
        const obj = entry as Record<string, unknown>;
        if (Array.isArray(obj.words)) {
          const cid =
            typeof obj.continentId === 'string' && /^c[1-7]$/.test(obj.continentId)
              ? (obj.continentId as ContinentId)
              : continentId;
          const words: VocabItem[] = [];
          obj.words.forEach((w, wi) => {
            if (!w || typeof w !== 'object') {
              skipped++;
              return;
            }
            const wo = w as Record<string, unknown>;
            const word = typeof wo.word === 'string' ? wo.word.trim() : '';
            const meaning = typeof wo.meaning === 'string' ? wo.meaning.trim() : '';
            if (!word || !meaning) {
              skipped++;
              return;
            }
            words.push(
              makeVocabItem(
                {
                  word,
                  meaning,
                  ukIpa: typeof wo.ukIpa === 'string' ? wo.ukIpa : typeof wo.phonetic === 'string' ? wo.phonetic : '',
                  usIpa: typeof wo.usIpa === 'string' ? wo.usIpa : '',
                  variant: typeof wo.variant === 'string' ? wo.variant : undefined,
                  exampleEn: typeof wo.exampleEn === 'string' ? wo.exampleEn : '',
                  exampleZh: typeof wo.exampleZh === 'string' ? wo.exampleZh : '',
                },
                cid,
                wi
              )
            );
          });
          if (words.length > 0) {
            units.push({
              id:
                typeof obj.id === 'string' && obj.id.startsWith('custom-')
                  ? obj.id
                  : `custom-${cid}-${Date.now().toString(36).slice(-4)}-${idx + 1}`,
              continentId: cid,
              stageNumber: units.length + 1,
              label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : `自建 ${units.length + 1}`,
              title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : `${titlePrefix} ${units.length + 1}`,
              wordCount: words.length,
              source: 'custom',
              previewWords: words.slice(0, 3).map((w) => w.word),
              words,
            });
          }
          return;
        }

        const word = typeof obj.word === 'string' ? obj.word.trim() : '';
        const meaning = typeof obj.meaning === 'string' ? obj.meaning.trim() : '';
        if (!word || !meaning) {
          skipped++;
          return;
        }
        looseWords.push(
          makeVocabItem(
            {
              word,
              meaning,
              ukIpa: typeof obj.ukIpa === 'string' ? obj.ukIpa : typeof obj.phonetic === 'string' ? obj.phonetic : '',
              usIpa: typeof obj.usIpa === 'string' ? obj.usIpa : '',
              variant: typeof obj.variant === 'string' ? obj.variant : undefined,
              exampleEn: typeof obj.exampleEn === 'string' ? obj.exampleEn : '',
              exampleZh: typeof obj.exampleZh === 'string' ? obj.exampleZh : '',
            },
            continentId,
            idx
          )
        );
      });

      if (looseWords.length > 0) {
        units.push(...chunkIntoUnits(looseWords, continentId, titlePrefix, batchSize));
      }

      const wordCount = units.reduce((sum, u) => sum + u.words.length, 0);
      return { units, wordCount, skippedCount: skipped, format: 'json' };
    } catch {
      // 回落到纯文本解析
    }
  }

  // 2) TSV / CSV / Markdown / 纯文本逐行解析
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#') && !/^\|[\s:-]+\|/.test(l));

  const hasTabs = lines.some((l) => l.includes('\t'));
  const hasCommas = !hasTabs && lines.filter((l) => l.includes(',')).length >= Math.max(1, Math.floor(lines.length / 2));
  const format: ParsedImportResult['format'] = hasTabs ? 'tsv' : hasCommas ? 'csv' : 'text';

  const parsedWords: VocabItem[] = [];
  let skipped = 0;

  lines.forEach((line, idx) => {
    // 跳过表头
    if (idx === 0 && /^(word|单词|english|英文)/i.test(line.replace(/^\|/, '').trim())) {
      return;
    }

    let word = '';
    let ukIpa = '';
    let usIpa = '';
    let meaning = '';
    let exampleEn = '';
    let exampleZh = '';

    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line
        .slice(1, -1)
        .split('|')
        .map(cleanCell);
      word = cells[0] || '';
      if (cells.length >= 4) {
        ukIpa = cells[1] || '';
        usIpa = cells[2] || '';
        meaning = cells[3] || '';
        exampleEn = cells[4] || '';
        exampleZh = cells[5] || '';
      } else if (cells.length === 3) {
        ukIpa = cells[1] || '';
        meaning = cells[2] || '';
      } else if (cells.length === 2) {
        meaning = cells[1] || '';
      }
    } else if (hasTabs || hasCommas) {
      const cells = splitDelimitedLine(line, hasTabs ? '\t' : ',');
      word = cells[0] || '';
      if (cells.length >= 4) {
        ukIpa = cells[1] || '';
        usIpa = cells[2] || '';
        meaning = cells[3] || '';
        exampleEn = cells[4] || '';
        exampleZh = cells[5] || '';
      } else if (cells.length === 3) {
        const secondIsIpa = /^[\[/'].*[\]/]?$/.test(cells[1]) || /[ˈˌəɪʊʌɑɔæθðʃʒŋ]/.test(cells[1]);
        if (secondIsIpa) {
          ukIpa = cells[1];
          meaning = cells[2];
        } else {
          meaning = cells[1];
          exampleEn = cells[2];
        }
      } else if (cells.length === 2) {
        meaning = cells[1] || '';
      }
    } else {
      // 纯文本支持: word [ipa] meaning / word - meaning / word meaning
      const m = line.match(/^([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s'-]*?)\s*(?:\[([^\]]+)\]|\/([^/]+)\/)?\s*(?:[-–—:：]\s*|\s+)(.+)$/);
      if (m) {
        word = m[1].trim();
        ukIpa = (m[2] || m[3] || '').trim();
        meaning = m[4].trim();
      }
    }

    if (!word || !meaning || !/[A-Za-zÀ-ÿ]/.test(word)) {
      skipped++;
      return;
    }

    parsedWords.push(makeVocabItem({ word, ukIpa, usIpa, meaning, exampleEn, exampleZh }, continentId, idx));
  });

  const units = chunkIntoUnits(parsedWords, continentId, titlePrefix, batchSize);
  return {
    units,
    wordCount: parsedWords.length,
    skippedCount: skipped,
    format,
  };
}
