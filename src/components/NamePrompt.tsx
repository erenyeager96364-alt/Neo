import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { NeoMark } from './NeoMark';

interface NamePromptProps {
  initialName?: string;
  allowClose?: boolean;
  onSave: (name: string) => void;
  onSkip: () => void;
}

export function NamePrompt({
  initialName = '',
  allowClose = false,
  onSave,
  onSkip,
}: NamePromptProps) {
  const [name, setName] = useState(initialName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!allowClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSkip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [allowClose, onSkip]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim().slice(0, 60);
    if (!cleaned) return;
    onSave(cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#F0F5FC]/85 dark:bg-[#0B1220]/85 backdrop-blur-md animate-neo-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="neo-name-prompt-title"
      onClick={allowClose ? onSkip : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[400px] rounded-3xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#13203A] p-7 sm:p-8 shadow-[0_20px_60px_rgba(15,27,51,0.14)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.55)] animate-neo-pop-up"
      >
        {allowClose && (
          <button
            type="button"
            onClick={onSkip}
            aria-label="Close"
            className="absolute right-4 top-4 inline-flex items-center justify-center w-8 h-8 rounded-full text-[#5E759D] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#E6EEF9] dark:hover:bg-[#1E335C] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex flex-col items-center text-center">
          <div className="relative flex items-center justify-center w-20 h-20 mb-4">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[#1D4ED8]/15 dark:bg-[#3B82F6]/22 blur-xl animate-neo-halo"
            />
            <NeoMark className="relative w-14 h-14 animate-neo-float" />
          </div>
          <h2
            id="neo-name-prompt-title"
            className="font-editorial text-[28px] leading-[1.15] tracking-[-0.025em] text-[#0F1B33] dark:text-[#EEF4FF] text-balance animate-neo-word-reveal [animation-delay:60ms]"
          >
            {initialName ? 'Update your name' : 'What should Neo call you?'}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#4D658F] dark:text-[#89A9DC] animate-neo-fade-up [animation-delay:140ms]">
            Used to personalize your greetings and opening conversations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3 animate-neo-fade-up [animation-delay:200ms]">
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Your name or nickname"
            autoComplete="given-name"
            aria-label="Your name"
            className="w-full h-12 px-4 rounded-2xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#F4F8FE] dark:bg-[#0E1729] text-[15px] text-[#0F1B33] dark:text-[#EEF4FF] placeholder:text-[#6B82A9] dark:placeholder:text-[#5D79AA] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] focus:bg-[#FFFFFF] dark:focus:bg-[#101B30] outline-none transition-colors"
          />

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] disabled:bg-[#C8D8EE] dark:disabled:bg-[#1E335C] disabled:text-[#6B82A9] dark:disabled:text-[#5D79AA] text-[#FFFFFF] text-[14.5px] font-medium transition-all active:scale-[0.99]"
          >
            <span>{initialName ? 'Save name' : 'Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onSkip}
            className="w-full h-10 inline-flex items-center justify-center rounded-full text-[13.5px] font-medium text-[#5E759D] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#E6EEF9] dark:hover:bg-[#1B2E52] transition-colors"
          >
            {initialName ? 'Cancel' : 'Skip for now'}
          </button>
        </form>
      </div>
    </div>
  );
}
