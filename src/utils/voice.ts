const VOICE_ENABLED_KEY = 'neo_voice_enabled_v1';
const VOICE_NAME_KEY = 'neo_voice_name_v1';

let activeSpeechId = 0;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function loadVoiceEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(VOICE_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveVoiceEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VOICE_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

export function loadVoiceName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(VOICE_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveVoiceName(name: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (name) {
      localStorage.setItem(VOICE_NAME_KEY, name);
    } else {
      localStorage.removeItem(VOICE_NAME_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  try {
    return window.speechSynthesis.getVoices();
  } catch {
    return [];
  }
}

export function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  preferredName?: string
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  if (preferredName) {
    const exact = voices.find((v) => v.name === preferredName);
    if (exact) return exact;
  }

  const navLang =
    (typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en-US')
      .toLowerCase()
      .split('-')[0] || 'en';

  const preferredKeywords = [
    'natural',
    'neural',
    'google us english',
    'google uk english',
    'aria',
    'jenny',
    'guy',
    'ava',
    'samantha',
    'daniel',
    'serena',
  ];

  const scored = voices.map((v) => {
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    let score = 0;
    if (lang.startsWith(navLang)) score += 30;
    else if (lang.startsWith('en')) score += 20;
    if (preferredKeywords.some((kw) => name.includes(kw))) score += 25;
    if (v.default) score += 5;
    if (!v.localService) score += 4;
    return { voice: v, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.voice ?? null;
}

export function markdownToSpeakableText(raw: string): string {
  if (!raw) return '';
  let text = raw;

  // Replace fenced code blocks with a brief spoken cue
  text = text.replace(/```[\s\S]*?```/g, ' Code snippet shown on screen. ');
  // Strip block LaTeX math
  text = text.replace(/\$\$[\s\S]*?\$\$/g, ' mathematical expression. ');
  // Strip inline LaTeX math delimiters while keeping simple content readable
  text = text.replace(/\$([^$\n]+)\$/g, '$1');
  // Markdown links [label](url) -> label
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
  // Bare URLs
  text = text.replace(/https?:\/\/\S+/g, 'link');
  // Inline code backticks
  text = text.replace(/`([^`]+)`/g, '$1');
  // Headings, blockquotes, list markers, emphasis, horizontal rules
  text = text.replace(/^#{1,6}\s+/gm, '');
  text = text.replace(/^>\s?/gm, '');
  text = text.replace(/^[-*+]\s+/gm, '');
  text = text.replace(/^\d+\.\s+/gm, '');
  text = text.replace(/^([-*_]){3,}\s*$/gm, ' ');
  text = text.replace(/(\*\*|__|\*|_|~~)/g, '');
  // Tables
  text = text.replace(/\|/g, ', ');
  // Collapse whitespace
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

function splitSpeechChunks(text: string, maxLen = 190): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = '';

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = sentence.split(/\s+/);
      let part = '';
      for (const word of words) {
        if ((part + ' ' + word).trim().length > maxLen && part) {
          chunks.push(part.trim());
          part = word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) chunks.push(part.trim());
      continue;
    }

    if ((current + ' ' + sentence).trim().length > maxLen && current) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks.length > 0 ? chunks : [text];
}

export function stopNeoSpeech(): void {
  activeSpeechId += 1;
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore synthesis cancel errors
  }
}

export function primeNeoSpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.getVoices();
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    u.rate = 2;
    window.speechSynthesis.speak(u);
  } catch {
    // Ignore browser speech priming errors
  }
}

export function speakNeoText(
  rawText: string,
  options?: {
    voiceName?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (!isSpeechSupported()) return false;
  const clean = markdownToSpeakableText(rawText);
  if (!clean) return false;

  stopNeoSpeech();
  const mySpeechId = activeSpeechId;
  const synth = window.speechSynthesis;
  const voices = getAvailableVoices();
  const chosenVoice = pickBestVoice(voices, options?.voiceName);
  const chunks = splitSpeechChunks(clean);

  let started = false;

  const speakIndex = (idx: number) => {
    if (mySpeechId !== activeSpeechId) return;
    if (idx >= chunks.length) {
      options?.onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[idx]);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }
    utterance.rate = 1.02;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      if (mySpeechId !== activeSpeechId) return;
      if (!started) {
        started = true;
        options?.onStart?.();
      }
    };
    utterance.onend = () => {
      if (mySpeechId !== activeSpeechId) return;
      speakIndex(idx + 1);
    };
    utterance.onerror = () => {
      if (mySpeechId !== activeSpeechId) return;
      options?.onError?.();
    };

    try {
      synth.speak(utterance);
    } catch {
      options?.onError?.();
    }
  };

  speakIndex(0);
  return true;
}
