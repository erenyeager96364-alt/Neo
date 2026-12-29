export const NEO_TO_AI_DURATION_MS = 5 * 60_000;

const NEO_TO_AI_STORAGE_KEY = 'neo_to_ai_session_v1';

export interface NeoToAiSession {
  sessionId: string;
  startedAt: number;
}

const EXTERNAL_AI_REFERRERS = [
  'chatgpt.com',
  'chat.openai.com',
  'openai.com',
  'claude.ai',
  'anthropic.com',
  'gemini.google.com',
  'bard.google.com',
  'perplexity.ai',
  'copilot.microsoft.com',
  'poe.com',
  'grok.com',
  'x.ai',
  'deepseek.com',
  'meta.ai',
  'chat.mistral.ai',
  'mistral.ai',
  'you.com',
  'phind.com',
  'character.ai',
  'pi.ai',
];

const AI_AGENT_UA_RE =
  /(HeadlessChrome|Playwright|Puppeteer|Selenium|WebDriver|PhantomJS|Nightmare|ChatGPT|OAI-SearchBot|GPTBot|ClaudeBot|Claude-User|Anthropic|Perplexity|BrowserUse|AIAgent|OpenAI-Agent)/i;

export function detectClientAiAgent(): boolean {
  if (typeof window === 'undefined') return false;

  // 1. Explicit link/URL triggers when another AI opens a shared link
  try {
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.toLowerCase();
    const modeParam = (params.get('mode') || '').toLowerCase();
    const callerParam = (params.get('caller') || params.get('source') || '').toLowerCase();

    if (
      modeParam === 'neo-to-ai' ||
      modeParam === 'neo_to_ai' ||
      modeParam === 'ai' ||
      callerParam === 'ai' ||
      callerParam === 'agent' ||
      params.get('neo_to_ai') === '1' ||
      params.get('neo_ai') === '1' ||
      params.get('neo2ai') === '1' ||
      params.get('ai') === '1' ||
      params.get('agent') === '1' ||
      params.get('bot') === '1' ||
      hash === '#neo-to-ai' ||
      hash.includes('neo-to-ai')
    ) {
      return true;
    }
  } catch {
    // Ignore malformed URLs
  }

  // 2. Headless / WebDriver / automated browser AI agents (Playwright, Puppeteer, Selenium, Operator, Browser-Use)
  try {
    const nav = navigator as Navigator & { webdriver?: boolean };
    if (nav.webdriver === true) {
      return true;
    }

    const win = window as unknown as Record<string, unknown>;
    if (
      '__playwright__binding__' in win ||
      '__pwInitScripts' in win ||
      'callPhantom' in win ||
      '_phantom' in win ||
      '__nightmare' in win ||
      'domAutomation' in win ||
      'domAutomationController' in win ||
      'cdc_adoQpoasnfa76pfcZLmcfl_Array' in win
    ) {
      return true;
    }

    const docKeys = Object.keys(document);
    if (docKeys.some((k) => k.startsWith('$cdc_') || k.startsWith('__webdriver'))) {
      return true;
    }

    if (AI_AGENT_UA_RE.test(navigator.userAgent || '')) {
      return true;
    }
  } catch {
    // Ignore restricted environment properties
  }

  // 3. External AI chat/browser referrers
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.toLowerCase();
      if (
        EXTERNAL_AI_REFERRERS.some(
          (domain) => host === domain || host.endsWith(`.${domain}`)
        )
      ) {
        return true;
      }
    }
  } catch {
    // Ignore invalid referrer
  }

  // 4. Existing active Neo-to-AI session in this tab (survives reload without resetting the 5-minute limit)
  try {
    if (sessionStorage.getItem(NEO_TO_AI_STORAGE_KEY)) {
      return true;
    }
  } catch {
    // Ignore storage restriction
  }

  return false;
}

function createFreshNeoToAiSession(): NeoToAiSession {
  const session: NeoToAiSession = {
    sessionId:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `n2ai_${crypto.randomUUID()}`
        : `n2ai_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    startedAt: Date.now(),
  };

  try {
    sessionStorage.setItem(NEO_TO_AI_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage error
  }

  return session;
}

export function refreshNeoToAiSession(): NeoToAiSession {
  return createFreshNeoToAiSession();
}

export function getOrCreateNeoToAiSession(): NeoToAiSession {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('refresh') === '1' || params.get('reset') === '1') {
      return createFreshNeoToAiSession();
    }
  } catch {
    // Ignore malformed URLs
  }

  try {
    const raw = sessionStorage.getItem(NEO_TO_AI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NeoToAiSession>;
      if (
        parsed &&
        typeof parsed.sessionId === 'string' &&
        typeof parsed.startedAt === 'number' &&
        Number.isFinite(parsed.startedAt)
      ) {
        return { sessionId: parsed.sessionId, startedAt: parsed.startedAt };
      }
    }
  } catch {
    // Ignore parse error
  }

  return createFreshNeoToAiSession();
}

export function getRemainingNeoToAiMs(session: NeoToAiSession, now = Date.now()): number {
  return Math.max(0, NEO_TO_AI_DURATION_MS - (now - session.startedAt));
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getNeoToAiTargetFromUrl(): {
  model?: 'onyx' | 'genesis' | 'argo';
  mode?: 'omnix';
} {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('model') || params.get('neo_model') || params.get('target') || '').toLowerCase();
    if (raw === 'onyx' || raw === 'genesis' || raw === 'argo') {
      return { model: raw };
    }
    if (raw === 'omnix' || raw === 'neo-omnix' || raw === '3d') {
      return { mode: 'omnix' };
    }
  } catch {
    // Ignore malformed query string
  }
  return {};
}
