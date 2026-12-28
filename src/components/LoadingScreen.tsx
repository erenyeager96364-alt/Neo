import { useEffect, useRef, useState } from 'react';
import { NeoMark } from './NeoMark';

interface LoadingScreenProps {
  onDone: () => void;
}

export function LoadingScreen({ onDone }: LoadingScreenProps) {
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    // Seamlessly hand off from the instant pre-React boot splash in index.html
    const bootSplash = document.getElementById('neo-boot-splash');
    if (bootSplash) {
      bootSplash.remove();
    }

    const fadeTimer = window.setTimeout(() => setPhase('out'), 1200);
    const doneTimer = window.setTimeout(() => onDoneRef.current(), 1650);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div
      role="status"
      aria-label="Loading Neo"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#F0F5FC] dark:bg-[#0B1220] transition-all duration-450 ease-out select-none ${
        phase === 'out'
          ? 'opacity-0 scale-[1.04] blur-[2px] pointer-events-none'
          : 'opacity-100 scale-100 blur-0'
      }`}
    >
      {/* Drifting atmospheric sapphire glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#3B82F6]/12 dark:bg-[#2563EB]/18 blur-[90px] animate-neo-aurora-1"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 w-[440px] h-[440px] rounded-full bg-[#60A5FA]/14 dark:bg-[#1D4ED8]/20 blur-[100px] animate-neo-aurora-2"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Orbital rings + floating emblem */}
        <div className="relative flex items-center justify-center w-36 h-36 mb-4">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#1D4ED8]/14 dark:bg-[#3B82F6]/20 blur-2xl animate-neo-halo"
          />
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full border border-[#1D4ED8]/25 dark:border-[#60A5FA]/28 border-t-[#1D4ED8] dark:border-t-[#60A5FA] animate-neo-orbit"
          />
          <div
            aria-hidden="true"
            className="absolute inset-5 rounded-full border border-dashed border-[#3B82F6]/30 dark:border-[#93C5FD]/25 animate-neo-orbit-rev"
          />
          <NeoMark className="relative w-20 h-20 animate-neo-float" />
        </div>

        <h1 className="font-editorial text-[36px] font-normal tracking-[-0.03em] text-[#0F1B33] dark:text-[#EEF4FF] leading-none animate-neo-word-reveal [animation-delay:80ms]">
          Neo
        </h1>
        <p className="mt-2.5 text-[12px] tracking-[0.16em] uppercase text-[#5E759D] dark:text-[#7F9FD4] animate-neo-word-reveal [animation-delay:180ms]">
          Aether AI Corp.
        </p>

        <div className="mt-7 w-44 h-[3px] rounded-full bg-[#D7E3F4] dark:bg-[#1C2F54] overflow-hidden animate-neo-fade-up [animation-delay:240ms]">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#1D4ED8] via-[#60A5FA] to-[#1D4ED8] animate-[neo-loading-bar_1.1s_cubic-bezier(0.22,1,0.36,1)_infinite]" />
        </div>
      </div>
    </div>
  );
}
