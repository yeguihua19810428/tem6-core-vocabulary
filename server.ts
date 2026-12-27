import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const BUG_LOG_FILE = path.join(DATA_DIR, 'bug-reports.jsonl');
const ALLOWED_WEBHOOK_HOSTS = new Set([
  'open.feishu.cn',
  'open.larksuite.com',
  'qyapi.weixin.qq.com',
  'oapi.dingtalk.com',
]);
const ALLOWED_CATEGORIES = new Set(['crash', 'runtime', 'audio', 'content', 'ui', 'other']);
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string, maxPerMin = 20): boolean {
  const now = Date.now();
  const hits = (ipHits.get(ip) || []).filter((t) => now - t < 60_000);
  if (hits.length >= maxPerMin) {
    ipHits.set(ip, hits);
    return true;
  }
  hits.push(now);
  ipHits.set(ip, hits);
  if (ipHits.size > 500) {
    for (const [k, v] of ipHits) {
      if (v.every((t) => now - t >= 60_000)) ipHits.delete(k);
    }
  }
  return false;
}

function isAllowedWebhook(rawUrl: string | undefined): URL | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:' || !ALLOWED_WEBHOOK_HOSTS.has(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

function formatWebhookText(entry: Record<string, unknown>): string {
  const env = (entry.env ?? {}) as Record<string, unknown>;
  const device = env.isDouyin ? '抖音内置浏览器' : env.isMobile ? '手机浏览器' : '桌面浏览器';
  const crumbs = Array.isArray(entry.breadcrumbs) ? entry.breadcrumbs.slice(-5).join(' → ') : '';
  return [
    `【试玩报错】${entry.source === 'auto' ? '自动捕获' : '玩家反馈'} · ${entry.category}`,
    `页面：${entry.screen}${entry.unitInfo ? `（${entry.unitInfo}）` : ''}`,
    `描述：${entry.message}`,
    `设备：${device} · ${env.viewport || ''} · Speech=${env.hasSpeech ? `有(${env.englishVoiceCount})` : '无'}`,
    crumbs ? `轨迹：${crumbs}` : '',
    entry.stack ? `堆栈：${String(entry.stack).slice(0, 260)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

async function relayToDomesticWebhooks(entry: Record<string, unknown>) {
  const text = formatWebhookText(entry);
  const candidates: Array<{ url: URL | null; body: Record<string, unknown> }> = [
    { url: isAllowedWebhook(process.env.FEISHU_WEBHOOK_URL), body: { msg_type: 'text', content: { text } } },
    { url: isAllowedWebhook(process.env.WECOM_WEBHOOK_URL), body: { msgtype: 'text', text: { content: text } } },
    { url: isAllowedWebhook(process.env.DINGTALK_WEBHOOK_URL), body: { msgtype: 'text', text: { content: text } } },
  ];
  const targets = candidates.filter((t): t is { url: URL; body: Record<string, unknown> } => t.url !== null);

  await Promise.allSettled(
    targets.map((t) =>
      fetchWithTimeout(
        t.url.toString(),
        { 'Content-Type': 'application/json' },
        5000,
        'POST',
        JSON.stringify(t.body)
      )
    )
  );
}

const OWNER_RE = /^[A-Za-z0-9_.-]{1,100}$/;
const REPO_RE = /^[A-Za-z0-9_.-]{1,100}$/;
const BRANCH_RE = /^[A-Za-z0-9_.\-/]{1,120}$/;

function parseRepoInput(raw: string): { owner: string; repo: string; branch?: string } | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  const fullMatch = trimmed.match(
    /^https?:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\/tree\/([A-Za-z0-9_.\-/]+))?/i
  );
  if (fullMatch) {
    const owner = fullMatch[1];
    const repo = fullMatch[2].replace(/\.git$/i, '');
    const branch = fullMatch[3];
    if (OWNER_RE.test(owner) && REPO_RE.test(repo)) {
      return { owner, repo, branch };
    }
    return null;
  }
  const shortMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shortMatch && OWNER_RE.test(shortMatch[1]) && REPO_RE.test(shortMatch[2])) {
    return { owner: shortMatch[1], repo: shortMatch[2].replace(/\.git$/i, '') };
  }
  return null;
}

function isSafeRepoPath(filePath: string): boolean {
  if (!filePath || filePath.length > 500) return false;
  if (filePath.includes('..') || filePath.startsWith('/') || filePath.includes('\\')) return false;
  return true;
}

function classifyFile(filePath: string): 'data' | 'pdf' | 'markdown' | null {
  const lower = filePath.toLowerCase();
  const base = lower.split('/').pop() || lower;
  if (lower.endsWith('.json') || lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt')) {
    if (
      /^(catalog|index|manifest|schema|package|package-lock|tsconfig|metadata)\.json$/.test(base) ||
      base.includes('sha256') ||
      base.includes('license')
    ) {
      return null;
    }
    return 'data';
  }
  if (lower.endsWith('.md')) return 'markdown';
  if (lower.endsWith('.pdf')) return 'pdf';
  return null;
}

async function fetchWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs = 10000,
  method = 'GET',
  body?: string
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { method, headers, body, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const githubHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ContextIslandsAdventure/1.0',
  };

  app.get('/api/github/tree', async (req, res) => {
    try {
      const repoParam = String(req.query.repo || '');
      const requestedBranch = String(req.query.branch || '').trim();
      const parsed = parseRepoInput(repoParam);
      if (!parsed) {
        return res.status(400).json({ error: '请输入有效的公开 GitHub 仓库链接，例如 https://github.com/owner/repo' });
      }

      const { owner, repo } = parsed;
      let branch = requestedBranch || parsed.branch || '';

      if (branch && !BRANCH_RE.test(branch)) {
        return res.status(400).json({ error: '分支名称格式不正确' });
      }

      if (!branch) {
        const repoRes = await fetchWithTimeout(
          `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
          githubHeaders
        );
        if (repoRes.status === 404) {
          return res.status(404).json({ error: '未找到该公开仓库，请确认链接是否正确且仓库已设为公开' });
        }
        if (repoRes.status === 403) {
          return res.status(429).json({ error: 'GitHub 接口请求暂时达到频率上限，请稍后再试' });
        }
        if (!repoRes.ok) {
          return res.status(502).json({ error: `读取仓库信息失败 (${repoRes.status})` });
        }
        const repoMeta = (await repoRes.json()) as { default_branch?: string };
        branch = repoMeta.default_branch || 'main';
      }

      const treeRes = await fetchWithTimeout(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        githubHeaders
      );
      if (!treeRes.ok) {
        return res.status(502).json({ error: `读取仓库目录失败 (${treeRes.status})` });
      }

      const treeJson = (await treeRes.json()) as {
        truncated?: boolean;
        tree?: Array<{ path: string; type: string; size?: number }>;
      };

      const files = (treeJson.tree || [])
        .filter((item) => item.type === 'blob')
        .map((item) => {
          const kind = classifyFile(item.path);
          if (!kind) return null;
          const encodedPath = item.path
            .split('/')
            .map((seg) => encodeURIComponent(seg))
            .join('/');
          return {
            path: item.path,
            name: item.path.split('/').pop() || item.path,
            size: item.size || 0,
            kind,
            rawUrl: `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${encodedPath}`,
            htmlUrl: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/blob/${encodeURIComponent(branch)}/${encodedPath}`,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      return res.json({
        owner,
        repo,
        branch,
        truncated: Boolean(treeJson.truncated),
        files,
      });
    } catch {
      return res.status(500).json({ error: '连接 GitHub 超时或网络异常，请稍后重试' });
    }
  });

  app.get('/api/github/file', async (req, res) => {
    try {
      const repoParam = String(req.query.repo || '');
      const branch = String(req.query.branch || 'main').trim();
      const filePath = String(req.query.path || '').trim();
      const parsed = parseRepoInput(repoParam);

      if (!parsed || !BRANCH_RE.test(branch) || !isSafeRepoPath(filePath)) {
        return res.status(400).json({ error: '参数不合法，仅允许读取公开 GitHub 仓库内的文本词表' });
      }
      if (filePath.toLowerCase().endsWith('.pdf')) {
        return res.status(400).json({ error: 'PDF 文件请直接打开链接浏览，词库导入支持 JSON / CSV / TSV / MD / TXT' });
      }

      const encodedPath = filePath
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/${encodeURIComponent(branch)}/${encodedPath}`;

      const rawRes = await fetchWithTimeout(rawUrl, { 'User-Agent': 'ContextIslandsAdventure/1.0' });
      if (!rawRes.ok) {
        return res.status(rawRes.status === 404 ? 404 : 502).json({ error: `读取文件内容失败 (${rawRes.status})` });
      }

      const text = await rawRes.text();
      if (text.length > 1_500_000) {
        return res.status(413).json({ error: '单个词表文件过大（超过 1.5 MB），请拆分后再导入' });
      }

      return res.json({ path: filePath, content: text });
    } catch {
      return res.status(500).json({ error: '读取文件超时，请稍后重试' });
    }
  });

  app.post('/api/bug-report', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (isRateLimited(clientIp, 20)) {
        return res.status(429).json({ error: '提交过于频繁，请稍后再试' });
      }
      const raw = (req.body ?? {}) as Record<string, unknown>;
      const source = raw.source === 'auto' ? 'auto' : 'manual';
      const category = ALLOWED_CATEGORIES.has(String(raw.category)) ? String(raw.category) : 'other';
      const message = String(raw.message ?? '').trim().slice(0, 800);
      if (!message) {
        return res.status(400).json({ error: '缺少问题描述' });
      }

      const rawEnv = (raw.env ?? {}) as Record<string, unknown>;
      const entry = {
        id: String(raw.id || `${Date.now()}`).slice(0, 64),
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
        source,
        category,
        message,
        stack: raw.stack ? String(raw.stack).slice(0, 1200) : undefined,
        screen: String(raw.screen ?? 'UNKNOWN').slice(0, 40),
        unitInfo: raw.unitInfo ? String(raw.unitInfo).slice(0, 100) : undefined,
        breadcrumbs: Array.isArray(raw.breadcrumbs)
          ? raw.breadcrumbs.slice(-15).map((b) => String(b).slice(0, 120))
          : [],
        env: {
          userAgent: String(rawEnv.userAgent ?? '').slice(0, 260),
          isDouyin: Boolean(rawEnv.isDouyin),
          isMobile: Boolean(rawEnv.isMobile),
          viewport: String(rawEnv.viewport ?? '').slice(0, 32),
          dpr: Number(rawEnv.dpr) || 1,
          online: rawEnv.online !== false,
          hasSpeech: Boolean(rawEnv.hasSpeech),
          englishVoiceCount: Number(rawEnv.englishVoiceCount) || 0,
          hasAudioCtx: Boolean(rawEnv.hasAudioCtx),
        },
      };

      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.appendFileSync(BUG_LOG_FILE, `${JSON.stringify(entry)}\n`, 'utf8');
      // Fire-and-forget domestic webhook notifications (Feishu / WeCom / DingTalk)
      relayToDomesticWebhooks(entry).catch(() => {});

      return res.status(201).json({ ok: true, id: entry.id });
    } catch {
      return res.status(500).json({ error: '保存反馈失败' });
    }
  });

  app.get('/api/bug-reports', (req, res) => {
    const adminToken = (process.env.REPORT_ADMIN_TOKEN || '').trim();
    if (!adminToken) {
      return res.status(403).json({ error: '未配置 REPORT_ADMIN_TOKEN，请在服务端查看 data/bug-reports.jsonl' });
    }
    const authHeader = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    const queryToken = String(req.query.token || '').trim();
    if (authHeader !== adminToken && queryToken !== adminToken) {
      return res.status(401).json({ error: '令牌无效' });
    }
    try {
      if (!fs.existsSync(BUG_LOG_FILE)) {
        return res.json({ count: 0, reports: [] });
      }
      const lines = fs
        .readFileSync(BUG_LOG_FILE, 'utf8')
        .split('\n')
        .filter(Boolean)
        .slice(-200)
        .reverse();
      const reports = lines.map((l) => JSON.parse(l));
      return res.json({ count: reports.length, reports });
    } catch {
      return res.status(500).json({ error: '读取日志失败' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
