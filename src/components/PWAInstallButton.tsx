import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] transition-colors"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] transition-colors"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install app</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#13203A] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-[16px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF]">
                  Install Neo
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#4D658F] dark:text-[#7F9FD4] hover:bg-[#E1EAF7] dark:hover:bg-[#20355E]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[#3B527D] dark:text-[#A9C2ED]">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-[#1D4ED8] dark:bg-[#3B82F6] py-2.5 text-[13.5px] font-medium text-white hover:opacity-90 transition-opacity"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
