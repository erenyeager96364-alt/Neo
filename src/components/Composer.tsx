import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import {
  ArrowUp,
  Box,
  Check,
  File as FileIcon,
  FileCode2,
  Globe,
  Image as ImageIcon,
  Lock,
  Mic,
  Paperclip,
  Plus,
  RefreshCw,
  Square,
  X,
} from 'lucide-react';
import {
  EFFORT_OPTIONS,
  MODE_OPTIONS,
  NEO_MODELS,
  type Attachment,
  type EffortLevel,
  type NeoMode,
  type NeoModelId,
} from '../types/chat';
import { readUploadedFile } from '../utils/fileRead';
import { formatFileSize } from '../utils/storage';

const MAX_ATTACHMENTS = 8;

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  attachments: Attachment[];
  onAttachmentsChange: (attachments: Attachment[]) => void;
  model: NeoModelId;
  onModelChange: (model: NeoModelId) => void;
  mode: NeoMode;
  onModeChange: (mode: NeoMode) => void;
  effort: EffortLevel;
  onEffortChange: (level: EffortLevel) => void;
  webSearch?: boolean;
  onWebSearchChange?: (enabled: boolean) => void;
  imageMode?: boolean;
  onImageModeChange?: (enabled: boolean) => void;
  isStreaming: boolean;
  onSubmit: () => void;
  onStop: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  menuPlacement?: 'top' | 'bottom';
  disabled?: boolean;
  disabledNotice?: string;
  disabledActionLabel?: string;
  onDisabledAction?: () => void;
}

function EffortBars({ level, active = false }: { level: number; active?: boolean }) {
  return (
    <span aria-hidden="true" className="inline-flex items-end gap-[2px] h-3">
      {[1, 2, 3, 4, 5].map((bar) => {
        const filled = bar <= level;
        const heights = ['h-1', 'h-1.5', 'h-2', 'h-2.5', 'h-3'];
        return (
          <span
            key={bar}
            className={`w-[2.5px] rounded-[1px] ${heights[bar - 1]} transition-colors ${
              filled
                ? active
                  ? 'bg-[#1D4ED8] dark:bg-[#60A5FA]'
                  : 'bg-[#2F4670] dark:bg-[#A6BFEA]'
                : 'bg-[#A9C0E0] dark:bg-[#3B5C9C]'
            }`}
          />
        );
      })}
    </span>
  );
}

export function Composer({
  value,
  onChange,
  attachments,
  onAttachmentsChange,
  model,
  onModelChange,
  mode,
  onModeChange,
  effort,
  onEffortChange,
  webSearch = false,
  onWebSearchChange,
  imageMode = false,
  onImageModeChange,
  isStreaming,
  onSubmit,
  onStop,
  placeholder = 'Chat with Neo',
  autoFocus = false,
  menuPlacement = 'top',
  disabled = false,
  disabledNotice = 'Neo to AI · 5-minute limit reached. Conversation disabled.',
  disabledActionLabel,
  onDisabledAction,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const valueRef = useRef(value);

  const [isDragging, setIsDragging] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMultiline, setIsMultiline] = useState(false);

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const scrollH = el.scrollHeight;
    const next = Math.min(Math.max(scrollH, 40), 160);
    el.style.height = `${next}px`;
    setIsMultiline(value.includes('\n') || scrollH > 46);
  }, [value]);

  useEffect(() => {
    if (autoFocus) {
      textareaRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const close = () => setMenuOpen(false);
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!disabled) return;
    setMenuOpen(false);
    setIsDragging(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, [disabled]);

  const toggleVoiceInput = () => {
    if (disabled) return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = navigator.language || 'en-US';
      recognition.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result?.isFinal && result[0]?.transcript) {
            finalTranscript += result[0].transcript;
          }
        }
        const trimmed = finalTranscript.trim();
        if (trimmed) {
          const current = valueRef.current.trim();
          onChange(current ? `${current} ${trimmed}` : trimmed);
          textareaRef.current?.focus();
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
      };
      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };
      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const processFiles = async (fileList: FileList | File[]) => {
    if (disabled) return;
    setAttachError(null);
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const remainingSlots = MAX_ATTACHMENTS - attachments.length;
    if (remainingSlots <= 0) {
      setAttachError(`You can attach up to ${MAX_ATTACHMENTS} files per message.`);
      return;
    }

    const nextItems: Attachment[] = [];

    for (const file of files.slice(0, remainingSlots)) {
      const { attachment, error } = await readUploadedFile(file);
      if (error) {
        setAttachError(error);
        continue;
      }
      if (attachment) {
        nextItems.push(attachment);
      }
    }

    if (nextItems.length > 0) {
      onAttachmentsChange([...attachments, ...nextItems]);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (disabled) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && (value.trim() || attachments.length > 0)) {
        onSubmit();
      }
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (disabled) return;
    const items = e.clipboardData?.files;
    if (items && items.length > 0) {
      e.preventDefault();
      void processFiles(items);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      void processFiles(e.dataTransfer.files);
    }
  };

  const canSend = value.trim().length > 0 || attachments.length > 0;
  const expandedShape = isMultiline || attachments.length > 0;

  const baseModel = NEO_MODELS.find((m) => m.id === model) ?? NEO_MODELS[0];
  const currentModel =
    mode === 'omnix' ? { ...baseModel, name: 'NEO Omnix', shortName: 'Omnix' } : baseModel;
  const currentEffort = EFFORT_OPTIONS.find((e) => e.id === effort) ?? EFFORT_OPTIONS[0];

  const menuContent = (
    <>
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2 sm:px-3.5 sm:pt-3">
        <span className="text-[12px] font-medium text-[#5E759D] dark:text-[#7F9FD4]">
          Chat options
        </span>
        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          className="sm:hidden inline-flex items-center justify-center w-8 h-8 rounded-full text-[#4D658F] dark:text-[#7F9FD4] hover:bg-[#E1EAF7] dark:hover:bg-[#274173]"
          aria-label="Close menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick actions: attach & web search */}
      <div className="px-2 pb-2 space-y-1">
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            fileInputRef.current?.click();
          }}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[13.5px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E6EEF9] dark:hover:bg-[#20355E] transition-colors"
        >
          <Paperclip className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
          <div className="min-w-0">
            <div>Attach any file</div>
            <div className="text-[11.5px] font-normal text-[#5E759D] dark:text-[#7F9FD4]">
              Code, images, 3D models, docs, or data
            </div>
          </div>
        </button>

        {onWebSearchChange && (
          <button
            type="button"
            onClick={() => onWebSearchChange(!webSearch)}
            aria-pressed={webSearch}
            className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left text-[13.5px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E6EEF9] dark:hover:bg-[#20355E] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Globe
                className={`w-4 h-4 shrink-0 ${
                  webSearch
                    ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                    : 'text-[#5E759D] dark:text-[#7F9FD4]'
                }`}
              />
              <div className="min-w-0">
                <div>Web browsing</div>
                <div className="text-[11.5px] font-normal text-[#5E759D] dark:text-[#7F9FD4]">
                  {webSearch ? 'Always search live web' : 'Auto-search when needed'}
                </div>
              </div>
            </div>
            <span
              className={`relative inline-flex w-9 h-5 items-center rounded-full transition-colors shrink-0 ${
                webSearch
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
                  : 'bg-[#C8D8EE] dark:bg-[#274173]'
              }`}
            >
              <span
                className={`inline-block w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform ${
                  webSearch ? 'translate-x-[18px]' : 'translate-x-[3px]'
                }`}
              />
            </span>
          </button>
        )}

        {onImageModeChange && (
          <button
            type="button"
            onClick={() => {
              const next = !imageMode;
              onImageModeChange(next);
              if (next) setMenuOpen(false);
            }}
            aria-pressed={imageMode}
            className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left text-[13.5px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E6EEF9] dark:hover:bg-[#20355E] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <ImageIcon
                className={`w-4 h-4 shrink-0 ${
                  imageMode
                    ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                    : 'text-[#5E759D] dark:text-[#7F9FD4]'
                }`}
              />
              <div className="min-w-0">
                <div>Create image</div>
                <div className="text-[11.5px] font-normal text-[#5E759D] dark:text-[#7F9FD4]">
                  {imageMode ? 'Active — describe what to draw' : 'Free image generation · FLUX.1'}
                </div>
              </div>
            </div>
            <span
              className={`relative inline-flex w-9 h-5 items-center rounded-full transition-colors shrink-0 ${
                imageMode
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
                  : 'bg-[#C8D8EE] dark:bg-[#274173]'
              }`}
            >
              <span
                className={`inline-block w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform ${
                  imageMode ? 'translate-x-[18px]' : 'translate-x-[3px]'
                }`}
              />
            </span>
          </button>
        )}
      </div>

      {/* Model Family */}
      <div className="border-t border-[#DAE5F5] dark:border-[#243B69] py-2">
        <div className="px-4 sm:px-3.5 pb-1 text-[11.5px] font-medium text-[#5E759D] dark:text-[#7492C5]">
          Neo Model
        </div>
        {NEO_MODELS.map((item) => {
          const active = mode !== 'omnix' && item.id === model;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onModelChange(item.id);
                if (mode === 'omnix') onModeChange('general');
              }}
              className={`w-full text-left px-4 py-2 sm:px-3.5 transition-colors flex items-center justify-between gap-3 ${
                active
                  ? 'bg-[#DCE9FF] dark:bg-[#183268]'
                  : 'hover:bg-[#E6EEF9] dark:hover:bg-[#20355E]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span
                    className={`text-[13.5px] font-semibold ${
                      active
                        ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                        : 'text-[#0F1B33] dark:text-[#E1EBFF]'
                    }`}
                  >
                    {item.name}
                  </span>
                  <span className="text-[11px] text-[#5E759D] dark:text-[#7F9FD4] tabular-nums">
                    {item.tier} · {item.contextWindowLabel}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#4D658F] dark:text-[#7F9FD4] leading-snug">
                  {item.description}
                </p>
              </div>
              {active && (
                <Check className="w-4 h-4 text-[#1D4ED8] dark:text-[#93C5FD] shrink-0" />
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onModeChange('omnix')}
          className={`w-full text-left px-4 py-2 sm:px-3.5 transition-colors flex items-center justify-between gap-3 border-t border-[#DAE5F5]/60 dark:border-[#243B69]/70 ${
            mode === 'omnix'
              ? 'bg-[#DCE9FF] dark:bg-[#183268]'
              : 'hover:bg-[#E6EEF9] dark:hover:bg-[#20355E]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Box
                className={`w-3.5 h-3.5 shrink-0 ${
                  mode === 'omnix'
                    ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                    : 'text-[#4D658F] dark:text-[#7F9FD4]'
                }`}
              />
              <span
                className={`text-[13.5px] font-semibold ${
                  mode === 'omnix'
                    ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                    : 'text-[#0F1B33] dark:text-[#E1EBFF]'
                }`}
              >
                NEO Omnix
              </span>
              <span className="text-[11px] text-[#5E759D] dark:text-[#7F9FD4]">
                3D Modeling · Dedicated
              </span>
            </div>
            <p className="text-[11.5px] text-[#4D658F] dark:text-[#7F9FD4] leading-snug">
              Clean .obj/.stl/.ply geometry, CAD topology, and animated Three.js scenes.
            </p>
          </div>
          {mode === 'omnix' && (
            <Check className="w-4 h-4 text-[#1D4ED8] dark:text-[#93C5FD] shrink-0" />
          )}
        </button>
      </div>

      {/* Focus */}
      <div className="border-t border-[#DAE5F5] dark:border-[#243B69] px-4 py-2.5 sm:px-3.5">
        <div className="text-[11.5px] font-medium text-[#5E759D] dark:text-[#7492C5] mb-1.5">
          Focus
        </div>
        <div className="flex flex-wrap gap-1 p-1 rounded-2xl bg-[#DCE6F5] dark:bg-[#1C2F54]">
          {MODE_OPTIONS.map((opt) => {
            const active = opt.id === mode;
            const isOmnix = opt.id === 'omnix';
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onModeChange(opt.id)}
                title={opt.description}
                className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11.5px] font-medium rounded-xl transition-all duration-150 whitespace-nowrap ${
                  isOmnix ? 'flex-auto' : 'flex-1'
                } ${
                  active
                    ? 'bg-[#FFFFFF] dark:bg-[#13203A] text-[#1D4ED8] dark:text-[#EEF4FF] shadow-xs'
                    : 'text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF]'
                }`}
              >
                {isOmnix && <Box className="w-3 h-3 shrink-0" />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Effort Level */}
      <div className="border-t border-[#DAE5F5] dark:border-[#243B69] px-4 py-2.5 sm:px-3.5">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11.5px] font-medium text-[#5E759D] dark:text-[#7492C5]">
            Effort
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#4D658F] dark:text-[#89A9DC]">
            <EffortBars level={currentEffort.bars} active />
            <span>{currentEffort.label}</span>
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1 p-0.5 rounded-full bg-[#DCE6F5] dark:bg-[#1C2F54]">
          {EFFORT_OPTIONS.map((opt) => {
            const active = opt.id === effort;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onEffortChange(opt.id)}
                title={opt.description}
                className={`py-1.5 text-[11px] font-medium rounded-full transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FFFFFF] dark:bg-[#13203A] text-[#1D4ED8] dark:text-[#EEF4FF] shadow-xs'
                    : 'text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const desktopPopoverPos =
    menuPlacement === 'bottom'
      ? 'top-full mt-2.5 animate-neo-pop-down'
      : 'bottom-full mb-2.5 animate-neo-pop-up';

  return (
    <div className="w-full min-w-0">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void processFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={(e) => e.stopPropagation()}
        className={`relative border bg-[#FFFFFF] dark:bg-[#13203A] transition-all duration-300 shadow-[0_8px_28px_rgba(15,27,51,0.08)] dark:shadow-[0_10px_34px_rgba(0,0,0,0.45)] animate-neo-composer-float ${
          expandedShape ? 'rounded-3xl' : 'rounded-full'
        } ${
          isDragging
            ? 'border-[#1D4ED8] dark:border-[#3B82F6] ring-4 ring-[#1D4ED8]/20 dark:ring-[#3B82F6]/30 scale-[1.015]'
            : 'border-[#C8D8EE] dark:border-[#274173] focus-within:border-[#60A5FA] dark:focus-within:border-[#4B79CE] focus-within:shadow-[0_12px_36px_rgba(29,78,216,0.14)] dark:focus-within:shadow-[0_12px_38px_rgba(59,130,246,0.2)]'
        }`}
      >
        {/* Attachment previews above the input bar */}
        {!disabled && attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3.5 pt-3 pb-1">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="group relative flex items-center gap-2 rounded-xl border border-[#C8D8EE] dark:border-[#2D4980] bg-[#EDF3FC] dark:bg-[#1E3259] pr-2 overflow-hidden max-w-[210px] animate-neo-msg-in"
              >
                {att.type === 'image' && att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="w-10 h-10 object-cover shrink-0"
                  />
                ) : att.type === 'model3d' ? (
                  <div className="w-10 h-10 flex items-center justify-center bg-[#D4E4FF] dark:bg-[#183268] text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                    <Box className="w-4 h-4" />
                  </div>
                ) : att.type === 'binary' ? (
                  <div className="w-10 h-10 flex items-center justify-center bg-[#D7E3F4] dark:bg-[#2A457A] text-[#4D658F] dark:text-[#89A9DC] shrink-0">
                    <FileIcon className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-10 h-10 flex items-center justify-center bg-[#D7E3F4] dark:bg-[#2A457A] text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                    <FileCode2 className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0 py-0.5">
                  <div className="text-[12px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] truncate">
                    {att.name}
                  </div>
                  <div className="text-[10.5px] font-mono tabular-nums text-[#4D658F] dark:text-[#7F9FD4] truncate">
                    {att.type === 'model3d'
                      ? `3D · ${formatFileSize(att.size)}`
                      : formatFileSize(att.size)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAttachmentsChange(attachments.filter((item) => item.id !== att.id))
                  }
                  aria-label={`Remove ${att.name}`}
                  className="ml-auto inline-flex items-center justify-center w-5 h-5 rounded-full text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D0DEF1] dark:hover:bg-[#3B5C9C] transition-colors shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Active image mode strip */}
        {imageMode && !disabled && onImageModeChange && (
          <div className="flex items-center justify-between gap-2 px-4 pt-2.5 pb-0.5 text-[12px] text-[#1D4ED8] dark:text-[#93C5FD]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Create image · FLUX.1</span>
            </span>
            <button
              type="button"
              onClick={() => onImageModeChange(false)}
              className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:bg-[#DCE9FF] dark:hover:bg-[#1C3360] text-[#4D658F] dark:text-[#7F9FD4] transition-colors"
              aria-label="Turn off image generation"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main pill input row */}
        {disabled ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3 text-[13.5px] font-medium text-[#5E759D] dark:text-[#89A9DC] select-none"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Lock className="w-4 h-4 shrink-0 text-[#4D658F] dark:text-[#7F9FD4]" />
              <span className="truncate">{disabledNotice}</span>
            </span>
            {onDisabledAction && (
              <button
                type="button"
                onClick={onDisabledAction}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{disabledActionLabel || 'Refresh'}</span>
              </button>
            )}
          </div>
        ) : (
        <div
          className={`flex gap-1.5 px-2 py-2 ${
            isMultiline ? 'items-end' : 'items-center'
          }`}
        >
          {/* Left circular + options button */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-label={`Chat options (${currentModel.shortName}, ${currentEffort.label}${webSearch ? ', Web on' : ''}${imageMode ? ', Image mode' : ''})`}
            title={`${currentModel.name} · ${currentEffort.label}${webSearch ? ' · Web on' : ''}${imageMode ? ' · Image mode' : ''}`}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 transition-all duration-150 active:scale-95 ${
              menuOpen
                ? 'bg-[#DCE9FF] dark:bg-[#20355E] text-[#1D4ED8] dark:text-[#93C5FD]'
                : webSearch || imageMode
                  ? 'bg-[#E6F0FF] dark:bg-[#183268] text-[#1D4ED8] dark:text-[#93C5FD] border border-[#93C5FD]/50 dark:border-[#3B82F6]/50'
                  : 'bg-[#EDF3FC] dark:bg-[#1C2F54] text-[#263B63] dark:text-[#C5D8F7] hover:bg-[#DCE9FF] dark:hover:bg-[#253D6C]'
            }`}
          >
            <Plus
              className={`w-[19px] h-[19px] transition-transform duration-150 ${
                menuOpen ? 'rotate-45' : ''
              }`}
            />
          </button>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            rows={1}
            placeholder={isListening ? 'Listening…' : placeholder}
            aria-label="Chat with Neo"
            className="flex-1 min-w-0 resize-none bg-transparent px-2 py-2 text-[15.5px] leading-[1.45] text-[#0F1B33] dark:text-[#EEF4FF] placeholder:text-[#6B82A9] dark:placeholder:text-[#708EC2] outline-none max-h-[160px]"
          />

          {/* Right action buttons: Mic + Send/Stop */}
          <div className="flex items-center gap-1.5 shrink-0">
            {speechSupported && !isStreaming && (
              <div className="relative shrink-0">
                {isListening && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#3B82F6] animate-neo-ripple"
                  />
                )}
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  aria-label={isListening ? 'Stop voice input' : 'Voice input'}
                  title={isListening ? 'Listening… tap to stop' : 'Speak to type'}
                  className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 active:scale-90 ${
                    isListening
                      ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6] scale-105'
                      : 'bg-[#EDF3FC] dark:bg-[#1C2F54] text-[#263B63] dark:text-[#C5D8F7] hover:bg-[#DCE9FF] dark:hover:bg-[#253D6C] hover:scale-105'
                  }`}
                >
                  {isListening ? (
                    <span className="inline-flex items-center gap-[2.5px] h-4" aria-hidden="true">
                      <span className="w-[2.5px] h-full rounded-full bg-white animate-neo-wave [animation-delay:-0.25s]" />
                      <span className="w-[2.5px] h-full rounded-full bg-white animate-neo-wave [animation-delay:-0.12s]" />
                      <span className="w-[2.5px] h-full rounded-full bg-white animate-neo-wave" />
                    </span>
                  ) : (
                    <Mic className="w-[18px] h-[18px]" />
                  )}
                </button>
              </div>
            )}

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#0F1B33] dark:bg-[#EEF4FF] text-[#FFFFFF] dark:text-[#0B1220] hover:scale-105 transition-all active:scale-90 shrink-0"
                aria-label="Stop generating"
                title="Stop generating"
              >
                <Square className="w-3.5 h-3.5 fill-current animate-neo-icon-pop" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSubmit}
                disabled={!canSend}
                className={`group/send inline-flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 active:scale-90 shrink-0 ${
                  canSend
                    ? 'bg-[#0F1B33] hover:bg-[#1D4ED8] dark:bg-[#EEF4FF] dark:hover:bg-[#60A5FA] text-[#FFFFFF] dark:text-[#0B1220] shadow-xs hover:scale-105 hover:shadow-[0_4px_16px_rgba(29,78,216,0.35)]'
                    : 'bg-[#DCE6F5] dark:bg-[#20355E] text-[#7D93B8] dark:text-[#6686BA]'
                }`}
                aria-label="Send message"
                title="Send message"
              >
                <ArrowUp className="w-[19px] h-[19px] stroke-[2.25] transition-transform duration-200 group-hover/send:-translate-y-0.5" />
              </button>
            )}
          </div>
        </div>
        )}

        {/* Desktop popover menu */}
        {menuOpen && (
          <div
            className={`hidden sm:block absolute left-0 z-40 w-[340px] max-w-[calc(100vw-32px)] max-h-[min(520px,calc(100dvh-160px))] overflow-y-auto rounded-2xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] shadow-2xl ${desktopPopoverPos}`}
          >
            {menuContent}
          </div>
        )}
      </div>

      {/* Mobile bottom sheet overlay */}
      {menuOpen && (
        <div
          className="sm:hidden fixed inset-0 z-50 flex items-end justify-center"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px] animate-neo-backdrop-in"
            aria-hidden="true"
          />
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-h-[84dvh] overflow-y-auto rounded-t-3xl border-t border-[#BED1EB] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] shadow-2xl pb-[max(env(safe-area-inset-bottom),16px)] animate-neo-sheet-up"
          >
            <div className="flex justify-center pt-2.5 pb-1">
              <div className="w-9 h-1 rounded-full bg-[#A9C0E0] dark:bg-[#3B5C9C]" />
            </div>
            {menuContent}
          </div>
        </div>
      )}

      {attachError && (
        <div className="flex items-center justify-between gap-2 mt-2 px-3 text-[12px] text-[#B42318] dark:text-[#F07D73] animate-neo-msg-in">
          <span>{attachError}</span>
          <button
            type="button"
            onClick={() => setAttachError(null)}
            className="underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
