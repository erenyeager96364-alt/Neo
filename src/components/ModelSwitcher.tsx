import { useEffect, useState } from 'react';
import { Box, Check, ChevronDown, X } from 'lucide-react';
import {
  EFFORT_OPTIONS,
  NEO_MODELS,
  type EffortLevel,
  type NeoMode,
  type NeoModelId,
} from '../types/chat';

interface ModelSwitcherProps {
  model: NeoModelId;
  mode?: NeoMode;
  effort: EffortLevel;
  onSelectModel: (model: NeoModelId) => void;
  onSelectMode?: (mode: NeoMode) => void;
  onSelectEffort: (effort: EffortLevel) => void;
}

export function ModelSwitcher({
  model,
  mode = 'general',
  effort,
  onSelectModel,
  onSelectMode,
  onSelectEffort,
}: ModelSwitcherProps) {
  const [open, setOpen] = useState(false);

  const isOmnix = mode === 'omnix';
  const currentModel = NEO_MODELS.find((m) => m.id === model) ?? NEO_MODELS[0];
  const currentShortLabel = isOmnix ? 'Omnix' : currentModel.shortName;
  const currentFullLabel = isOmnix ? 'NEO Omnix' : currentModel.name;

  useEffect(() => {
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const content = (
    <>
      <div className="flex items-center justify-between px-4 pt-3.5 pb-1.5 sm:px-3.5 sm:pt-3">
        <span className="text-[12px] font-medium text-[#5E759D] dark:text-[#7F9FD4]">
          Switch model
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="sm:hidden inline-flex items-center justify-center w-8 h-8 rounded-full text-[#4D658F] dark:text-[#7F9FD4] hover:bg-[#E1EAF7] dark:hover:bg-[#274173]"
          aria-label="Close model switcher"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="py-1">
        {NEO_MODELS.map((item) => {
          const active = !isOmnix && item.id === model;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectModel(item.id);
                if (isOmnix) onSelectMode?.('general');
                setOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 sm:px-3.5 transition-colors flex items-start justify-between gap-3 ${
                active
                  ? 'bg-[#DCE9FF] dark:bg-[#183268]'
                  : 'hover:bg-[#E6EEF9] dark:hover:bg-[#20355E]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span
                    className={`text-[14px] font-semibold ${
                      active
                        ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                        : 'text-[#0F1B33] dark:text-[#EEF4FF]'
                    }`}
                  >
                    {item.name}
                  </span>
                  <span className="text-[11.5px] text-[#5E759D] dark:text-[#7F9FD4] tabular-nums">
                    {item.tier} · {item.contextWindowLabel}
                  </span>
                </div>
                <p className="text-[12px] text-[#4D658F] dark:text-[#89A9DC] leading-snug mt-0.5">
                  {item.description}
                </p>
              </div>
              {active && (
                <Check className="w-4 h-4 text-[#1D4ED8] dark:text-[#93C5FD] shrink-0 mt-0.5 animate-neo-icon-pop" />
              )}
            </button>
          );
        })}

        {onSelectMode && (
          <button
            type="button"
            onClick={() => {
              onSelectMode('omnix');
              setOpen(false);
            }}
            className={`w-full text-left px-4 py-2.5 sm:px-3.5 transition-colors flex items-start justify-between gap-3 border-t border-[#DAE5F5]/60 dark:border-[#243B69]/70 ${
              isOmnix
                ? 'bg-[#DCE9FF] dark:bg-[#183268]'
                : 'hover:bg-[#E6EEF9] dark:hover:bg-[#20355E]'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Box
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isOmnix
                      ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'text-[#4D658F] dark:text-[#7F9FD4]'
                  }`}
                />
                <span
                  className={`text-[14px] font-semibold ${
                    isOmnix
                      ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'text-[#0F1B33] dark:text-[#EEF4FF]'
                  }`}
                >
                  NEO Omnix
                </span>
                <span className="text-[11.5px] text-[#5E759D] dark:text-[#7F9FD4]">
                  3D Modeling · Dedicated
                </span>
              </div>
              <p className="text-[12px] text-[#4D658F] dark:text-[#89A9DC] leading-snug mt-0.5">
                Clean .obj/.stl/.ply geometry, CAD topology, and animated Three.js scenes.
              </p>
            </div>
            {isOmnix && (
              <Check className="w-4 h-4 text-[#1D4ED8] dark:text-[#93C5FD] shrink-0 mt-0.5 animate-neo-icon-pop" />
            )}
          </button>
        )}
      </div>

      <div className="border-t border-[#DAE5F5] dark:border-[#243B69] px-4 py-3 sm:px-3.5">
        <div className="text-[11.5px] font-medium text-[#5E759D] dark:text-[#7492C5] mb-1.5">
          Effort
        </div>
        <div className="grid grid-cols-5 gap-1 p-0.5 rounded-full bg-[#DCE6F5] dark:bg-[#1C2F54]">
          {EFFORT_OPTIONS.map((opt) => {
            const active = opt.id === effort;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectEffort(opt.id)}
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

  return (
    <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Current model: ${currentFullLabel}. Click to switch models.`}
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-[13.5px] font-medium transition-all duration-200 whitespace-nowrap shrink-0 hover:scale-[1.03] active:scale-95 ${
          open
            ? 'border-[#8BA9D6] dark:border-[#476BB0] bg-[#DCE9FF] dark:bg-[#1C3360] text-[#1D4ED8] dark:text-[#EEF4FF]'
            : 'border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF]/80 dark:bg-[#13203A]/85 text-[#0F1B33] dark:text-[#EEF4FF] hover:bg-[#E6EEF9] dark:hover:bg-[#1B2F56]'
        }`}
      >
        {isOmnix && <Box className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#93C5FD] shrink-0" />}
        <span className="sm:hidden">{currentShortLabel}</span>
        <span className="hidden sm:inline">{currentFullLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 opacity-65 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Desktop dropdown */}
      {open && (
        <div className="hidden sm:block absolute left-0 top-full mt-2 z-50 w-[332px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] shadow-2xl overflow-hidden animate-neo-pop-down origin-top-left">
          {content}
        </div>
      )}

      {/* Mobile bottom sheet */}
      {open && (
        <div
          className="sm:hidden fixed inset-0 z-50 flex items-end justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px] animate-neo-backdrop-in"
            aria-hidden="true"
          />
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t border-[#BED1EB] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] shadow-2xl pb-[max(env(safe-area-inset-bottom),16px)] animate-neo-sheet-up"
          >
            <div className="flex justify-center pt-2.5 pb-1">
              <div className="w-9 h-1 rounded-full bg-[#A9C0E0] dark:bg-[#3B5C9C]" />
            </div>
            {content}
          </div>
        </div>
      )}
    </div>
  );
}
