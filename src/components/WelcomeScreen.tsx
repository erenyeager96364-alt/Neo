import { getGreeting } from '../utils/storage';
import { NeoMark } from './NeoMark';

interface WelcomeScreenProps {
  userName?: string;
  isIncognito?: boolean;
  projectName?: string;
  neoToAiActive?: boolean;
  neoToAiExpired?: boolean;
}

export function WelcomeScreen({
  userName,
  isIncognito = false,
  projectName,
  neoToAiActive = false,
  neoToAiExpired = false,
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
          <p className="mt-3 text-[13.5px] text-[#5E759D] dark:text-[#89A9DC] animate-neo-fade-up [animation-delay:210ms]">
            {neoToAiExpired
              ? 'Conversation disabled after 1-minute limit'
              : 'Peer AI session · 1-minute conversation limit'}
          </p>
        ) : isIncognito ? (
          <p className="mt-3 text-[13.5px] text-[#5E759D] dark:text-[#89A9DC] animate-neo-fade-up [animation-delay:210ms]">
            Temporary chat · Not saved to history
          </p>
        ) : projectName ? (
          <p className="mt-3 text-[13.5px] text-[#5E759D] dark:text-[#89A9DC] animate-neo-fade-up [animation-delay:210ms]">
            Project · {projectName}
          </p>
        ) : null}
      </div>
    </div>
  );
}
