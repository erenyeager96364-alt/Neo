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
    <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col px-6 py-8">
      <div className="w-full max-w-[640px] mx-auto my-auto flex flex-col items-center text-center animate-neo-fade-up pb-32">
        <NeoMark className="w-16 h-16 sm:w-[72px] sm:h-[72px] mb-6 transition-transform duration-300 hover:scale-[1.04]" />

        <h1 className="font-editorial text-[clamp(2rem,5vw,3.1rem)] font-normal tracking-[-0.025em] text-[#0F1B33] dark:text-[#EEF4FF] leading-[1.12] text-balance">
          {heading}
        </h1>

        {neoToAiActive ? (
          <p className="mt-3 text-[13.5px] text-[#5E759D] dark:text-[#89A9DC]">
            {neoToAiExpired
              ? 'Conversation disabled after 1-minute limit'
              : 'Peer AI session · 1-minute conversation limit'}
          </p>
        ) : isIncognito ? (
          <p className="mt-3 text-[13.5px] text-[#5E759D] dark:text-[#89A9DC]">
            Temporary chat · Not saved to history
          </p>
        ) : projectName ? (
          <p className="mt-3 text-[13.5px] text-[#5E759D] dark:text-[#89A9DC]">
            Project · {projectName}
          </p>
        ) : null}
      </div>
    </div>
  );
}
