export type BugCategory = 'crash' | 'runtime' | 'audio' | 'content' | 'ui' | 'other';

export interface BugEnvironment {
  userAgent: string;
  isDouyin: boolean;
  isMobile: boolean;
  platform: string;
  viewport: string;
  dpr: number;
  online: boolean;
  hasSpeech: boolean;
  englishVoiceCount: number;
  hasAudioCtx: boolean;
  lang: string;
}

export interface BugReportPayload {
  id: string;
  createdAt: string;
  source: 'auto' | 'manual';
  category: BugCategory;
  message: string;
  stack?: string;
  screen: string;
  unitInfo?: string;
  breadcrumbs: string[];
  env: BugEnvironment;
}

const LOCAL_LOG_KEY = 'cet6-academy-bug-reports-v1';
const MAX_LOCAL_LOGS = 30;
const MAX_BREADCRUMBS = 15;

let breadcrumbs: string[] = [];
let currentScreen = 'world-map';
let currentUnitInfo = '';
const recentFingerprints = new Map<string, number>();
let listenersBound = false;

export function setReporterContext(screen: string, unitInfo = '') {
  currentScreen = screen;
  currentUnitInfo = unitInfo;
}

export function addBreadcrumb(action: string) {
  const time = new Date().toTimeString().slice(0, 8);
  breadcrumbs = [...breadcrumbs.slice(-(MAX_BREADCRUMBS - 1)), `${time} ${action}`];
}

export function getEnvironmentSnapshot(): BugEnvironment {
  if (typeof window === 'undefined') {
    return {
      userAgent: 'server',
      isDouyin: false,
      isMobile: false,
      platform: '',
      viewport: '',
      dpr: 1,
      online: true,
      hasSpeech: false,
      englishVoiceCount: 0,
      hasAudioCtx: false,
      lang: 'zh-CN',
    };
  }
  const ua = navigator.userAgent || '';
  const hasSpeech = 'speechSynthesis' in window;
  let englishVoiceCount = 0;
  if (hasSpeech) {
    try {
      englishVoiceCount = window.speechSynthesis
        .getVoices()
        .filter((v) => /^en/i.test(v.lang)).length;
    } catch {
      englishVoiceCount = 0;
    }
  }
  const hasAudioCtx =
    typeof window.AudioContext === 'function' ||
    typeof (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext === 'function';

  return {
    userAgent: ua.slice(0, 260),
    isDouyin: /aweme|bytedance|toutiao|douyin/i.test(ua),
    isMobile: /android|iphone|ipad|ipod|mobile/i.test(ua),
    platform: (navigator.platform || '').slice(0, 40),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    dpr: Math.round((window.devicePixelRatio || 1) * 10) / 10,
    online: navigator.onLine,
    hasSpeech,
    englishVoiceCount,
    hasAudioCtx,
    lang: navigator.language || 'zh-CN',
  };
}

export function loadLocalBugReports(): BugReportPayload[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BugReportPayload[]) : [];
  } catch {
    return [];
  }
}

function saveLocalBugReport(report: BugReportPayload) {
  try {
    const list = [report, ...loadLocalBugReports()].slice(0, MAX_LOCAL_LOGS);
    window.localStorage.setItem(LOCAL_LOG_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearLocalBugReports() {
  try {
    window.localStorage.removeItem(LOCAL_LOG_KEY);
  } catch {
    // ignore
  }
}

function shouldDedupe(key: string): boolean {
  const now = Date.now();
  const prev = recentFingerprints.get(key);
  if (prev && now - prev < 15_000) return true;
  recentFingerprints.set(key, now);
  if (recentFingerprints.size > 50) {
    for (const [k, t] of recentFingerprints) {
      if (now - t > 60_000) recentFingerprints.delete(k);
    }
  }
  return false;
}

export function formatDiagnosticText(report: BugReportPayload): string {
  const lines = [
    `【试玩问题反馈】${report.source === 'auto' ? '自动捕获' : '玩家提交'}`,
    `时间：${report.createdAt}`,
    `类型：${report.category}`,
    `页面：${report.screen}${report.unitInfo ? `（${report.unitInfo}）` : ''}`,
    `描述：${report.message}`,
    `设备：${report.env.isDouyin ? '抖音内置浏览器' : report.env.isMobile ? '手机浏览器' : '桌面浏览器'} · ${report.env.viewport} · DPR ${report.env.dpr}`,
    `语音/音效：Speech=${report.env.hasSpeech ? `支持(${report.env.englishVoiceCount}英语声线)` : '不支持'} / AudioCtx=${report.env.hasAudioCtx ? '支持' : '不支持'}`,
    `网络：${report.env.online ? '在线' : '离线'}`,
  ];
  if (report.stack) {
    lines.push(`堆栈：${report.stack.slice(0, 400)}`);
  }
  if (report.breadcrumbs.length > 0) {
    lines.push(`最近操作：\n  ${report.breadcrumbs.slice(-8).join('\n  ')}`);
  }
  return lines.join('\n');
}

export async function reportBug(input: {
  source: 'auto' | 'manual';
  category: BugCategory;
  message: string;
  stack?: string;
}): Promise<{ savedLocally: boolean; sentToServer: boolean; report: BugReportPayload }> {
  const message = String(input.message || '').trim().slice(0, 800) || '未填写描述';
  const fingerprint = `${input.source}:${input.category}:${message.slice(0, 80)}:${currentScreen}`;

  const report: BugReportPayload = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    source: input.source,
    category: input.category,
    message,
    stack: input.stack ? String(input.stack).slice(0, 1200) : undefined,
    screen: currentScreen,
    unitInfo: currentUnitInfo || undefined,
    breadcrumbs: [...breadcrumbs],
    env: getEnvironmentSnapshot(),
  };

  if (input.source === 'auto' && shouldDedupe(fingerprint)) {
    return { savedLocally: false, sentToServer: false, report };
  }

  saveLocalBugReport(report);

  return { savedLocally: true, sentToServer: false, report };
}

export function initGlobalBugCapture() {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;

  window.addEventListener('error', (event) => {
    const msg = event.message || (event.error instanceof Error ? event.error.message : '未知脚本错误');
    // Ignore noisy cross-origin ResizeObserver loop warnings
    if (/ResizeObserver loop/i.test(msg)) return;
    const loc = event.filename ? ` (${event.filename.split('/').pop()}:${event.lineno})` : '';
    reportBug({
      source: 'auto',
      category: 'runtime',
      message: `${msg}${loc}`,
      stack: event.error instanceof Error ? event.error.stack : undefined,
    }).catch(() => {});
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
        ? reason
        : '未处理的异步异常';
    reportBug({
      source: 'auto',
      category: 'runtime',
      message: msg,
      stack: reason instanceof Error ? reason.stack : undefined,
    }).catch(() => {});
  });
}

export function exportBugReportsJson(reports: BugReportPayload[]) {
  const blob = new Blob([JSON.stringify(reports, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `星象浮岛六级试玩报错日志_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
