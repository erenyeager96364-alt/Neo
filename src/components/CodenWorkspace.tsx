import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import JSZip from 'jszip';
import {
  AlertCircle,
  ArrowUp,
  Box,
  Braces,
  Check,
  ChevronLeft,
  Code2,
  Copy,
  Download,
  Eye,
  File as FileIcon,
  FileCode2,
  FilePlus2,
  FolderArchive,
  FolderOpen,
  GitBranch,
  Lock,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  Smartphone,
  Square,
  Table2,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  EFFORT_OPTIONS,
  NEO_MODELS,
  type CodenChangeSummary,
  type CodenFile,
  type EffortLevel,
  type NeoModelId,
} from '../types/chat';
import {
  getLanguageFromFilename,
  getLanguageLabel,
  getPreviewableKind,
  is3DPreviewable,
  parseDelimitedTable,
} from '../utils/artifacts';
import { readUploadedFile } from '../utils/fileRead';
import {
  createId,
  downloadBase64File,
  downloadBlob,
  downloadTextFile,
  formatFileSize,
} from '../utils/storage';
import { CodeBlock } from './CodeBlock';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ModelPreview3D } from './ModelPreview3D';
import { PixelNMascot } from './PixelNMascot';

interface CodenWorkspaceProps {
  files: CodenFile[];
  onFilesChange: (files: CodenFile[]) => void;
  model: NeoModelId;
  onModelChange: (model: NeoModelId) => void;
  effort: EffortLevel;
  onEffortChange: (effort: EffortLevel) => void;
  darkMode: boolean;
  neoToAiMode?: boolean;
  neoToAiSessionId?: string;
  conversationDisabled?: boolean;
  disabledNotice?: string;
  onNeoToAiExpired?: () => void;
  onRefreshNeoToAi?: () => void;
}

interface CodenApiResponse {
  summary?: string;
  operations?: Array<{
    action: 'upsert' | 'delete';
    path: string;
    content: string;
  }>;
  error?: string;
  neoToAiExpired?: boolean;
}

interface CodenHistoryEntry {
  role: 'user' | 'assistant';
  text: string;
}

const CODEN_STARTERS = [
  {
    label: 'Interactive app',
    prompt:
      'Replace index.html with a clean, interactive Kanban task board supporting add, move between columns, delete, and dark/light toggle.',
  },
  {
    label: '3D model (.obj)',
    prompt:
      'Create a detailed Wavefront OBJ file named crystal-beacon.obj depicting a faceted crystal tower standing on a stepped octagonal pedestal.',
  },
  {
    label: 'Animated 3D scene',
    prompt:
      'Replace index.html with a complete self-contained Three.js 3D animation of a miniature sapphire solar system with glowing orbiting planets, rings, starfield, lighting, and mouse orbit controls.',
  },
  {
    label: 'Data file (.csv)',
    prompt:
      'Create a realistic sample product-metrics.csv dataset with 12 rows (month, users, retention_pct, revenue_usd, churn_pct) and a short README.md explaining the columns.',
  },
];

function sanitizePathClient(raw: string): string | null {
  const normalized = raw.replace(/\\/g, '/').trim().replace(/^\/+/, '');
  if (!normalized || normalized.includes('..') || normalized.includes('\0')) return null;
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.some((p) => p === '.' || p === '..')) return null;
  return parts.join('/');
}

function getFileIcon(file: CodenFile) {
  const kind = getPreviewableKind(file.language, file.content, file.path);
  if (is3DPreviewable(kind)) return Box;
  if (kind === 'csv') return Table2;
  if (file.isBase64) return FileIcon;
  return FileCode2;
}

export function CodenWorkspace({
  files,
  onFilesChange,
  model,
  onModelChange,
  effort,
  onEffortChange,
  darkMode,
  neoToAiMode = false,
  neoToAiSessionId,
  conversationDisabled = false,
  disabledNotice = 'Neo to AI · 5-minute limit reached. Conversation disabled.',
  onNeoToAiExpired,
  onRefreshNeoToAi,
}: CodenWorkspaceProps) {
  const [showHero, setShowHero] = useState(true);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(() => files[0]?.id ?? null);
  const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'edit'>('preview');
  const [mobileFilesOpen, setMobileFilesOpen] = useState(false);

  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);

  const [prompt, setPrompt] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [lastChange, setLastChange] = useState<CodenChangeSummary | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<CodenFile[] | null>(null);
  const [history, setHistory] = useState<CodenHistoryEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const newFileInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const selectedFile = useMemo(
    () => files.find((f) => f.id === selectedFileId) ?? files[0] ?? null,
    [files, selectedFileId]
  );

  const previewKind = useMemo(() => {
    if (!selectedFile) return null;
    if (selectedFile.isBase64) {
      const ext = selectedFile.path.split('.').pop()?.toLowerCase() ?? '';
      if (ext === 'glb' || ext === 'stl') {
        return getPreviewableKind(ext, '', selectedFile.path);
      }
      return null;
    }
    return getPreviewableKind(selectedFile.language, selectedFile.content, selectedFile.path);
  }, [selectedFile]);

  const is3D = is3DPreviewable(previewKind);
  const canPreview = previewKind !== null;

  useEffect(() => {
    if (!selectedFile && files.length > 0) {
      setSelectedFileId(files[0].id);
    } else if (selectedFile && selectedFile.id !== selectedFileId) {
      setSelectedFileId(selectedFile.id);
    }
  }, [files, selectedFile, selectedFileId]);

  useEffect(() => {
    if (!selectedFile) return;
    if (selectedFile.isBase64) {
      setActiveTab(previewKind ? 'preview' : 'code');
    } else {
      setActiveTab(previewKind ? 'preview' : 'edit');
    }
    // Reset only when switching selected file
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFile?.id]);

  useEffect(() => {
    if (isCreatingFile) newFileInputRef.current?.focus();
  }, [isCreatingFile]);

  useEffect(() => {
    if (renamingId) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [renamingId]);

  const sortedFiles = useMemo(
    () => [...files].sort((a, b) => a.path.localeCompare(b.path)),
    [files]
  );

  const handleCreateFile = (e?: FormEvent) => {
    e?.preventDefault();
    setFileError(null);
    const clean = sanitizePathClient(newFileName);
    if (!clean) {
      setFileError('Enter a valid filename (for example app.ts, data.csv, or model.obj).');
      return;
    }
    if (files.some((f) => f.path.toLowerCase() === clean.toLowerCase())) {
      setFileError(`A file named "${clean}" already exists.`);
      return;
    }
    const language = getLanguageFromFilename(clean);
    const nextFile: CodenFile = {
      id: createId('cfile'),
      path: clean,
      content: '',
      language,
      updatedAt: Date.now(),
    };
    onFilesChange([...files, nextFile]);
    setSelectedFileId(nextFile.id);
    setActiveTab('edit');
    setNewFileName('');
    setIsCreatingFile(false);
    setMobileFilesOpen(false);
  };

  const commitRename = (id: string) => {
    setFileError(null);
    const clean = sanitizePathClient(renameDraft);
    if (!clean) {
      setRenamingId(null);
      return;
    }
    if (files.some((f) => f.id !== id && f.path.toLowerCase() === clean.toLowerCase())) {
      setFileError(`A file named "${clean}" already exists.`);
      setRenamingId(null);
      return;
    }
    const language = getLanguageFromFilename(clean);
    onFilesChange(
      files.map((f) =>
        f.id === id ? { ...f, path: clean, language, updatedAt: Date.now() } : f
      )
    );
    setRenamingId(null);
    setRenameDraft('');
  };

  const handleDeleteFile = (id: string) => {
    const remaining = files.filter((f) => f.id !== id);
    onFilesChange(remaining);
    if (selectedFileId === id) {
      setSelectedFileId(remaining[0]?.id ?? null);
    }
  };

  const handleUpdateContent = (id: string, content: string) => {
    onFilesChange(
      files.map((f) => (f.id === id ? { ...f, content, updatedAt: Date.now() } : f))
    );
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setFileError(null);
    const updated = [...files];
    let lastAddedId: string | null = null;

    for (const file of Array.from(fileList)) {
      const { attachment, error } = await readUploadedFile(file);
      if (error) {
        setFileError(error);
        continue;
      }
      if (!attachment) continue;
      const cleanPath = sanitizePathClient(attachment.name) ?? `file-${Date.now()}`;
      const language = getLanguageFromFilename(cleanPath);
      const isBinary = Boolean(attachment.isBase64);

      const existingIdx = updated.findIndex(
        (f) => f.path.toLowerCase() === cleanPath.toLowerCase()
      );
      const entry: CodenFile = {
        id: existingIdx >= 0 ? updated[existingIdx].id : createId('cfile'),
        path: cleanPath,
        content: attachment.data,
        language,
        isBase64: isBinary,
        updatedAt: Date.now(),
      };
      if (existingIdx >= 0) {
        updated[existingIdx] = entry;
      } else {
        updated.push(entry);
      }
      lastAddedId = entry.id;
    }

    if (lastAddedId) {
      onFilesChange(updated);
      setSelectedFileId(lastAddedId);
      setMobileFilesOpen(false);
    }
  };

  const handleDownloadFile = (file: CodenFile) => {
    if (file.isBase64) {
      if (!file.content) {
        setFileError(`${file.path} has no stored binary content to download.`);
        return;
      }
      downloadBase64File(file.path.split('/').pop() || file.path, file.content);
    } else {
      downloadTextFile(file.path.split('/').pop() || file.path, file.content);
    }
  };

  const handleDownloadZip = async () => {
    if (files.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      for (const file of files) {
        if (file.isBase64) {
          if (file.content) {
            zip.file(file.path, file.content, { base64: true });
          }
        } else {
          zip.file(file.path, file.content);
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob('coden-project.zip', blob);
    } catch {
      setFileError('Could not package project ZIP.');
    } finally {
      setIsZipping(false);
    }
  };

  const handleCopy = async () => {
    if (!selectedFile || selectedFile.isBase64) return;
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsRunning(false);
  };

  useEffect(() => {
    if (conversationDisabled) {
      abortRef.current?.abort();
      abortRef.current = null;
      setIsRunning(false);
    }
  }, [conversationDisabled]);

  const runCodenPrompt = async (overridePrompt?: string) => {
    if (conversationDisabled) return;
    const trimmed = (overridePrompt ?? prompt).trim();
    if (!trimmed || isRunning) return;

    setAgentError(null);
    setFileError(null);
    setIsRunning(true);

    const controller = new AbortController();
    abortRef.current = controller;

    // Send only text-based files to the model (cap count to match server schema)
    const textFiles = files
      .filter((f) => !f.isBase64)
      .slice(0, 40)
      .map((f) => ({
        path: f.path,
        content: f.content.slice(0, 120_000),
      }));

    try {
      const res = await fetch('/api/coden', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          files: textFiles,
          model,
          effort,
          history: history.slice(-10),
          neoToAiMode,
          neoToAiSessionId,
        }),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => ({}))) as CodenApiResponse;
      if (!res.ok) {
        if (data.neoToAiExpired) {
          onNeoToAiExpired?.();
        }
        const fallbackMsg =
          res.status === 404 || res.status === 405
            ? "Coden's backend isn't running on this host."
            : 'Coden could not apply your request. Please try again.';
        setAgentError(data.error || fallbackMsg);
        return;
      }

      const ops = Array.isArray(data.operations) ? data.operations : [];
      const summary = data.summary || 'Updated workspace files.';

      if (ops.length === 0) {
        setLastChange({
          id: createId('chg'),
          prompt: trimmed,
          summary,
          created: [],
          updated: [],
          deleted: [],
          timestamp: Date.now(),
        });
        setHistory((prev) => [
          ...prev,
          { role: 'user', text: trimmed },
          { role: 'assistant', text: summary },
        ]);
        if (!overridePrompt) setPrompt('');
        return;
      }

      // Snapshot current workspace for Undo
      setUndoSnapshot(files.map((f) => ({ ...f })));

      const nextMap = new Map<string, CodenFile>(files.map((f) => [f.path.toLowerCase(), { ...f }]));
      const created: string[] = [];
      const updated: string[] = [];
      const deleted: string[] = [];
      let focusFileId: string | null = null;

      for (const op of ops) {
        const cleanPath = sanitizePathClient(op.path);
        if (!cleanPath) continue;
        const key = cleanPath.toLowerCase();

        if (op.action === 'delete') {
          if (nextMap.has(key)) {
            nextMap.delete(key);
            deleted.push(cleanPath);
          }
        } else {
          const existing = nextMap.get(key);
          const language = getLanguageFromFilename(cleanPath);
          const entry: CodenFile = {
            id: existing ? existing.id : createId('cfile'),
            path: cleanPath,
            content: op.content,
            language,
            isBase64: false,
            updatedAt: Date.now(),
          };
          nextMap.set(key, entry);
          if (existing) {
            updated.push(cleanPath);
          } else {
            created.push(cleanPath);
          }
          focusFileId = entry.id;
        }
      }

      const nextFiles = Array.from(nextMap.values());
      onFilesChange(nextFiles);

      if (focusFileId) {
        setSelectedFileId(focusFileId);
        const focused = nextFiles.find((f) => f.id === focusFileId);
        if (focused) {
          const kind = getPreviewableKind(focused.language, focused.content, focused.path);
          setActiveTab(kind ? 'preview' : 'code');
        }
      }

      setLastChange({
        id: createId('chg'),
        prompt: trimmed,
        summary,
        created,
        updated,
        deleted,
        timestamp: Date.now(),
      });
      setHistory((prev) => [
        ...prev,
        { role: 'user', text: trimmed },
        { role: 'assistant', text: summary },
      ]);
      if (!overridePrompt) setPrompt('');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAgentError('Network interruption while running Coden. Please try again.');
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsRunning(false);
    }
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    onFilesChange(undoSnapshot);
    setUndoSnapshot(null);
    setLastChange(null);
  };

  const handlePromptKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (conversationDisabled) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (prompt.trim() && !isRunning) {
        void runCodenPrompt();
      }
    }
  };

  const csvRows = useMemo(() => {
    if (previewKind !== 'csv' || !selectedFile) return [];
    const delim = selectedFile.language === 'tsv' ? '\t' : ',';
    return parseDelimitedTable(selectedFile.content, delim);
  }, [previewKind, selectedFile]);

  const formattedJson = useMemo(() => {
    if (previewKind !== 'json' || !selectedFile) return '';
    try {
      return JSON.stringify(JSON.parse(selectedFile.content), null, 2);
    } catch {
      return selectedFile.content;
    }
  }, [previewKind, selectedFile]);

  const htmlPreviewDoc = useMemo(() => {
    if (!selectedFile) return '';
    if (previewKind === 'svg') {
      return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;display:flex;align-items:center;justify-content:center;background:#ffffff;overflow:auto;padding:24px;box-sizing:border-box}svg{max-width:100%;max-height:100%;height:auto}</style></head><body>${selectedFile.content}</body></html>`;
    }
    return selectedFile.content;
  }, [previewKind, selectedFile]);

  const fileTreeContent = (
    <div className="flex flex-col h-full w-[240px] bg-[#EBF1FA] dark:bg-[#0E1729] border-r border-[#C8D8EE] dark:border-[#223863] select-none">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-[#C8D8EE] dark:border-[#223863]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
          <span className="text-[12.5px] font-semibold text-[#0F1B33] dark:text-[#E1EBFF] truncate">
            Files
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[#5E759D] dark:text-[#7492C5]">
            {files.length}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsCreatingFile(true);
              setFileError(null);
            }}
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#3B527D] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] transition-colors"
            aria-label="New file"
            title="New file"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#3B527D] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] transition-colors"
            aria-label="Upload file"
            title="Upload file"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadZip()}
            disabled={files.length === 0 || isZipping}
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#3B527D] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] disabled:opacity-40 transition-colors"
            aria-label="Download project ZIP"
            title="Download project (.zip)"
          >
            <FolderArchive className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMobileFilesOpen(false)}
            className="md:hidden inline-flex items-center justify-center w-7 h-7 rounded-md text-[#3B527D] dark:text-[#7F9FD4] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057]"
            aria-label="Close files"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <input
        ref={uploadInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Inline new file form */}
      {isCreatingFile && (
        <form onSubmit={handleCreateFile} className="px-2.5 pt-2.5 pb-1">
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFFFFF] dark:bg-[#182848] border border-[#1D4ED8] dark:border-[#3B82F6]">
            <input
              ref={newFileInputRef}
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsCreatingFile(false);
                  setNewFileName('');
                }
              }}
              placeholder="model.obj, app.ts…"
              aria-label="New file path"
              className="flex-1 min-w-0 bg-transparent text-[12.5px] font-mono text-[#0F1B33] dark:text-[#E1EBFF] placeholder:text-[#6B82A9] outline-none"
            />
            <button
              type="submit"
              className="p-0.5 text-[#1D4ED8] dark:text-[#60A5FA]"
              aria-label="Create file"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreatingFile(false);
                setNewFileName('');
              }}
              className="p-0.5 text-[#4D658F] dark:text-[#7F9FD4]"
              aria-label="Cancel new file"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      )}

      {fileError && (
        <div className="mx-2.5 mt-2 px-2.5 py-2 rounded-lg bg-[#FDF3F2] dark:bg-[#2A1918] border border-[#F2C7C3] dark:border-[#5C2A27] text-[11.5px] text-[#9E2118] dark:text-[#F4938A] flex items-start justify-between gap-1.5">
          <span className="leading-snug">{fileError}</span>
          <button
            type="button"
            onClick={() => setFileError(null)}
            className="shrink-0 opacity-80 hover:opacity-100"
            aria-label="Dismiss error"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <ul className="flex-1 min-h-0 overflow-y-auto px-2 py-2 space-y-0.5">
        {sortedFiles.length === 0 ? (
          <li className="px-2.5 py-6 text-center text-[12px] text-[#5E759D] dark:text-[#7492C5]">
            No files yet. Create, upload, or ask Coden below.
          </li>
        ) : (
          sortedFiles.map((file) => {
            const active = selectedFile?.id === file.id;
            const isRenaming = renamingId === file.id;
            const Icon = getFileIcon(file);

            return (
              <li key={file.id} className="group relative">
                {isRenaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitRename(file.id);
                    }}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFFFFF] dark:bg-[#182848] border border-[#1D4ED8] dark:border-[#3B82F6]"
                  >
                    <input
                      ref={renameInputRef}
                      type="text"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={() => commitRename(file.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setRenamingId(null);
                      }}
                      className="flex-1 min-w-0 bg-transparent text-[12.5px] font-mono text-[#0F1B33] dark:text-[#E1EBFF] outline-none"
                    />
                  </form>
                ) : (
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFileId(file.id);
                        setMobileFilesOpen(false);
                      }}
                      className={`w-full flex items-center gap-2 pl-2 pr-14 py-1.5 rounded-lg text-left text-[12.5px] font-mono transition-colors ${
                        active
                          ? 'bg-[#C5D6EE] dark:bg-[#20355E] text-[#0B1220] dark:text-[#EEF4FF] font-medium'
                          : 'text-[#2F4670] dark:text-[#9AB6E4] hover:bg-[#D5E2F4] dark:hover:bg-[#182848]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active
                            ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                            : 'text-[#5E759D] dark:text-[#7492C5]'
                        }`}
                      />
                      <span className="truncate">{file.path}</span>
                    </button>

                    <div
                      className={`absolute right-1 flex items-center gap-0.5 transition-opacity ${
                        active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setRenameDraft(file.path);
                          setRenamingId(file.id);
                        }}
                        aria-label={`Rename ${file.path}`}
                        title="Rename"
                        className="inline-flex items-center justify-center w-6 h-6 rounded text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#AEC5E4] dark:hover:bg-[#304D87]"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFile(file.id)}
                        aria-label={`Delete ${file.path}`}
                        title="Delete"
                        className="inline-flex items-center justify-center w-6 h-6 rounded text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#B42318] dark:hover:text-[#F07D73] hover:bg-[#FEECEB] dark:hover:bg-[#3A2221]"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })
        )}
      </ul>
    </div>
  );

  if (showHero) {
    const iconColor = darkMode ? 'rgba(154, 182, 228, 0.28)' : 'rgba(77, 101, 143, 0.32)';
    return (
      <div
        className={`relative flex-1 min-h-0 flex flex-col items-center justify-center px-6 py-10 overflow-hidden animate-neo-view-in ${
          darkMode ? 'bg-[#0B1220] text-[#EEF4FF]' : 'bg-[#F0F5FC] text-[#0F1B33]'
        }`}
      >
        {/* Soft ambient sapphire glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none rounded-full animate-neo-halo"
          style={{
            position: 'absolute',
            width: 320,
            height: 320,
            background: darkMode ? 'rgba(37, 99, 235, 0.16)' : 'rgba(37, 99, 235, 0.10)',
            filter: 'blur(90px)',
          }}
        />

        {/* Centered mascot stage with drifting faint coding icons */}
        <div
          className="relative flex items-center justify-center mb-5 select-none"
          style={{ width: 300, height: 156 }}
        >
          <Code2
            aria-hidden="true"
            size={28}
            strokeWidth={1.6}
            color={iconColor}
            className="animate-coden-float"
            style={{ position: 'absolute', left: 10, top: 28, animationDelay: '0ms' }}
          />
          <Share2
            aria-hidden="true"
            size={26}
            strokeWidth={1.6}
            color={iconColor}
            className="animate-coden-float"
            style={{ position: 'absolute', left: 72, top: 0, animationDelay: '700ms' }}
          />
          <Braces
            aria-hidden="true"
            size={26}
            strokeWidth={1.6}
            color={iconColor}
            className="animate-coden-float"
            style={{ position: 'absolute', left: 42, bottom: 8, animationDelay: '1400ms' }}
          />
          <Terminal
            aria-hidden="true"
            size={26}
            strokeWidth={1.6}
            color={iconColor}
            className="animate-coden-float"
            style={{ position: 'absolute', right: 64, top: 4, animationDelay: '450ms' }}
          />
          <GitBranch
            aria-hidden="true"
            size={26}
            strokeWidth={1.6}
            color={iconColor}
            className="animate-coden-float"
            style={{ position: 'absolute', right: 8, top: 32, animationDelay: '1100ms' }}
          />
          <Smartphone
            aria-hidden="true"
            size={25}
            strokeWidth={1.6}
            color={iconColor}
            className="animate-coden-float"
            style={{ position: 'absolute', right: 44, bottom: 10, animationDelay: '1800ms' }}
          />

          <PixelNMascot size="lg" darkMode={darkMode} />
        </div>

        <h2
          className={`relative z-10 text-[24px] font-semibold tracking-[-0.025em] text-center animate-neo-fade-up ${
            darkMode ? 'text-[#EEF4FF]' : 'text-[#0F1B33]'
          }`}
          style={{ animationDelay: '80ms' }}
        >
          Build with Coden
        </h2>
        <p
          className={`relative z-10 mt-3 max-w-[330px] text-[15px] leading-[1.55] text-center animate-neo-fade-up ${
            darkMode ? 'text-[#9AB6E4]' : 'text-[#4D658F]'
          }`}
          style={{ animationDelay: '160ms' }}
        >
          Neo works with you directly in your files to add features, fix bugs, and explain code.
        </p>

        <button
          type="button"
          onClick={() => setShowHero(false)}
          className="relative z-10 mt-7 inline-flex items-center justify-center px-7 py-3 rounded-full text-[15px] font-semibold shadow-lg hover:scale-[1.03] active:scale-[0.97] transition-all duration-200 animate-neo-fade-up"
          style={{
            backgroundColor: darkMode ? '#EEF4FF' : '#0F1B33',
            color: darkMode ? '#0B1220' : '#FFFFFF',
            animationDelay: '240ms',
          }}
        >
          {files.length > 0 ? `Open Coden (${files.length})` : 'Start building'}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 min-h-0 min-w-0 w-full overflow-hidden border-t border-[#C8D8EE] dark:border-[#223863] animate-neo-fade-up">
      {/* Desktop file tree */}
      <div className="hidden md:flex h-full shrink-0">{fileTreeContent}</div>

      {/* Mobile file tree drawer */}
      {mobileFilesOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45 animate-neo-backdrop-in"
            onClick={() => setMobileFilesOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{fileTreeContent}</div>
        </div>
      )}

      {/* Main editor / preview + bottom prompt bar */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#FFFFFF] dark:bg-[#0B1220]">
        {/* File toolbar */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-[#C8D8EE] dark:border-[#20355E] bg-[#F4F8FE] dark:bg-[#0F192D] shrink-0 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowHero(true)}
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#3B527D] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D7E3F4] dark:hover:bg-[#1D3057] transition-colors shrink-0"
              aria-label="Back to Coden overview"
              title="Coden overview"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileFilesOpen(true)}
              className="md:hidden inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[12px] font-medium text-[#2F4670] dark:text-[#A6BFEA] bg-[#D7E3F4] dark:bg-[#1D3057] shrink-0"
              aria-label="Open files"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Files</span>
            </button>

            {selectedFile ? (
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[13px] font-mono font-medium text-[#0F1B33] dark:text-[#E1EBFF] truncate">
                  {selectedFile.path}
                </span>
                <span className="hidden sm:inline text-[11.5px] text-[#5E759D] dark:text-[#7492C5] whitespace-nowrap">
                  {getLanguageLabel(selectedFile.language)}
                </span>
              </div>
            ) : (
              <span className="text-[13px] text-[#5E759D] dark:text-[#7492C5]">
                No file selected
              </span>
            )}
          </div>

          {selectedFile && (
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Segmented mode switcher */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#D7E3F4] dark:bg-[#1C2F54]">
                {canPreview && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                      activeTab === 'preview'
                        ? 'bg-[#FFFFFF] dark:bg-[#0E1729] text-[#0F1B33] dark:text-[#E9F1FF] shadow-xs'
                        : 'text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
                    }`}
                  >
                    {is3D ? (
                      <Box className="w-3.5 h-3.5" />
                    ) : previewKind === 'csv' ? (
                      <Table2 className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">{is3D ? '3D' : 'Preview'}</span>
                  </button>
                )}

                {!selectedFile.isBase64 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveTab('code')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                        activeTab === 'code'
                          ? 'bg-[#FFFFFF] dark:bg-[#0E1729] text-[#0F1B33] dark:text-[#E9F1FF] shadow-xs'
                          : 'text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
                      }`}
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('edit')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                        activeTab === 'edit'
                          ? 'bg-[#FFFFFF] dark:bg-[#0E1729] text-[#0F1B33] dark:text-[#E9F1FF] shadow-xs'
                          : 'text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                  </>
                )}
              </div>

              {!selectedFile.isBase64 && (
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="hidden sm:inline-flex items-center justify-center w-7 h-7 rounded-md text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D7E3F4] dark:hover:bg-[#20355E] transition-colors"
                  aria-label="Copy file content"
                  title="Copy"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#1D6B4A] dark:text-[#6EC59C]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDownloadFile(selectedFile)}
                className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D7E3F4] dark:hover:bg-[#20355E] transition-colors"
                aria-label="Download file"
                title="Download file"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Workspace body */}
        <div className="flex-1 min-h-0 overflow-hidden relative">
          {!selectedFile ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center">
              <PixelNMascot size="md" fast={isRunning} darkMode={darkMode} className="mb-3" />
              <p className="text-[14.5px] font-medium text-[#0F1B33] dark:text-[#E1EBFF]">
                {isRunning ? 'Coden is building…' : 'Your Coden workspace is ready'}
              </p>
              <p className="text-[13px] text-[#4D658F] dark:text-[#7896C9] mt-1 max-w-sm">
                Create or upload files, or ask Coden below to build an app, script, dataset, or 3D model.
              </p>
            </div>
          ) : selectedFile.isBase64 && !is3D ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center">
              <FileIcon className="w-10 h-10 text-[#4D658F] dark:text-[#7492C5] mb-3" />
              <p className="text-[14px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] font-mono">
                {selectedFile.path}
              </p>
              <p className="text-[12.5px] text-[#4D658F] dark:text-[#7896C9] mt-1">
                Binary file · {formatFileSize(Math.round((selectedFile.content.length * 3) / 4))}
              </p>
              {selectedFile.content && (
                <button
                  type="button"
                  onClick={() => handleDownloadFile(selectedFile)}
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-[#1D4ED8] dark:bg-[#3B82F6] text-white hover:opacity-90 transition-opacity"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download file</span>
                </button>
              )}
            </div>
          ) : activeTab === 'preview' && is3D && previewKind ? (
            <div className="h-full w-full">
              <ModelPreview3D
                filename={selectedFile.path}
                format={previewKind as '3d-obj' | '3d-stl' | '3d-ply' | '3d-gltf' | '3d-glb'}
                data={selectedFile.content}
                isBase64={selectedFile.isBase64}
                darkMode={darkMode}
              />
            </div>
          ) : activeTab === 'preview' && (previewKind === 'html' || previewKind === 'svg') ? (
            <iframe
              key={`${selectedFile.id}_${selectedFile.updatedAt}`}
              title={`Preview of ${selectedFile.path}`}
              srcDoc={htmlPreviewDoc}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              className="w-full h-full border-0 bg-white"
            />
          ) : activeTab === 'preview' && previewKind === 'markdown' ? (
            <div className="h-full overflow-y-auto px-5 py-5">
              <div className="max-w-[720px] mx-auto">
                <MarkdownRenderer
                  content={selectedFile.content}
                  messageId={`coden_${selectedFile.id}`}
                />
              </div>
            </div>
          ) : activeTab === 'preview' && previewKind === 'csv' ? (
            <div className="h-full overflow-auto p-4">
              {csvRows.length === 0 ? (
                <p className="text-[13px] text-[#4D658F] dark:text-[#7896C9]">
                  Empty table file.
                </p>
              ) : (
                <table className="w-full border-collapse text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[#ADC4E3] dark:border-[#304D87] bg-[#EBF1FA] dark:bg-[#14223D]">
                      {csvRows[0].map((cell, i) => (
                        <th
                          key={i}
                          className="px-3 py-2 font-semibold text-[#0F1B33] dark:text-[#E1EBFF] whitespace-nowrap"
                        >
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvRows.slice(1).map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="border-b border-[#DAE5F5] dark:border-[#1D3057] hover:bg-[#F4F8FE] dark:hover:bg-[#121E36]"
                      >
                        {csvRows[0].map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3 py-1.5 text-[#263B63] dark:text-[#B1C8F0] whitespace-nowrap font-mono tabular-nums"
                          >
                            {row[cIdx] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : activeTab === 'preview' && previewKind === 'json' ? (
            <div className="h-full overflow-y-auto p-4">
              <CodeBlock language="json" code={formattedJson} />
            </div>
          ) : activeTab === 'edit' && !selectedFile.isBase64 ? (
            <textarea
              value={selectedFile.content}
              onChange={(e) => handleUpdateContent(selectedFile.id, e.target.value)}
              spellCheck={false}
              aria-label={`Edit ${selectedFile.path}`}
              className="w-full h-full resize-none bg-[#FFFFFF] dark:bg-[#0B1220] text-[#0F1B33] dark:text-[#E1EBFF] font-mono text-[13px] leading-[1.65] p-4 outline-none"
            />
          ) : (
            <div className="h-full overflow-y-auto p-4">
              <CodeBlock language={selectedFile.language} code={selectedFile.content} />
            </div>
          )}
        </div>

        {/* Last change summary bar with Undo */}
        {(lastChange || agentError) && (
          <div className="px-3 sm:px-4 pt-2 shrink-0">
            {agentError ? (
              <div className="flex items-start gap-2 rounded-xl border border-[#F2C7C3] dark:border-[#5C2A27] bg-[#FDF3F2] dark:bg-[#2A1918] px-3 py-2 text-[12.5px] text-[#9E2118] dark:text-[#F4938A] animate-neo-msg-in">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="flex-1 min-w-0">{agentError}</span>
                <button
                  type="button"
                  onClick={() => setAgentError(null)}
                  className="shrink-0 opacity-80 hover:opacity-100"
                  aria-label="Dismiss error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              lastChange && (
                <div className="flex items-start justify-between gap-3 rounded-xl border border-[#C4D5EC] dark:border-[#274173] bg-[#EFF4FC] dark:bg-[#13203A] px-3.5 py-2.5 text-[12.5px] animate-neo-msg-in">
                  <div className="min-w-0 flex-1">
                    <p className="text-[#0F1B33] dark:text-[#E1EBFF] leading-snug">
                      {lastChange.summary}
                    </p>
                    {(lastChange.created.length > 0 ||
                      lastChange.updated.length > 0 ||
                      lastChange.deleted.length > 0) && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 font-mono text-[11px]">
                        {lastChange.created.map((p) => (
                          <span
                            key={`c_${p}`}
                            className="inline-flex items-center gap-0.5 text-[#1D6B4A] dark:text-[#6EC59C]"
                          >
                            <Plus className="w-3 h-3" />
                            {p}
                          </span>
                        ))}
                        {lastChange.updated.map((p) => (
                          <span
                            key={`u_${p}`}
                            className="inline-flex items-center gap-0.5 text-[#1D4ED8] dark:text-[#60A5FA]"
                          >
                            <Pencil className="w-2.5 h-2.5" />
                            {p}
                          </span>
                        ))}
                        {lastChange.deleted.map((p) => (
                          <span
                            key={`d_${p}`}
                            className="inline-flex items-center gap-0.5 text-[#B42318] dark:text-[#F07D73]"
                          >
                            <Minus className="w-3 h-3" />
                            {p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {undoSnapshot && (
                      <button
                        type="button"
                        onClick={handleUndo}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium text-[#2F4670] dark:text-[#A6BFEA] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D7E3F4] dark:hover:bg-[#253D6C] transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Undo</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setLastChange(null)}
                      aria-label="Dismiss summary"
                      className="p-1 text-[#5E759D] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* Bottom Coden prompt composer */}
        <div className="shrink-0 px-3 sm:px-4 pt-2 pb-3 bg-[#FFFFFF] dark:bg-[#0B1220] border-t border-transparent">
          {conversationDisabled ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#C8D8EE] dark:border-[#274173] bg-[#F4F8FE] dark:bg-[#152340] px-4 py-3 text-[13px] font-medium text-[#5E759D] dark:text-[#89A9DC]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Lock className="w-4 h-4 shrink-0" />
                <span>{disabledNotice}</span>
              </div>
              {onRefreshNeoToAi && (
                <button
                  type="button"
                  onClick={onRefreshNeoToAi}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-[12px] font-semibold transition-colors shrink-0 active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh (5:00)</span>
                </button>
              )}
            </div>
          ) : (
          <>
          {history.length === 0 && !isRunning && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {CODEN_STARTERS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => void runCodenPrompt(s.prompt)}
                  className="px-2.5 py-1 rounded-lg border border-[#C8D8EE] dark:border-[#274173] bg-[#F0F5FC] dark:bg-[#13203A] text-[12px] text-[#2F4670] dark:text-[#A6BFEA] hover:border-[#1D4ED8]/40 dark:hover:border-[#3B82F6]/50 hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-[#B8CCE8] dark:border-[#2D4980] bg-[#F4F8FE] dark:bg-[#152340] focus-within:border-[#8BA9D6] dark:focus-within:border-[#476BB0] transition-colors overflow-hidden">
            {isRunning && (
              <div className="h-[2px] w-full bg-[#D3E0F2] dark:bg-[#253D6C] overflow-hidden">
                <div className="h-full w-1/2 bg-[#1D4ED8] dark:bg-[#3B82F6] animate-[neo-shimmer_1.4s_linear_infinite]" />
              </div>
            )}

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handlePromptKeyDown}
              rows={2}
              placeholder="Ask Coden to create, edit, refactor, or generate any file (HTML, Python, CSV, .obj 3D models…)"
              aria-label="Prompt Coden"
              className="w-full resize-none bg-transparent px-3.5 pt-3 pb-1.5 text-[14px] leading-[1.5] text-[#0F1B33] dark:text-[#E1EBFF] placeholder:text-[#6B82A9] dark:placeholder:text-[#5F7CAE] outline-none max-h-[160px]"
            />

            <div className="flex items-center justify-between gap-2 px-2.5 pb-2 pt-0.5 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <select
                  value={model}
                  onChange={(e) => onModelChange(e.target.value as NeoModelId)}
                  aria-label="Coden model"
                  className="bg-transparent hover:bg-[#DAE5F5] dark:hover:bg-[#223863] rounded-lg px-2 py-1 text-[12px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] outline-none cursor-pointer"
                >
                  {NEO_MODELS.map((m) => (
                    <option key={m.id} value={m.id} className="bg-white dark:bg-[#182848]">
                      {m.shortName}
                    </option>
                  ))}
                </select>

                <select
                  value={effort}
                  onChange={(e) => onEffortChange(e.target.value as EffortLevel)}
                  aria-label="Coden effort"
                  className="bg-transparent hover:bg-[#DAE5F5] dark:hover:bg-[#223863] rounded-lg px-2 py-1 text-[12px] font-medium text-[#4D658F] dark:text-[#89A9DC] outline-none cursor-pointer"
                >
                  {EFFORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-white dark:bg-[#182848]">
                      {opt.label}
                    </option>
                  ))}
                </select>

                {isRunning && (
                  <span className="inline-flex items-center gap-1.5 text-[12px] neo-shimmer-text font-medium ml-1">
                    <PixelNMascot size="sm" fast darkMode={darkMode} />
                    <span className="hidden sm:inline">Editing workspace…</span>
                  </span>
                )}
              </div>

              {isRunning ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0F1B33] dark:bg-[#E1EBFF] text-[#FFFFFF] dark:text-[#0B1220] hover:opacity-85 transition-all active:scale-95 shrink-0"
                  aria-label="Stop Coden"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void runCodenPrompt()}
                  disabled={!prompt.trim()}
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-all active:scale-95 shrink-0 ${
                    prompt.trim()
                      ? 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] text-[#FFFFFF] shadow-xs'
                      : 'bg-[#D3E0F2] dark:bg-[#243B69] text-[#7D93B8] dark:text-[#6080B5]'
                  }`}
                  aria-label="Run Coden"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.25]" />
                </button>
              )}
            </div>
          </div>
          </>
          )}
        </div>
      </div>
    </div>
  );
}
