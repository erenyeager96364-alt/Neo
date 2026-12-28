import { useEffect, useState } from 'react';
import { RotateCcw, Scissors, X } from 'lucide-react';
import { formatTokenCount, type ContextWindowStats } from '../utils/contextWindow';

interface ContextWindowButtonProps {
  stats: ContextWindowStats;
  canTrim: boolean;
  onTrimOlder: () => void;
  onNewChat: () => void;
}

export function ContextWindowButton({
  stats,
  canTrim,
  onTrimOlder,
  onNewChat,
}: ContextWindowButtonProps) {
  const [open, setOpen] = useState(false);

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

  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.max(0, Math.min(100, stats.percentUsed));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const isCritical = stats.percentUsed >= 90;
  const isHigh = stats.percentUsed >= 75 && !isCritical;
  const ringStroke = isCritical
    ? '#DC2626'
    : isHigh
      ? '#D97706'
      : 'currentColor';

  const systemPct = (stats.systemTokens / stats.capacityTokens) * 100;
  const msgPct = (stats.messageTokens / stats.capacityTokens) * 100;
  const attPct = (stats.attachmentTokens / stats.capacityTokens) * 100;

  const displayPercent =
    stats.percentUsed < 1 && stats.usedTokens > 0
      ? '<1%'
      : `${Math.round(stats.percentUsed)}%`;

  const panelContent = (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[14px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF]">
            Context window
          </h3>
          <p className="text-[12px] text-[#5E759D] dark:text-[#7F9FD4] tabular-nums mt-0.5">
            {stats.usedTokens.toLocaleString()} / {stats.capacityTokens.toLocaleString()} est. tokens ({displayPercent})
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="sm:hidden inline-flex items-center justify-center w-8 h-8 rounded-full text-[#4D658F] dark:text-[#7F9FD4] hover:bg-[#E1EAF7] dark:hover:bg-[#274173]"
          aria-label="Close context window"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Segmented usage bar */}
      <div>
        <div className="h-2.5 w-full rounded-full bg-[#DCE6F5] dark:bg-[#1E335C] overflow-hidden flex">
          {systemPct > 0 && (
            <div
              style={{ width: `${Math.max(systemPct, 0.8)}%` }}
              className="h-full bg-[#64748B] dark:bg-[#6B88BA] transition-[width] duration-500 ease-out"
              title="System & project instructions"
            />
          )}
          {msgPct > 0 && (
            <div
              style={{ width: `${Math.max(msgPct, 0.8)}%` }}
              className={`h-full transition-[width] duration-500 ease-out ${
                isCritical
                  ? 'bg-[#DC2626]'
                  : isHigh
                    ? 'bg-[#D97706]'
                    : 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
              }`}
              title="Messages"
            />
          )}
          {attPct > 0 && (
            <div
              style={{ width: `${Math.max(attPct, 0.8)}%` }}
              className="h-full bg-[#0EA5E9] dark:bg-[#38BDF8] transition-[width] duration-500 ease-out"
              title="Attachments"
            />
          )}
        </div>

        <div className="mt-2.5 space-y-1.5 text-[12.5px]">
          <div className="flex items-center justify-between gap-2 text-[#4D658F] dark:text-[#89A9DC]">
            <span>Messages ({stats.messageCount})</span>
            <span className="font-mono tabular-nums text-[#0F1B33] dark:text-[#EEF4FF]">
              {formatTokenCount(stats.messageTokens)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[#4D658F] dark:text-[#89A9DC]">
            <span>Attachments</span>
            <span className="font-mono tabular-nums text-[#0F1B33] dark:text-[#EEF4FF]">
              {formatTokenCount(stats.attachmentTokens)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[#4D658F] dark:text-[#89A9DC]">
            <span>System &amp; project</span>
            <span className="font-mono tabular-nums text-[#0F1B33] dark:text-[#EEF4FF]">
              {formatTokenCount(stats.systemTokens)}
            </span>
          </div>
          <div className="pt-1.5 mt-1.5 border-t border-[#DAE5F5] dark:border-[#243B69] flex items-center justify-between gap-2 font-medium text-[#0F1B33] dark:text-[#EEF4FF]">
            <span>Remaining</span>
            <span className="font-mono tabular-nums">
              {formatTokenCount(stats.remainingTokens)}
            </span>
          </div>
        </div>
      </div>

      {isCritical && (
        <p className="text-[12px] text-[#B42318] dark:text-[#F07D73] leading-snug">
          Context window is nearly full. Trim older messages or start a new chat to keep responses sharp.
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        {canTrim && (
          <button
            type="button"
            onClick={() => {
              onTrimOlder();
              setOpen(false);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full border border-[#C8D8EE] dark:border-[#2D4980] text-[12.5px] font-medium text-[#0F1B33] dark:text-[#EEF4FF] hover:bg-[#E6EEF9] dark:hover:bg-[#20355E] transition-colors whitespace-nowrap"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Trim older</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onNewChat();
            setOpen(false);
          }}
          className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] text-[#FFFFFF] text-[12.5px] font-medium transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New chat</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Context window: ${displayPercent} of ${stats.capacityLabel} used`}
        title={`Context window: ${formatTokenCount(stats.usedTokens)} / ${stats.capacityLabel} (${displayPercent})`}
        className={`inline-flex items-center gap-1.5 h-9 px-2 sm:px-2.5 rounded-full transition-all duration-200 shrink-0 hover:scale-105 active:scale-95 ${
          open
            ? 'bg-[#DCE9FF] dark:bg-[#1C3360] text-[#1D4ED8] dark:text-[#93C5FD]'
            : 'text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54]'
        }`}
      >
        <svg viewBox="0 0 22 22" className="w-[20px] h-[20px] -rotate-90 shrink-0">
          <circle
            cx="11"
            cy="11"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2.4"
          />
          <circle
            cx="11"
            cy="11"
            r={radius}
            fill="none"
            stroke={ringStroke}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <span className="hidden md:inline font-mono tabular-nums text-[12px] text-[#3B527D] dark:text-[#A9C2ED]">
          {displayPercent}
        </span>
      </button>

      {/* Desktop popover */}
      {open && (
        <div className="hidden sm:block absolute right-0 top-full mt-2 z-50 w-[300px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] shadow-2xl overflow-hidden animate-neo-pop-down origin-top-right">
          {panelContent}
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
            {panelContent}
          </div>
        </div>
      )}
    </div>
  );
}
