import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Box,
  Check,
  Compass,
  PenLine,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import {
  NEO_MODELS,
  type EffortLevel,
  type NeoMode,
  type NeoModelId,
} from '../types/chat';
import { pickNeoGreeting, type GreetingPayload } from '../utils/greetings';
import { NeoMark } from './NeoMark';

interface QuickActionConfig {
  prompt?: string;
  model?: NeoModelId;
  mode?: NeoMode;
  effort?: EffortLevel;
}

interface WelcomeScreenProps {
  userName?: string;
  isIncognito?: boolean;
  projectName?: string;
  neoToAiActive?: boolean;
  neoToAiExpired?: boolean;
  model?: NeoModelId;
  mode?: NeoMode;
  onSelectModel?: (model: NeoModelId) => void;
  onSelectMode?: (mode: NeoMode) => void;
  onRefreshNeoToAi?: () => void;
  onOpenCoden?: () => void;
  onQuickAction?: (action: QuickActionConfig) => void;
}

export function WelcomeScreen({
  userName,
  isIncognito = false,
  projectName,
  neoToAiActive = false,
  neoToAiExpired = false,
  model = 'onyx',
  mode = 'general',
  onSelectModel,
  onSelectMode,
  onRefreshNeoToAi,
  onOpenCoden,
  onQuickAction,
}: WelcomeScreenProps) {
  const [greeting, setGreeting] = useState<GreetingPayload>(() =>
    pickNeoGreeting({ userName, isIncognito, projectName, mode })
  );
  const [shuffleKey, setShuffleKey] = useState(0);
  const [spinning, setSpinning] = useState(false);

  // Refresh greeting when core context shifts (name, incognito, project, or Omnix toggle)
  useEffect(() => {
    setGreeting(
      pickNeoGreeting({ userName, isIncognito, projectName, mode })
    );
    setShuffleKey((k) => k + 1);
  }, [userName, isIncognito, projectName, mode]);

  const handleShuffle = () => {
    setSpinning(true);
    setGreeting((prev) =>
      pickNeoGreeting({
        userName,
        isIncognito,
        projectName,
        mode,
        forceNew: true,
        previousText: prev.fullText,
      })
    );
    setShuffleKey((k) => k + 1);
    window.setTimeout(() => setSpinning(false), 380);
  };

  if (neoToAiActive) {
    return (
      <div className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col px-6 py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 neo-draft-grid opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[14%] left-1/2 -translate-x-1/2 w-[500px] h-[340px] max-w-[120vw] rounded-full bg-[#3B82F6]/10 dark:bg-[#2563EB]/16 blur-[100px] animate-neo-aurora-1"
        />

        <div className="relative z-10 w-full max-w-[600px] mx-auto my-auto flex flex-col pb-32">
          <div className="flex items-center justify-between gap-3 mb-5 animate-neo-fade-up">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF]/80 dark:bg-[#13203A]/85 flex items-center justify-center shrink-0">
                <NeoMark className="w-6 h-6" />
              </div>
              <div className="text-[12.5px] font-medium text-[#5E759D] dark:text-[#89A9DC] truncate">
                {neoToAiExpired
                  ? 'Session closed · 5-minute limit reached'
                  : 'Peer AI session · 5-minute window'}
              </div>
            </div>
            {onRefreshNeoToAi && (
              <button
                type="button"
                onClick={onRefreshNeoToAi}
                aria-label="Refresh Neo to AI session"
                title="Refresh 5-minute session"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF]/80 dark:bg-[#13203A]/85 text-[12px] font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#DCE9FF] dark:hover:bg-[#1C3360] transition-colors shrink-0 active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            )}
          </div>

          <h1 className="text-[clamp(2rem,5vw,3rem)] font-semibold tracking-[-0.03em] text-[#0F1B33] dark:text-[#EEF4FF] leading-[1.08] text-balance animate-neo-word-reveal [animation-delay:80ms]">
            Neo to AI
          </h1>

          <p className="mt-2.5 text-[14px] text-[#4D658F] dark:text-[#89A9DC] animate-neo-fade-up [animation-delay:150ms]">
            {neoToAiExpired
              ? 'Conversation disabled after 5-minute limit. Refresh to start a new 5-minute window.'
              : 'Choose which Neo model to speak with during this session.'}
          </p>

          {neoToAiExpired && onRefreshNeoToAi && (
            <div className="mt-5 animate-neo-fade-up [animation-delay:200ms]">
              <button
                type="button"
                onClick={onRefreshNeoToAi}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-[13.5px] font-semibold transition-colors active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Refresh Neo to AI (5:00)</span>
              </button>
            </div>
          )}

          {!neoToAiExpired && (
            <div
              role="radiogroup"
              aria-label="Choose a Neo model for this Neo to AI session"
              className="mt-6 grid grid-cols-2 gap-2.5 text-left animate-neo-fade-up [animation-delay:210ms]"
            >
              {NEO_MODELS.map((item) => {
                const selected = model === item.id && mode !== 'omnix';
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-neo-model={item.id}
                    onClick={() => {
                      onSelectModel?.(item.id);
                      if (mode === 'omnix') onSelectMode?.('general');
                    }}
                    className={`p-3.5 rounded-2xl border transition-all duration-200 ${
                      selected
                        ? 'border-[#1D4ED8] dark:border-[#60A5FA] bg-[#DCE9FF] dark:bg-[#183268]'
                        : 'border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF]/80 dark:bg-[#13203A]/85 hover:bg-[#E6EEF9] dark:hover:bg-[#1C2F54]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[13.5px] font-semibold ${
                          selected
                            ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                            : 'text-[#0F1B33] dark:text-[#EEF4FF]'
                        }`}
                      >
                        {item.name}
                      </span>
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#93C5FD] shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#5E759D] dark:text-[#89A9DC] line-clamp-1 tabular-nums">
                      {item.tier} · {item.contextWindowLabel}
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                role="radio"
                aria-checked={mode === 'omnix'}
                data-neo-model="omnix"
                onClick={() => onSelectMode?.('omnix')}
                className={`p-3.5 rounded-2xl border transition-all duration-200 ${
                  mode === 'omnix'
                    ? 'border-[#1D4ED8] dark:border-[#60A5FA] bg-[#DCE9FF] dark:bg-[#183268]'
                    : 'border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF]/80 dark:bg-[#13203A]/85 hover:bg-[#E6EEF9] dark:hover:bg-[#1C2F54]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[13.5px] font-semibold ${
                      mode === 'omnix'
                        ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                        : 'text-[#0F1B33] dark:text-[#EEF4FF]'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5 shrink-0" />
                    <span>NEO Omnix</span>
                  </span>
                  {mode === 'omnix' && (
                    <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#93C5FD] shrink-0" />
                  )}
                </div>
                <p className="mt-1 text-[11.5px] text-[#5E759D] dark:text-[#89A9DC] line-clamp-1">
                  3D Modeling · .obj / .stl / Three.js
                </p>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const quickActions = [
    {
      id: 'coden',
      title: 'Build in Coden',
      meta: 'Code workspace',
      description: 'Multi-file editing with live preview.',
      icon: Terminal,
      active: false,
      onClick: () => onOpenCoden?.(),
    },
    {
      id: 'omnix',
      title: 'NEO Omnix',
      meta: '3D modeling',
      description: 'Generate .obj meshes or Three.js scenes.',
      icon: Box,
      active: mode === 'omnix',
      onClick: () =>
        onQuickAction?.({
          mode: 'omnix',
          prompt: mode === 'omnix' ? undefined : '',
        }),
    },
    {
      id: 'argo',
      title: 'Deep reasoning',
      meta: 'NEO Argo',
      description: 'High-effort analysis for hard problems.',
      icon: Compass,
      active: mode !== 'omnix' && model === 'argo',
      onClick: () =>
        onQuickAction?.({
          model: 'argo',
          mode: 'solver',
          effort: 'high',
        }),
    },
    {
      id: 'writer',
      title: 'Draft & refine',
      meta: 'Writer mode',
      description: 'Tighten prose, scripts, and structured docs.',
      icon: PenLine,
      active: mode === 'writer',
      onClick: () =>
        onQuickAction?.({
          mode: 'writer',
        }),
    },
  ];

  return (
    <div className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col px-5 sm:px-8 py-6 sm:py-10">
      {/* Subtle Neo architectural drafting grid + ambient sapphire glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 neo-draft-grid"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[6%] -left-[8%] w-[480px] h-[340px] max-w-[110vw] rounded-full bg-[#3B82F6]/10 dark:bg-[#2563EB]/16 blur-[110px] animate-neo-aurora-1"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[20%] right-[-6%] w-[360px] h-[300px] max-w-[100vw] rounded-full bg-[#60A5FA]/10 dark:bg-[#1D4ED8]/14 blur-[100px] animate-neo-aurora-2"
      />

      <div className="relative z-10 w-full max-w-[820px] mx-auto my-auto flex flex-col text-left pb-36 pt-2">
        {/* Top editorial lockup: compact emblem + quiet context metadata + shuffle button */}
        <div className="flex items-center justify-between gap-4 mb-6 sm:mb-7 animate-neo-fade-up">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border border-[#C8D8EE] dark:border-[#243B69] bg-[#FFFFFF]/85 dark:bg-[#111D35]/90 flex items-center justify-center shrink-0 transition-transform duration-200 hover:scale-[1.04]">
              <NeoMark className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF] leading-tight truncate">
                Neo
              </div>
              <div className="text-[12px] text-[#5E759D] dark:text-[#7F9FD4] leading-tight mt-0.5 truncate tabular-nums">
                {greeting.contextLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            aria-label="Show another greeting"
            title="Show another greeting"
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-xl text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#1D4ED8] dark:hover:text-[#93C5FD] hover:bg-[#DCE9FF]/70 dark:hover:bg-[#183268]/60 transition-colors shrink-0"
          >
            <RefreshCw
              className={`w-4 h-4 transition-transform duration-300 ${
                spinning ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {/* Left-aligned Neo display greeting (distinct geometric sans hierarchy) */}
        <div key={shuffleKey} className="max-w-[680px]">
          <h1
            aria-label={greeting.fullText}
            className="text-[clamp(2rem,5.4vw,3.4rem)] font-semibold tracking-[-0.035em] text-[#0F1B33] dark:text-[#F1F6FF] leading-[1.07] text-balance animate-neo-word-reveal"
          >
            <span>{greeting.lead}</span>
            {greeting.accent && (
              <span className="text-[#1D4ED8] dark:text-[#60A5FA]">
                {greeting.accent}
              </span>
            )}
            {greeting.trail && <span>{greeting.trail}</span>}
          </h1>

          <p className="mt-3.5 text-[14.5px] sm:text-[15.5px] text-[#4D658F] dark:text-[#89A9DC] leading-relaxed max-w-[54ch] animate-neo-fade-up [animation-delay:90ms]">
            {greeting.subtitle}
          </p>
        </div>

        {/* Hairline divider separating greeting from tactile workspace launchpad */}
        <div
          aria-hidden="true"
          className="mt-8 sm:mt-10 mb-5 h-px w-full bg-[#C8D8EE]/80 dark:bg-[#22365E]"
        />

        {/* Workspace launchpad — 2x2 mobile, 4-across desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 animate-neo-fade-up [animation-delay:160ms]">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`group text-left p-4 rounded-2xl border transition-all duration-200 min-h-[104px] flex flex-col justify-between hover:-translate-y-0.5 active:scale-[0.985] ${
                  item.active
                    ? 'border-[#1D4ED8]/70 dark:border-[#60A5FA]/70 bg-[#DCE9FF]/75 dark:bg-[#162C5B]/85'
                    : 'border-[#C8D8EE]/90 dark:border-[#22365E] bg-[#FFFFFF]/70 dark:bg-[#101C33]/75 hover:border-[#8BA9D6] dark:hover:border-[#3E63A6] hover:bg-[#FFFFFF]/95 dark:hover:bg-[#152544]/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.active
                        ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                        : 'text-[#4D658F] dark:text-[#7F9FD4] group-hover:text-[#1D4ED8] dark:group-hover:text-[#93C5FD]'
                    }`}
                  />
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#8BA3C7] dark:text-[#4D6B9F] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                </div>

                <div className="mt-4">
                  <div className="text-[13.5px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF] leading-snug whitespace-nowrap truncate">
                    {item.title}
                  </div>
                  <div className="text-[11.5px] text-[#5E759D] dark:text-[#7F9FD4] leading-snug mt-0.5 line-clamp-2">
                    {item.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
