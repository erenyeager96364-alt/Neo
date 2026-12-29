export type NeoMode = 'general' | 'code' | 'writer' | 'solver' | 'omnix';

export type NeoModelId = 'onyx' | 'genesis' | 'argo';

export type EffortLevel = 'low' | 'medium' | 'high' | 'ultra' | 'max';

export type ThemeMode = 'light' | 'dark';

export type AppView = 'chat' | 'projects' | 'coden' | 'artifacts';

export type PreviewableKind =
  | 'html'
  | 'svg'
  | 'markdown'
  | 'csv'
  | 'json'
  | '3d-obj'
  | '3d-stl'
  | '3d-ply'
  | '3d-gltf'
  | '3d-glb'
  | null;

export interface WebSource {
  url: string;
  title?: string;
}

export interface Attachment {
  id: string;
  type: 'image' | 'text' | 'model3d' | 'binary';
  name: string;
  mimeType: string;
  size: number;
  /** Base64 (no prefix) for image/binary/glb, UTF-8 text for text/obj/stl-ascii/ply/gltf. */
  data: string;
  /** Optional data URL preview for images. */
  previewUrl?: string;
  /** True when `data` is base64-encoded binary content (e.g., .glb or binary .stl). */
  isBase64?: boolean;
  lineCount?: number;
}

export interface GeneratedImageData {
  dataUrl: string;
  mimeType: string;
  prompt: string;
  createdAt: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  thought?: string;
  sources?: WebSource[];
  notice?: string;
  webUsed?: boolean;
  attachments?: Attachment[];
  generatedImage?: GeneratedImageData;
  isGeneratingImage?: boolean;
  createdAt: number;
  error?: string;
  feedback?: 'up' | 'down' | null;
  mode?: NeoMode;
  model?: NeoModelId;
  effort?: EffortLevel;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  instructions: string;
  createdAt: number;
  updatedAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
  mode: NeoMode;
  model?: NeoModelId;
  effort?: EffortLevel;
  webSearch?: boolean;
  projectId?: string;
  isIncognito?: boolean;
  /** Legacy field preserved for backward compatibility with existing stored chats. */
  thinkingLevel?: string;
}

export interface CodeArtifact {
  id: string;
  messageId: string;
  language: string;
  title: string;
  filename: string;
  code: string;
  previewable: PreviewableKind;
  isBase64?: boolean;
}

export interface CodenFile {
  id: string;
  path: string;
  content: string;
  language: string;
  isBase64?: boolean;
  updatedAt: number;
}

export interface CodenChangeSummary {
  id: string;
  prompt: string;
  summary: string;
  created: string[];
  updated: string[];
  deleted: string[];
  timestamp: number;
}

export const NEO_MODELS: Array<{
  id: NeoModelId;
  name: string;
  shortName: string;
  tier: string;
  description: string;
  defaultEffort: EffortLevel;
  contextWindowTokens: number;
  contextWindowLabel: string;
}> = [
  {
    id: 'onyx',
    name: 'NEO Onyx',
    shortName: 'Onyx',
    tier: 'Everyday',
    description: 'Fast, reliable, and natural conversations. Your everyday AI companion.',
    defaultEffort: 'low',
    contextWindowTokens: 128_000,
    contextWindowLabel: '128k',
  },
  {
    id: 'genesis',
    name: 'NEO Genesis',
    shortName: 'Genesis',
    tier: 'Problem Solving',
    description: 'Advanced reasoning, coding, analysis, and complex tasks.',
    defaultEffort: 'medium',
    contextWindowTokens: 256_000,
    contextWindowLabel: '256k',
  },
  {
    id: 'argo',
    name: 'NEO Argo',
    shortName: 'Argo',
    tier: 'Maximum Intelligence',
    description: 'The flagship. Maximum reasoning capability and intelligence.',
    defaultEffort: 'high',
    contextWindowTokens: 1_000_000,
    contextWindowLabel: '1M',
  },
];

export const EFFORT_OPTIONS: Array<{
  id: EffortLevel;
  label: string;
  description: string;
  bars: number;
}> = [
  {
    id: 'low',
    label: 'Low',
    description: 'Quick, direct answers',
    bars: 1,
  },
  {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced depth and speed',
    bars: 2,
  },
  {
    id: 'high',
    label: 'High',
    description: 'Deep analysis and careful reasoning',
    bars: 3,
  },
  {
    id: 'ultra',
    label: 'Ultra',
    description: 'Multi-angle checks and thorough verification',
    bars: 4,
  },
  {
    id: 'max',
    label: 'Max',
    description: 'Exhaustive reasoning and full self-review',
    bars: 5,
  },
];

export const MODE_OPTIONS: Array<{
  id: NeoMode;
  label: string;
  description: string;
}> = [
  {
    id: 'general',
    label: 'General',
    description: 'Balanced assistance for everyday questions',
  },
  {
    id: 'code',
    label: 'Code',
    description: 'Deep analysis, debugging, and architecture',
  },
  {
    id: 'writer',
    label: 'Writer',
    description: 'Clear prose, editing, and structured drafts',
  },
  {
    id: 'solver',
    label: 'Solver',
    description: 'Step-by-step math, logic, and system design',
  },
  {
    id: 'omnix',
    label: 'Neo Omnix',
    description: 'Dedicated 3D modeling, .obj/.stl/.ply, and Three.js scenes',
  },
];

export function normalizeEffort(value: unknown): EffortLevel {
  if (
    value === 'low' ||
    value === 'medium' ||
    value === 'high' ||
    value === 'ultra' ||
    value === 'max'
  ) {
    return value;
  }
  return 'low';
}

export function normalizeNeoModel(value: unknown): NeoModelId {
  if (value === 'onyx' || value === 'genesis' || value === 'argo') {
    return value;
  }
  return 'onyx';
}
