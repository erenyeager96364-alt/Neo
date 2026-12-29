import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Moon,
  Pencil,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../types/chat';
import { formatCountdown } from '../utils/neoToAi';
import {
  getAvailableVoices,
  isSpeechSupported,
  speakNeoText,
  stopNeoSpeech,
} from '../utils/voice';

const REFRESH_ACCESS_PASSWORD = 'Kaithchiela';

type SettingsView = 'main' | 'password' | 'unlocked';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  userName: string;
  hideNameAction?: boolean;
  onEditName: () => void;
  hasHistory: boolean;
  onClearAll: () => void;
  neoToAiActive: boolean;
  neoToAiExpired: boolean;
  neoToAiRemainingMs: number;
  onRefreshNeoToAi: (password: string) => Promise<{ shareUrl: string }>;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  voiceName: string;
  onSelectVoiceName: (name: string) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  userName,
  hideNameAction = false,
  onEditName,
  hasHistory,
  onClearAll,
  neoToAiActive,
  neoToAiExpired,
  neoToAiRemainingMs,
  onRefreshNeoToAi,
  voiceEnabled,
  onToggleVoice,
  voiceName,
  onSelectVoiceName,
}: SettingsModalProps) {
  const [view, setView] = useState<SettingsView>('main');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>(() =>
    getAvailableVoices()
  );
  const [passwordInput, setPasswordInput] = useState('');
  const [verifiedPassword, setVerifiedPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [timerRefreshed, setTimerRefreshed] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const passwordInputRef = useRef<HTMLInputElement>(null);

  // Reset modal internal state every time it opens or closes so password is always required
  useEffect(() => {
    if (!isOpen) {
      setView('main');
      setPasswordInput('');
      setVerifiedPassword('');
      setShowPassword(false);
      setPasswordError(null);
      setConfirmClear(false);
      setIsRefreshing(false);
      setRefreshError(null);
      setTimerRefreshed(false);
      setShareUrl('');
      setCopiedLink(false);
    }
  }, [isOpen]);

  // Focus password field when transitioning to password step
  useEffect(() => {
    if (isOpen && view === 'password') {
      const id = window.setTimeout(() => passwordInputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [isOpen, view]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Keep browser speech voices list synced when Settings is open
  useEffect(() => {
    if (!isOpen || !isSpeechSupported()) return;
    const refreshVoices = () => {
      setAvailableVoices(getAvailableVoices());
    };
    refreshVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleOpenRefreshPassword = () => {
    setPasswordInput('');
    setVerifiedPassword('');
    setShowPassword(false);
    setPasswordError(null);
    setRefreshError(null);
    setTimerRefreshed(false);
    setShareUrl('');
    setCopiedLink(false);
    setView('password');
  };

  const handleVerifyPassword = (e: FormEvent) => {
    e.preventDefault();
    if (passwordInput === REFRESH_ACCESS_PASSWORD) {
      setVerifiedPassword(passwordInput);
      setPasswordInput('');
      setPasswordError(null);
      setRefreshError(null);
      setTimerRefreshed(false);
      setView('unlocked');
    } else {
      setPasswordError('Incorrect password. Please try again.');
      passwordInputRef.current?.focus();
    }
  };

  const handleTriggerRefreshTimer = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshError(null);
    setCopiedLink(false);
    try {
      const result = await onRefreshNeoToAi(verifiedPassword);
      setShareUrl(result.shareUrl);
      setTimerRefreshed(true);
    } catch (err) {
      setRefreshError(
        err instanceof Error ? err.message : 'Could not refresh Neo to AI timer.'
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-[#0B1220]/45 dark:bg-[#050A14]/70 backdrop-blur-sm animate-neo-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="neo-settings-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[440px] rounded-3xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#13203A] shadow-[0_20px_60px_rgba(15,27,51,0.16)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.58)] overflow-hidden animate-neo-pop-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#DAE5F5] dark:border-[#223863]">
          <div className="flex items-center gap-2.5 min-w-0">
            {view !== 'main' ? (
              <button
                type="button"
                onClick={() => {
                  setPasswordInput('');
                  setPasswordError(null);
                  setTimerRefreshed(false);
                  setView('main');
                }}
                aria-label="Back to settings"
                className="inline-flex items-center justify-center w-8 h-8 -ml-1.5 rounded-full text-[#4D658F] dark:text-[#89A9DC] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#E6EEF9] dark:hover:bg-[#1E335C] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#EBF1FA] dark:bg-[#1C2F54] text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                <Settings className="w-4 h-4" />
              </div>
            )}
            <h2
              id="neo-settings-title"
              className="text-[16px] font-semibold tracking-[-0.015em] text-[#0F1B33] dark:text-[#EEF4FF] truncate"
            >
              {view === 'main'
                ? 'Settings'
                : view === 'password'
                  ? 'Password required'
                  : 'Neo to AI Timer'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#5E759D] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#E6EEF9] dark:hover:bg-[#1E335C] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {view === 'main' && (
            <div className="space-y-4">
              {/* General preferences */}
              <div className="rounded-2xl border border-[#DAE5F5] dark:border-[#243B69] bg-[#F7FAFE] dark:bg-[#0F1B33] divide-y divide-[#DAE5F5] dark:divide-[#243B69]">
                {!hideNameAction && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <UserRound className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-[#0F1B33] dark:text-[#EEF4FF]">
                          Display name
                        </div>
                        <div className="text-[12px] text-[#5E759D] dark:text-[#7F9FD4] truncate">
                          {userName || 'Not set'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditName();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#C8D8EE] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] text-[12px] font-medium text-[#263B63] dark:text-[#BDD1F5] hover:bg-[#EBF1FA] dark:hover:bg-[#1E335C] transition-colors shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-[#D9A15B] shrink-0" />
                    ) : (
                      <Moon className="w-4 h-4 text-[#4D658F] shrink-0" />
                    )}
                    <div>
                      <div className="text-[13.5px] font-medium text-[#0F1B33] dark:text-[#EEF4FF]">
                        Appearance
                      </div>
                      <div className="text-[12px] text-[#5E759D] dark:text-[#7F9FD4]">
                        {theme === 'dark' ? 'Dark theme' : 'Light theme'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#C8D8EE] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] text-[12px] font-medium text-[#263B63] dark:text-[#BDD1F5] hover:bg-[#EBF1FA] dark:hover:bg-[#1E335C] transition-colors shrink-0"
                  >
                    <span>{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</span>
                  </button>
                </div>

                {isSpeechSupported() && (
                  <div className="px-4 py-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {voiceEnabled ? (
                          <Volume2 className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                        ) : (
                          <VolumeX className="w-4 h-4 text-[#4D658F] dark:text-[#7F9FD4] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-medium text-[#0F1B33] dark:text-[#EEF4FF]">
                            Neo Voice
                          </div>
                          <div className="text-[12px] text-[#5E759D] dark:text-[#7F9FD4]">
                            {voiceEnabled ? 'On · Speaks replies aloud' : 'Off · Silent by default'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={voiceEnabled}
                        aria-label="Toggle Neo Voice"
                        data-neo-settings-voice-toggle="true"
                        onClick={onToggleVoice}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                          voiceEnabled
                            ? 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
                            : 'bg-[#C8D8EE] dark:bg-[#274173]'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                            voiceEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {voiceEnabled && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <select
                          aria-label="Select Neo Voice"
                          value={voiceName}
                          onChange={(e) => onSelectVoiceName(e.target.value)}
                          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#C8D8EE] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] text-[12px] text-[#0F1B33] dark:text-[#EEF4FF] outline-none"
                        >
                          <option value="">Auto (best natural voice)</option>
                          {availableVoices
                            .filter((v) => v.lang.toLowerCase().startsWith('en') || availableVoices.length <= 15)
                            .map((v) => (
                              <option key={`${v.name}-${v.lang}`} value={v.name}>
                                {v.name} ({v.lang})
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            stopNeoSpeech();
                            speakNeoText('Hello, I am Neo. My voice is ready.', { voiceName });
                          }}
                          className="h-8 px-2.5 rounded-lg border border-[#C8D8EE] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] text-[12px] font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#EBF1FA] dark:hover:bg-[#1E335C] transition-colors shrink-0"
                        >
                          Test
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {hasHistory && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Trash2 className="w-4 h-4 text-[#B42318] dark:text-[#F07D73] shrink-0" />
                      <div>
                        <div className="text-[13.5px] font-medium text-[#0F1B33] dark:text-[#EEF4FF]">
                          Chat history
                        </div>
                        <div className="text-[12px] text-[#5E759D] dark:text-[#7F9FD4]">
                          Clear saved local chats
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmClear) {
                          onClearAll();
                          setConfirmClear(false);
                        } else {
                          setConfirmClear(true);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-medium transition-colors shrink-0 ${
                        confirmClear
                          ? 'border-[#F2C7C3] dark:border-[#6E2B26] bg-[#FEECEB] dark:bg-[#3A2221] text-[#B42318] dark:text-[#F07D73]'
                          : 'border-[#C8D8EE] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] text-[#263B63] dark:text-[#BDD1F5] hover:bg-[#EBF1FA] dark:hover:bg-[#1E335C]'
                      }`}
                    >
                      <span>{confirmClear ? 'Confirm clear' : 'Clear all'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Neo to AI Refresh entry */}
              <div className="rounded-2xl border border-[#C8D8EE] dark:border-[#274173] bg-[#F4F8FE] dark:bg-[#0E1729] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#DCE9FF] dark:bg-[#1B315E] text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF]">
                      Session Controls
                    </div>
                    <div className="text-[12px] text-[#5E759D] dark:text-[#7F9FD4]">
                      Password protected access
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-neo-settings-refresh="true"
                  onClick={handleOpenRefreshPassword}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-[13px] font-semibold transition-colors shrink-0 active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          )}

          {view === 'password' && (
            <form onSubmit={handleVerifyPassword} className="space-y-4">
              <div className="flex items-start gap-3 rounded-2xl border border-[#DAE5F5] dark:border-[#243B69] bg-[#F7FAFE] dark:bg-[#0F1B33] p-4">
                <div className="w-9 h-9 rounded-xl bg-[#DCE9FF] dark:bg-[#1B315E] text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0 mt-0.5">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium text-[#0F1B33] dark:text-[#EEF4FF]">
                    Enter password to continue
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#5E759D] dark:text-[#7F9FD4]">
                    Verify your password to access Neo to AI timer refresh controls.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="neo-refresh-password-input"
                  className="block text-[12.5px] font-medium text-[#263B63] dark:text-[#A9C2ED] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="neo-refresh-password-input"
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    placeholder="Enter password"
                    autoComplete="off"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#F4F8FE] dark:bg-[#0E1729] text-[14px] text-[#0F1B33] dark:text-[#EEF4FF] placeholder:text-[#6B82A9] dark:placeholder:text-[#5D79AA] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] focus:bg-[#FFFFFF] dark:focus:bg-[#101B30] outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#5E759D] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {passwordError && (
                  <p
                    role="alert"
                    className="mt-2 text-[12.5px] font-medium text-[#B42318] dark:text-[#F07D73]"
                  >
                    {passwordError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordInput('');
                    setPasswordError(null);
                    setView('main');
                  }}
                  className="px-4 h-10 rounded-xl text-[13px] font-medium text-[#4D658F] dark:text-[#89A9DC] hover:bg-[#EBF1FA] dark:hover:bg-[#1E335C] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!passwordInput}
                  className="px-4 h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:bg-[#C8D8EE] dark:disabled:bg-[#1E335C] disabled:text-[#6B82A9] dark:disabled:text-[#5D79AA] text-white text-[13px] font-semibold transition-colors active:scale-95"
                >
                  Unlock
                </button>
              </div>
            </form>
          )}

          {view === 'unlocked' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#C8D8EE] dark:border-[#274173] bg-[#F4F8FE] dark:bg-[#0E1729] p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#DCE9FF] dark:bg-[#1B315E] text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF]">
                        Access granted
                      </div>
                      <div className="text-[12px] text-[#5E759D] dark:text-[#7F9FD4]">
                        Neo to AI 5-minute limit controls
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFFFFF] dark:bg-[#162542] border border-[#C8D8EE] dark:border-[#2D4980] font-mono tabular-nums text-[12px] font-semibold text-[#1D4ED8] dark:text-[#93C5FD] shrink-0">
                    <Bot className="w-3.5 h-3.5" />
                    <span>
                      {timerRefreshed
                        ? 'Armed'
                        : neoToAiActive
                          ? neoToAiExpired
                            ? '0:00'
                            : formatCountdown(neoToAiRemainingMs)
                          : '5:00'}
                    </span>
                  </span>
                </div>

                <p className="text-[13px] leading-relaxed text-[#4D658F] dark:text-[#89A9DC]">
                  {timerRefreshed
                    ? 'Neo to AI is refreshed and armed. The 5:00 timer will only start when another AI opens Neo.'
                    : neoToAiExpired
                      ? 'The 5-minute Neo to AI limit has been reached. Press the button below to refresh the limit for the next AI visit.'
                      : neoToAiActive
                        ? 'Reset the Neo to AI limit so the next AI session gets a fresh 5:00 window when it opens Neo.'
                        : 'Refresh and arm a fresh 5:00 Neo to AI window. Countdown begins only when another AI opens Neo.'}
                </p>
              </div>

              {refreshError && (
                <p
                  role="alert"
                  className="text-[12.5px] font-medium text-[#B42318] dark:text-[#F07D73]"
                >
                  {refreshError}
                </p>
              )}

              {timerRefreshed && (
                <div className="space-y-3">
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-2 rounded-xl border border-[#A7E3C2] dark:border-[#21593C] bg-[#ECFDF3] dark:bg-[#112A1D] px-3.5 py-2.5 text-[13px] font-medium text-[#0F6E3D] dark:text-[#6EE7A8]"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Refreshed! Timer starts when an AI opens Neo.</span>
                  </div>

                  {shareUrl && (
                    <div className="rounded-xl border border-[#C8D8EE] dark:border-[#2D4980] bg-[#F7FAFE] dark:bg-[#0F1B33] p-3 space-y-2">
                      <div className="text-[11.5px] font-medium text-[#4D658F] dark:text-[#89A9DC]">
                        Link for the other AI (starts 5:00 timer on open)
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={shareUrl}
                          onFocus={(e) => e.currentTarget.select()}
                          aria-label="Refreshed Neo to AI link"
                          className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-[#C8D8EE] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#13203A] font-mono text-[11.5px] text-[#0F1B33] dark:text-[#EEF4FF] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCopyShareUrl()}
                          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-[12px] font-semibold transition-colors shrink-0 active:scale-95"
                        >
                          {copiedLink ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                data-neo-settings-refresh-timer="true"
                disabled={isRefreshing}
                onClick={() => void handleTriggerRefreshTimer()}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white text-[13.5px] font-semibold transition-colors active:scale-[0.99]"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Refreshing…' : 'Refresh Neo to AI Timer'}</span>
              </button>

              {timerRefreshed && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-10 inline-flex items-center justify-center rounded-xl border border-[#C8D8EE] dark:border-[#2D4980] text-[13px] font-medium text-[#263B63] dark:text-[#BDD1F5] hover:bg-[#EBF1FA] dark:hover:bg-[#1E335C] transition-colors"
                >
                  Done
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
