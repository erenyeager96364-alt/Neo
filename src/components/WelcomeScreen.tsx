import { Box, Check } from 'lucide-react';
import { NEO_MODELS, type NeoMode, type NeoModelId } from '../types/chat';
import { getGreeting } from '../utils/storage';
import { NeoMark } from './NeoMark';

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
}: WelcomeScreenProps) {
  const heading = neoToAiActive ? 'Neo to AI' : getGreeting(userName);

  return (
    <div className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col px-6 py-8">
      {/* Subtle drifting sapphire atmospheric light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[12%] left-1/2 -translate-x-1/2 w-[520px] h-[360px] max-w-[120vw] rounded-full bg-[#3B82F6]/10 dark:bg-[#2563EB]/16 blur-[100px] animate-neo-aurora-1"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[22%] left-[25%] w-[320px] h-[320px] max-w-[90vw] rounded-full bg-[#60A5FA]/10 dark:bg-[#1D4ED8]/14 blur-[95px] animate-neo-aurora-2"
      />

      <div className="relative z-10 w-full max-w-[640px] mx-auto my-auto flex flex-col items-center text-center pb-32">
        {/* Levitating emblem with breathing halo and slow orbital ring */}
        <div className="relative flex items-center justify-center w-28 h-28 sm:w-32 sm:h-32 mb-5 animate-neo-card-pop">
          <div
            aria-hidden="true"
            className="absolute inset-1 rounded-full bg-[#1D4ED8]/12 dark:bg-[#3B82F6]/20 blur-2xl animate-neo-halo"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-[#1D4ED8]/15 dark:border-[#60A5FA]/18 border-t-[#1D4ED8]/55 dark:border-t-[#60A5FA]/65 animate-neo-orbit"
          />
          <NeoMark className="relative w-16 h-16 sm:w-[74px] sm:h-[74px] animate-neo-float transition-transform duration-300 hover:scale-[1.08]" />
        </div>

        <h1 className="font-editorial text-[clamp(2rem,5vw,3.1rem)] font-normal tracking-[-0.025em] text-[#0F1B33] dark:text-[#EEF4FF] leading-[1.12] text-balance animate-neo-word-reveal [animation-delay:110ms]">
          {heading}
        </h1>

        {neoToAiActive ? (
          <div className="mt-3 w-full max-w-[520px] animate-neo-fade-up [animation-delay:210ms]">
            <p className="text-[13.5px] text-[#5E759D] dark:text-[#89A9DC]">
              {neoToAiExpired
                ? 'Conversation disabled after 5-minute limit'
                : 'Peer AI session · 5-minute limit · Choose a model to talk to'}
            </p>

            {!neoToAiExpired && (
              <div
                role="radiogroup"
                aria-label="Choose a Neo model for this Neo to AI session"
                className="mt-4 grid grid-cols-2 gap-2 text-left"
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
                      className={`p-3 rounded-xl border transition-all duration-200 ${
                        selected
                          ? 'border-[#1D4ED8] dark:border-[#60A5FA] bg-[#DCE9FF] dark:bg-[#183268]'
                          : 'border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF]/80 dark:bg-[#13203A]/85 hover:bg-[#E6EEF9] dark:hover:bg-[#1C2F54]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[13px] font-semibold ${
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
                      <p className="mt-0.5 text-[11.5px] text-[#5E759D] dark:text-[#89A9DC] line-clamp-1">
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
                  className={`p-3 rounded-xl border transition-all duration-200 ${
                    mode === 'omnix'
                      ? 'border-[#1D4ED8] dark:border-[#60A5FA] bg-[#DCE9FF] dark:bg-[#183268]'
                      : 'border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF]/80 dark:bg-[#13203A]/85 hover:bg-[#E6EEF9] dark:hover:bg-[#1C2F54]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${
                        mode === 'omnix'
                          ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                          : 'text-[#0F1B33] dark:text-[#EEF4FF]'
                      }`}
                    >
                      <Box className="w-3.5 h-3.5 shrink-0" />
                      <span>Neo Omnix</span>
                    </span>
                    {mode === 'omnix' && (
                      <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#93C5FD] shrink-0" />
                    )}
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-[#5E759D] dark:text-[#89A9DC] line-clamp-1">
                    3D Modeling · .obj / .stl / Three.js
                  </p>
                </button>
              </div>
            )}
          </div>
        ) : isIncognito ? (
          <p className="mt-3 text-[13.5px] text-[#5E759D] dark:text-[#89A9DC] animate-neo-fade-up [animation-delay:210ms]">
            Temporary chat · Not saved to history
          </p>
        ) : projectName ? (
          <p className="mt-3 text-[13.5px] text-[#5E759D] dark:text-[#89A9DC] animate-neo-fade-up [animation-delay:210ms]">
            Project · {projectName}
          </p>
        ) : mode === 'omnix' ? (
          <p className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] text-[#1D4ED8] dark:text-[#93C5FD] animate-neo-fade-up [animation-delay:210ms]">
            <Box className="w-4 h-4" />
            <span>Neo Omnix · 3D modeling mode active</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
