import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  File as FileIcon,
  FileCode2,
  Globe,
  Image as ImageIcon,
  Info,
  Maximize2,
  Pencil,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EFFORT_OPTIONS,
  NEO_MODELS,
  type CodeArtifact,
  type Message,
} from '../types/chat';
import { getPreviewableKind } from '../utils/artifacts';
import { formatFileSize, getDomainFromUrl, sanitizeUrl } from '../utils/storage';
import { MarkdownRenderer } from './MarkdownRenderer';
import { NeoMark } from './NeoMark';

interface MessageItemProps {
  message: Message;
  isStreaming?: boolean;
  isLastAssistant?: boolean;
  isSpeaking?: boolean;
  onRegenerate?: () => void;
  onEditUserMessage?: (messageId: string, newText: string) => void;
  onFeedback?: (messageId: string, feedback: 'up' | 'down' | null) => void;
  onToggleSpeak?: () => void;
  onOpenArtifact?: (artifact: CodeArtifact) => void;
}

export function MessageItem({
  message,
  isStreaming = false,
  isLastAssistant = false,
  isSpeaking = false,
  onRegenerate,
  onEditUserMessage,
  onFeedback,
  onToggleSpeak,
  onOpenArtifact,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.text);
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (message.role === 'user') {
    return (
      <div className="group flex flex-col items-end w-full animate-neo-msg-user-in">
        {isEditing ? (
          <div className="w-full max-w-[85%] rounded-2xl border border-[#1D4ED8] dark:border-[#3B82F6] bg-[#FFFFFF] dark:bg-[#162542] p-3">
            <textarea
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              rows={Math.min(Math.max(editDraft.split('\n').length, 2), 10)}
              className="w-full resize-none bg-transparent text-[15px] leading-[1.55] text-[#0F1B33] dark:text-[#E1EBFF] outline-none"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditDraft(message.text);
                  setIsEditing(false);
                }}
                className="px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#2F4670] dark:text-[#9EB9E6] hover:bg-[#E1EAF7] dark:hover:bg-[#243B69] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const trimmed = editDraft.trim();
                  if (trimmed && onEditUserMessage) {
                    onEditUserMessage(message.id, trimmed);
                  }
                  setIsEditing(false);
                }}
                disabled={!editDraft.trim()}
                className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#1D4ED8] dark:bg-[#3B82F6] text-[#FFFFFF] hover:bg-[#1E40AF] dark:hover:bg-[#60A5FA] disabled:opacity-50 transition-colors"
              >
                Save & resend
              </button>
            </div>
          </div>
        ) : (
          <>
            {message.attachments && message.attachments.length > 0 && (
              <div className="flex flex-wrap justify-end gap-2 mb-2 max-w-[85%]">
                {message.attachments.map((att) => {
                  if (att.type === 'image' && att.previewUrl) {
                    return (
                      <div
                        key={att.id}
                        className="overflow-hidden rounded-xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#162542]"
                      >
                        <img
                          src={att.previewUrl}
                          alt={att.name}
                          className="max-w-[220px] max-h-[180px] object-cover block"
                        />
                      </div>
                    );
                  }
                  if (att.type === 'model3d') {
                    const ext = att.name.split('.').pop()?.toLowerCase() ?? 'obj';
                    const canOpen = Boolean(att.data && onOpenArtifact);
                    return (
                      <button
                        key={att.id}
                        type="button"
                        disabled={!canOpen}
                        onClick={() => {
                          if (!onOpenArtifact || !att.data) return;
                          onOpenArtifact({
                            id: `${message.id}_att_${att.id}`,
                            messageId: message.id,
                            language: ext,
                            title: att.name,
                            filename: att.name,
                            code: att.data,
                            previewable: getPreviewableKind(ext, att.data, att.name),
                            isBase64: att.isBase64,
                          });
                        }}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-colors ${
                          canOpen
                            ? 'border-[#A3C2FA] dark:border-[#2C56A8] bg-[#DDEAFF] dark:bg-[#142B59] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] cursor-pointer'
                            : 'border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#162542] opacity-80'
                        }`}
                      >
                        <Box className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] truncate max-w-[180px]">
                            {att.name}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[#1D4ED8] dark:text-[#93C5FD]">
                            {canOpen ? `Inspect 3D · ${formatFileSize(att.size)}` : `3D · ${formatFileSize(att.size)}`}
                          </div>
                        </div>
                      </button>
                    );
                  }
                  if (att.type === 'binary') {
                    return (
                      <div
                        key={att.id}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#162542]"
                      >
                        <FileIcon className="w-4 h-4 text-[#4D658F] dark:text-[#7F9FD4] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] truncate max-w-[180px]">
                            {att.name}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[#4D658F] dark:text-[#7F9FD4]">
                            {formatFileSize(att.size)}
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={att.id}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#162542]"
                    >
                      <FileCode2 className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] truncate max-w-[180px]">
                          {att.name}
                        </div>
                        {att.lineCount && (
                          <div className="text-[11px] font-mono tabular-nums text-[#4D658F] dark:text-[#7F9FD4]">
                            {att.lineCount} lines
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {message.text.trim() && (
              <div className="max-w-[85%] rounded-2xl bg-[#DFEAFA] dark:bg-[#1C2F54] px-4 py-3 text-[15px] leading-[1.6] text-[#0F1B33] dark:text-[#E1EBFF] whitespace-pre-wrap break-words">
                {message.text}
              </div>
            )}

            {onEditUserMessage && (
              <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#4D658F] dark:text-[#7492C5] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-colors"
                  aria-label="Copy prompt"
                  title="Copy"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#1D6B4A] dark:text-[#6EC59C]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditDraft(message.text);
                    setIsEditing(true);
                  }}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#4D658F] dark:text-[#7492C5] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-colors"
                  aria-label="Edit message"
                  title="Edit"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // Assistant (Neo) response
  const isWaitingForFirstToken = isStreaming && !message.text && !message.thought && !message.error;
  const modelMeta =
    message.mode === 'omnix'
      ? { name: 'NEO Omnix' }
      : message.model
        ? NEO_MODELS.find((m) => m.id === message.model)
        : undefined;
  const effortMeta = message.effort
    ? EFFORT_OPTIONS.find((e) => e.id === message.effort)
    : undefined;
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);
  const waitingLabel = message.isGeneratingImage
    ? 'Creating image…'
    : message.webUsed
      ? 'Searching the web…'
      : message.model === 'onyx'
        ? 'Responding…'
        : message.model === 'argo'
          ? 'Deep reasoning…'
          : 'Reasoning…';

  const validSources = (message.sources ?? []).filter(
    (src) => sanitizeUrl(src.url) !== '#'
  );

  return (
    <div className="group flex items-start gap-3.5 w-full animate-neo-msg-ai-in">
      <div className={`relative shrink-0 mt-0.5 ${isStreaming ? 'animate-neo-float' : ''}`}>
        {isStreaming && (
          <div
            aria-hidden="true"
            className="absolute -inset-1.5 rounded-full bg-[#3B82F6]/25 blur-md animate-neo-halo"
          />
        )}
        <NeoMark className="relative w-7 h-7" />
      </div>

      <div className="flex-1 min-w-0">
        {/* Optional collapsible reasoning block (only when real server thought deltas arrive) */}
        {message.thought && message.thought.trim().length > 0 && (
          <div className="mb-3 rounded-xl border border-[#C8D8EE] dark:border-[#274173] bg-[#E5EDF8]/80 dark:bg-[#13203A] overflow-hidden">
            <button
              type="button"
              onClick={() => setThoughtOpen((prev) => !prev)}
              className="w-full flex items-center gap-2 px-3 py-2 text-left text-[12.5px] font-medium text-[#3B527D] dark:text-[#89A9DC] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] transition-colors"
              aria-expanded={thoughtOpen}
            >
              {thoughtOpen ? (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Reasoning</span>
            </button>
            {thoughtOpen && (
              <div className="px-3.5 pb-3 pt-1 text-[13px] leading-[1.6] text-[#3B527D] dark:text-[#89A9DC] whitespace-pre-wrap border-t border-[#CEDCF0] dark:border-[#20355E] animate-neo-slide-down">
                {message.thought}
              </div>
            )}
          </div>
        )}

        {/* Animated equalizer wave while waiting for first token */}
        {isWaitingForFirstToken && (
          <div className="flex items-center gap-3 py-2 text-[14px] animate-neo-fade-up">
            <span className="inline-flex items-center gap-[3px] h-4" aria-hidden="true">
              <span className="w-[3px] h-full rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA] animate-neo-wave [animation-delay:-0.36s]" />
              <span className="w-[3px] h-full rounded-full bg-[#2563EB] dark:bg-[#93C5FD] animate-neo-wave [animation-delay:-0.24s]" />
              <span className="w-[3px] h-full rounded-full bg-[#3B82F6] dark:bg-[#60A5FA] animate-neo-wave [animation-delay:-0.12s]" />
              <span className="w-[3px] h-full rounded-full bg-[#60A5FA] dark:bg-[#3B82F6] animate-neo-wave" />
            </span>
            <span className="neo-shimmer-text font-medium">{waitingLabel}</span>
          </div>
        )}

        {/* Subtle notice (e.g., web search quota fallback) */}
        {message.notice && (
          <div className="mb-2.5 flex items-start gap-2 text-[12.5px] text-[#4D658F] dark:text-[#7F9FD4] animate-neo-fade-up">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#6B82A9] dark:text-[#6683B5]" />
            <span>{message.notice}</span>
          </div>
        )}

        {/* Rendered assistant markdown */}
        {message.text && (
          <MarkdownRenderer
            content={message.text}
            messageId={message.id}
            onOpenArtifact={onOpenArtifact}
            isStreaming={isStreaming}
          />
        )}

        {/* Image generation loading skeleton */}
        {message.isGeneratingImage && !message.generatedImage && !message.error && (
          <div className="mt-2 w-full max-w-[360px] aspect-square rounded-2xl border border-[#C8D8EE] dark:border-[#243B69] bg-[#E5EDF8]/80 dark:bg-[#13203A] flex flex-col items-center justify-center gap-3 animate-pulse">
            <ImageIcon className="w-7 h-7 text-[#4D658F] dark:text-[#60A5FA]" />
            <span className="text-[12.5px] font-medium text-[#4D658F] dark:text-[#89A9DC]">
              Generating image with FLUX.1…
            </span>
          </div>
        )}

        {/* Rendered generated image */}
        {message.generatedImage && (
          <div className="mt-2 w-full max-w-[440px] rounded-2xl border border-[#C8D8EE] dark:border-[#243B69] bg-[#FFFFFF] dark:bg-[#13203A] overflow-hidden animate-neo-card-pop">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group/img relative block w-full overflow-hidden bg-[#E5EDF8] dark:bg-[#0D1628]"
              aria-label="Open generated image full size"
            >
              <img
                src={message.generatedImage.dataUrl}
                alt={message.generatedImage.prompt}
                className="w-full h-auto max-h-[520px] object-cover transition-transform duration-300 group-hover/img:scale-[1.015]"
              />
              <span className="absolute right-2.5 top-2.5 inline-flex items-center justify-center w-8 h-8 rounded-full bg-black/55 text-white opacity-90 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity backdrop-blur-xs">
                <Maximize2 className="w-3.5 h-3.5" />
              </span>
            </button>
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-[#DAE5F5] dark:border-[#20355E]">
              <p className="text-[12px] text-[#4D658F] dark:text-[#89A9DC] truncate">
                {message.generatedImage.prompt}
              </p>
              <a
                href={message.generatedImage.dataUrl}
                download={`neo-image-${message.generatedImage.createdAt}.${
                  message.generatedImage.mimeType.includes('png')
                    ? 'png'
                    : message.generatedImage.mimeType.includes('webp')
                      ? 'webp'
                      : 'jpg'
                }`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#DCE9FF] dark:hover:bg-[#1C3360] transition-colors shrink-0 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </div>
          </div>
        )}

        {/* Real error state */}
        {message.error && (
          <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-[#F2C7C3] dark:border-[#5C2A27] bg-[#FDF3F2] dark:bg-[#2A1918] px-3.5 py-3 text-[13.5px] text-[#9E2118] dark:text-[#F4938A]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p>{message.error}</p>
              {onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium underline underline-offset-2 hover:no-underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Try again</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Message action bar */}
        {!isStreaming && (message.text || message.generatedImage || validSources.length > 0) && (
          <>
            <div
              className={`flex items-center flex-wrap gap-1 mt-2 transition-opacity ${
                isLastAssistant || validSources.length > 0 || message.generatedImage || sourcesOpen
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
              }`}
            >
              {message.text && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] text-[#4D658F] dark:text-[#7492C5] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-colors"
                  aria-label="Copy response"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1D6B4A] dark:text-[#6EC59C] animate-neo-icon-pop" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}

              {message.text && onToggleSpeak && (
                <button
                  type="button"
                  onClick={onToggleSpeak}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] transition-colors ${
                    isSpeaking
                      ? 'bg-[#DCE9FF] dark:bg-[#183268] text-[#1D4ED8] dark:text-[#93C5FD] font-medium'
                      : 'text-[#4D658F] dark:text-[#7492C5] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54]'
                  }`}
                  aria-label={isSpeaking ? 'Stop speaking response' : 'Read response aloud'}
                  title={isSpeaking ? 'Stop speaking' : 'Listen'}
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </>
                  )}
                </button>
              )}

              {onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="group/regen inline-flex items-center justify-center w-7 h-7 rounded-md text-[#4D658F] dark:text-[#7492C5] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-all active:scale-90"
                  aria-label="Regenerate response"
                  title="Regenerate"
                >
                  <RotateCcw className="w-3.5 h-3.5 transition-transform duration-300 group-hover/regen:-rotate-180" />
                </button>
              )}

              {onFeedback && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onFeedback(message.id, message.feedback === 'up' ? null : 'up')
                    }
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-md transition-all active:scale-90 ${
                      message.feedback === 'up'
                        ? 'text-[#1D4ED8] dark:text-[#60A5FA] bg-[#DCE9FF] dark:bg-[#183268] animate-neo-icon-pop'
                        : 'text-[#4D658F] dark:text-[#7492C5] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54]'
                    }`}
                    aria-label="Helpful response"
                    title="Good response"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onFeedback(message.id, message.feedback === 'down' ? null : 'down')
                    }
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-md transition-all active:scale-90 ${
                      message.feedback === 'down'
                        ? 'text-[#B42318] dark:text-[#F07D73] bg-[#FEECEB] dark:bg-[#3A2221] animate-neo-icon-pop'
                        : 'text-[#4D658F] dark:text-[#7492C5] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54]'
                    }`}
                    aria-label="Needs improvement"
                    title="Needs improvement"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {validSources.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSourcesOpen((prev) => !prev)}
                  aria-expanded={sourcesOpen}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    sourcesOpen
                      ? 'bg-[#DCE9FF] dark:bg-[#183268] text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'text-[#263B63] dark:text-[#A9C2ED] bg-[#E5EDF8] dark:bg-[#162542] hover:bg-[#DCE9FF] dark:hover:bg-[#1C2F54] hover:text-[#1D4ED8] dark:hover:text-[#EEF4FF]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span>Sources</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-75">
                    {validSources.length}
                  </span>
                </button>
              )}

              {message.generatedImage ? (
                <span className="ml-auto inline-flex items-center gap-1 text-[11.5px] text-[#637BA4] dark:text-[#5D79AA] whitespace-nowrap">
                  <ImageIcon className="w-3 h-3 opacity-75" />
                  <span>FLUX.1 Schnell · Image</span>
                </span>
              ) : modelMeta ? (
                <span className="ml-auto inline-flex items-center gap-1 text-[11.5px] text-[#637BA4] dark:text-[#5D79AA] whitespace-nowrap">
                  {message.webUsed && <Globe className="w-3 h-3 opacity-75" />}
                  <span>
                    {modelMeta.name}
                    {effortMeta ? ` · ${effortMeta.label}` : ''}
                    {message.webUsed ? ' · Web' : ''}
                  </span>
                </span>
              ) : null}
            </div>

            {sourcesOpen && validSources.length > 0 && (
              <div className="mt-2.5 rounded-2xl border border-[#C8D8EE] dark:border-[#243B69] bg-[#FFFFFF] dark:bg-[#13203A] p-2.5 space-y-1 animate-neo-slide-down">
                {validSources.map((src, idx) => {
                  const safeHref = sanitizeUrl(src.url);
                  const domain = getDomainFromUrl(src.url);
                  return (
                    <a
                      key={`${src.url}_${idx}`}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer"
                      style={{ animationDelay: `${Math.min(idx * 40, 240)}ms` }}
                      className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#EDF3FC] dark:hover:bg-[#1C2F54] hover:translate-x-0.5 transition-all duration-200 group/src animate-neo-fade-up"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] truncate">
                          {src.title || domain}
                        </div>
                        <div className="text-[11.5px] text-[#5E759D] dark:text-[#7F9FD4] truncate">
                          {domain}
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#5E759D] dark:text-[#7F9FD4] group-hover/src:text-[#1D4ED8] dark:group-hover/src:text-[#60A5FA] group-hover/src:translate-x-0.5 group-hover/src:-translate-y-0.5 transition-transform" />
                    </a>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Fullscreen image lightbox */}
      {lightboxOpen && message.generatedImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-neo-backdrop-in"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Generated image preview"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
            aria-label="Close image preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={message.generatedImage.dataUrl}
            alt={message.generatedImage.prompt}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88dvh] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
