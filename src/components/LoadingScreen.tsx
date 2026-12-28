import { useEffect, useState } from 'react';
import { NeoMark } from './NeoMark';

interface LoadingScreenProps {
  onDone: () => void;
}

export function LoadingScreen({ onDone }: LoadingScreenProps) {
  const [phase, setPhase] = useState<'in' | 'out'>('in');

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setPhase('out'), 950);
    const doneTimer = window.setTimeout(() => onDone(), 1300);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      role="status"
      aria-label="Loading Neo"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F0F5FC] dark:bg-[#0B1220] transition-opacity duration-350 ease-out select-none ${
        phase === 'out' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center animate-neo-fade-up">
        <div className="relative mb-5">
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 blur-2xl"
          />
          <NeoMark className="relative w-20 h-20" />
        </div>

        <h1 className="font-editorial text-[34px] font-normal tracking-[-0.03em] text-[#0F1B33] dark:text-[#EEF4FF] leading-none">
          Neo
        </h1>
        <p className="mt-2 text-[12px] tracking-[0.14em] uppercase text-[#5E759D] dark:text-[#7F9FD4]">
          Aether AI Corp.
        </p>

        {/* Smooth sapphire loading bar */}
        <div className="mt-7 w-44 h-[3px] rounded-full bg-[#D7E3F4] dark:bg-[#1C2F54] overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-[#1D4ED8] dark:bg-[#3B82F6] animate-[neo-loading-bar_1s_cubic-bezier(0.22,1,0.36,1)_forwards]" />
        </div>
      </div>
    </div>
  );
}
