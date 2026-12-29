import type { CodenFile, Conversation, Project, ThemeMode } from '../types/chat';

const CONVERSATIONS_KEY = 'neo_conversations_v1';
const PROJECTS_KEY = 'neo_projects_v1';
const CODEN_FILES_KEY = 'neo_coden_files_v1';
const THEME_KEY = 'neo_theme';
const MAX_STORED_CONVERSATIONS = 80;

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Conversation =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          Array.isArray(item.messages) &&
          typeof item.updatedAt === 'number' &&
          !item.isIncognito
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  const persistable = conversations.filter((c) => !c.isIncognito);
  try {
    const trimmed = persistable.slice(0, MAX_STORED_CONVERSATIONS);
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(trimmed));
  } catch {
    try {
      const compact = persistable.slice(0, MAX_STORED_CONVERSATIONS).map((c) => ({
        ...c,
        messages: c.messages.map((m) => ({
          ...m,
          generatedImage: undefined,
          attachments: m.attachments?.map((a) =>
            a.type === 'image' || a.type === 'binary' || a.isBase64
              ? { ...a, data: '', previewUrl: undefined }
              : a
          ),
        })),
      }));
      localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(compact));
    } catch {
      // Ignore quota failure gracefully
    }
  }
}

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Project =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.updatedAt === 'number'
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota failure gracefully
  }
}

export const DEFAULT_CODEN_FILES: CodenFile[] = [
  {
    id: 'coden_welcome_html',
    path: 'index.html',
    language: 'html',
    updatedAt: Date.now(),
    content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Coden Workspace</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: system-ui, -apple-system, sans-serif;
      background: #F0F5FC;
      color: #0F1B33;
      padding: 24px;
    }
    .card {
      max-width: 460px;
      padding: 32px;
      background: #ffffff;
      border: 1px solid #C8D8EE;
      border-radius: 16px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
    }
    h1 { font-size: 1.5rem; margin-bottom: 10px; letter-spacing: -0.02em; }
    p { color: #3B527D; line-height: 1.6; font-size: 0.95rem; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Welcome to Coden</h1>
    <p>Ask Coden below to build a web app, refactor code, generate data files, or create a 3D model right inside this workspace.</p>
  </div>
</body>
</html>`,
  },
];

export function loadCodenFiles(): CodenFile[] {
  try {
    const raw = localStorage.getItem(CODEN_FILES_KEY);
    if (!raw) return DEFAULT_CODEN_FILES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CODEN_FILES;
    return parsed.filter(
      (f): f is CodenFile =>
        Boolean(f) &&
        typeof f.id === 'string' &&
        typeof f.path === 'string' &&
        typeof f.content === 'string'
    );
  } catch {
    return DEFAULT_CODEN_FILES;
  }
}

export function saveCodenFiles(files: CodenFile[]): void {
  try {
    localStorage.setItem(CODEN_FILES_KEY, JSON.stringify(files));
  } catch {
    // Ignore storage quota failure gracefully
  }
}

export function loadTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage access errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function fallbackTitleFromPrompt(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New chat';
  if (cleaned.length <= 48) return cleaned;
  return `${cleaned.slice(0, 45).trimEnd()}…`;
}

export interface ConversationGroup {
  label: string;
  items: Conversation[];
}

export function groupConversations(conversations: Conversation[]): ConversationGroup[] {
  const pinned: Conversation[] = [];
  const today: Conversation[] = [];
  const yesterday: Conversation[] = [];
  const week: Conversation[] = [];
  const older: Conversation[] = [];

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfWeek = startOfToday - 7 * 24 * 60 * 60 * 1000;

  for (const conv of conversations) {
    if (conv.pinned) {
      pinned.push(conv);
      continue;
    }
    if (conv.updatedAt >= startOfToday) {
      today.push(conv);
    } else if (conv.updatedAt >= startOfYesterday) {
      yesterday.push(conv);
    } else if (conv.updatedAt >= startOfWeek) {
      week.push(conv);
    } else {
      older.push(conv);
    }
  }

  const groups: ConversationGroup[] = [];
  if (pinned.length > 0) groups.push({ label: 'Pinned', items: pinned });
  if (today.length > 0) groups.push({ label: 'Today', items: today });
  if (yesterday.length > 0) groups.push({ label: 'Yesterday', items: yesterday });
  if (week.length > 0) groups.push({ label: 'Previous 7 days', items: week });
  if (older.length > 0) groups.push({ label: 'Older', items: older });
  return groups;
}

export function sanitizeUrl(url: string | undefined): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }
  return '#';
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mime });
  downloadBlob(filename, blob);
}

export function downloadBase64File(
  filename: string,
  base64: string,
  mime = 'application/octet-stream'
): void {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  downloadBlob(filename, new Blob([bytes], { type: mime }));
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatConversationAsMarkdown(conversation: Conversation): string {
  const lines: string[] = [`# ${conversation.title}`, ''];
  for (const msg of conversation.messages) {
    const roleLabel = msg.role === 'user' ? '## You' : '## Neo';
    lines.push(roleLabel, '');
    if (msg.attachments && msg.attachments.length > 0) {
      lines.push(`*Attachments: ${msg.attachments.map((a) => a.name).join(', ')}*`, '');
    }
    lines.push(msg.text.trim(), '');
    if (msg.sources && msg.sources.length > 0) {
      lines.push('**Sources**');
      for (const s of msg.sources) {
        lines.push(`- [${s.title || s.url}](${s.url})`);
      }
      lines.push('');
    }
  }
  return lines.join('\n');
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const USER_NAME_KEY = 'neo_user_name_v1';
const USER_NAME_DISMISSED_KEY = 'neo_user_name_dismissed_v1';

export function loadUserName(): string {
  try {
    return (localStorage.getItem(USER_NAME_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveUserName(name: string): void {
  const cleaned = name.trim().slice(0, 60);
  try {
    if (cleaned) {
      localStorage.setItem(USER_NAME_KEY, cleaned);
    } else {
      localStorage.removeItem(USER_NAME_KEY);
    }
    localStorage.setItem(USER_NAME_DISMISSED_KEY, '1');
  } catch {
    // Ignore storage access errors
  }
}

export function hasSeenNamePrompt(): boolean {
  try {
    return (
      localStorage.getItem(USER_NAME_DISMISSED_KEY) === '1' ||
      Boolean((localStorage.getItem(USER_NAME_KEY) || '').trim())
    );
  } catch {
    return false;
  }
}

export function markNamePromptDismissed(): void {
  try {
    localStorage.setItem(USER_NAME_DISMISSED_KEY, '1');
  } catch {
    // Ignore storage access errors
  }
}

export function getGreeting(userName?: string): string {
  const hour = new Date().getHours();
  const cleanName = (userName || '').trim();
  let prefix: string;
  if (hour < 5) {
    prefix = 'Working late';
  } else if (hour < 12) {
    prefix = cleanName ? 'Morning' : 'Good morning';
  } else if (hour < 18) {
    prefix = cleanName ? 'Afternoon' : 'Good afternoon';
  } else {
    prefix = cleanName ? 'Evening' : 'Good evening';
  }
  return cleanName ? `${prefix}, ${cleanName}` : prefix;
}

export function getDomainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
