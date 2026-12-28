import { useState } from 'react';

interface NeoMarkProps {
  className?: string;
}

const NEO_LOGO_LIGHT_SRC = '/assets/neo-mark-light.png';
const NEO_LOGO_DARK_SRC = '/assets/neo-mark-dark.png';

export function NeoMark({ className = 'w-6 h-6' }: NeoMarkProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <span
      className={`relative inline-flex items-center justify-center bg-transparent shrink-0 select-none ${className}`}
    >
      {imgError ? (
        <span
          aria-hidden="true"
          className="font-editorial font-medium text-[#1E40AF] dark:text-[#F4F2EA] text-[0.78em] leading-none"
        >
          N
        </span>
      ) : (
        <>
          <img
            src={NEO_LOGO_LIGHT_SRC}
            alt="Neo"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgError(true)}
            className="w-full h-full object-contain pointer-events-none dark:hidden"
          />
          <img
            src={NEO_LOGO_DARK_SRC}
            alt="Neo"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgError(true)}
            className="hidden dark:block w-full h-full object-contain pointer-events-none"
          />
        </>
      )}
    </span>
  );
}
