import type { NeoMode } from '../types/chat';

export interface GreetingPayload {
  /** Text before optional accented name highlight */
  lead: string;
  /** Optional user name or project label highlighted in sapphire */
  accent?: string;
  /** Text after optional accented name highlight */
  trail?: string;
  /** Full plain-text greeting for aria-label / fallback */
  fullText: string;
  /** Short companion subtitle beneath the greeting */
  subtitle: string;
  /** Quiet unboxed metadata line above the greeting */
  contextLabel: string;
}

interface GreetingTemplate {
  withName: (name: string) => { lead: string; accent?: string; trail?: string };
  withoutName: string;
}

const LAST_GREETING_KEY = 'neo_last_greeting_key_v2';

const LATE_NIGHT_TEMPLATES: GreetingTemplate[] = [
  { withName: (n) => ({ lead: 'Still up, ', accent: n, trail: '?' }), withoutName: 'Still up?' },
  { withName: (n) => ({ lead: 'Night owl hours, ', accent: n }), withoutName: 'Quiet hours suit big ideas' },
  { withName: (n) => ({ lead: 'Late shift — ready, ', accent: n, trail: '?' }), withoutName: 'Late shift — let’s build' },
  { withName: (n) => ({ lead: 'Burning the midnight oil, ', accent: n }), withoutName: 'Burning the midnight oil' },
  { withName: (n) => ({ lead: 'After-hours studio is open, ', accent: n }), withoutName: 'After-hours studio is open' },
  { withName: (n) => ({ lead: 'One last idea, ', accent: n, trail: '?' }), withoutName: 'One last idea before calling it?' },
  { withName: (n) => ({ lead: 'Sharp focus tonight, ', accent: n }), withoutName: 'The quietest hour to think' },
  { withName: (n) => ({ lead: 'No distractions now, ', accent: n }), withoutName: 'Midnight canvas is ready' },
  { withName: (n) => ({ lead: 'Good late night, ', accent: n }), withoutName: 'Up past the usual hours' },
  { withName: (n) => ({ lead: 'Deep night, clear head, ', accent: n }), withoutName: 'Late-night tinkering starts here' },
  { withName: (n) => ({ lead: 'Ready to wrap up, ', accent: n, trail: '?' }), withoutName: 'Wrap up or chase a new spark?' },
  { withName: (n) => ({ lead: 'Moonlight session, ', accent: n }), withoutName: 'Best ideas rarely watch the clock' },
];

const MORNING_TEMPLATES: GreetingTemplate[] = [
  { withName: (n) => ({ lead: 'Fresh start, ', accent: n }), withoutName: 'Fresh start today' },
  { withName: (n) => ({ lead: 'Morning, ', accent: n, trail: ' — what’s first?' }), withoutName: 'What’s first on the board?' },
  { withName: (n) => ({ lead: 'Ready to roll, ', accent: n, trail: '?' }), withoutName: 'Ready to dive in?' },
  { withName: (n) => ({ lead: 'Bright morning, ', accent: n }), withoutName: 'Coffee and a clean slate' },
  { withName: (n) => ({ lead: 'Early momentum, ', accent: n }), withoutName: 'New day, open canvas' },
  { withName: (n) => ({ lead: 'Let’s shape today, ', accent: n }), withoutName: 'Let’s shape something new' },
  { withName: (n) => ({ lead: 'Good morning, ', accent: n }), withoutName: 'Good morning — what’s on deck?' },
  { withName: (n) => ({ lead: 'Clear head, clean desk, ', accent: n }), withoutName: 'Clear head, clean workspace' },
  { withName: (n) => ({ lead: 'Kicking off early, ', accent: n, trail: '?' }), withoutName: 'Morning studio is open' },
  { withName: (n) => ({ lead: 'First spark of the day, ', accent: n }), withoutName: 'First thought of the morning?' },
  { withName: (n) => ({ lead: 'Rise and build, ', accent: n }), withoutName: 'Rise and build' },
  { withName: (n) => ({ lead: 'Blank page for today, ', accent: n }), withoutName: 'A blank page awaits' },
  { withName: (n) => ({ lead: 'Good to see you, ', accent: n }), withoutName: 'What are we kicking off?' },
  { withName: (n) => ({ lead: 'Starting strong, ', accent: n, trail: '?' }), withoutName: 'Let’s get the day moving' },
];

const AFTERNOON_TEMPLATES: GreetingTemplate[] = [
  { withName: (n) => ({ lead: 'Hey ', accent: n, trail: ', what’s next?' }), withoutName: 'What’s taking shape today?' },
  { withName: (n) => ({ lead: 'Midday check-in, ', accent: n }), withoutName: 'Midday check-in' },
  { withName: (n) => ({ lead: 'Deep work hour, ', accent: n }), withoutName: 'Deep work hour' },
  { withName: (n) => ({ lead: 'Keep the streak going, ', accent: n }), withoutName: 'Keep the momentum moving' },
  { withName: (n) => ({ lead: 'Halfway through, ', accent: n }), withoutName: 'Afternoon focus — what’s next?' },
  { withName: (n) => ({ lead: 'Ready for round two, ', accent: n, trail: '?' }), withoutName: 'Ready for round two?' },
  { withName: (n) => ({ lead: 'Time to unblock, ', accent: n }), withoutName: 'Let’s unblock something tricky' },
  { withName: (n) => ({ lead: 'Picking up the thread, ', accent: n }), withoutName: 'Picking up the thread' },
  { withName: (n) => ({ lead: 'Good afternoon, ', accent: n }), withoutName: 'Afternoon canvas is open' },
  { withName: (n) => ({ lead: 'Back in the flow, ', accent: n }), withoutName: 'Let’s turn a draft into real' },
  { withName: (n) => ({ lead: 'Quick reset, ', accent: n, trail: '?' }), withoutName: 'Fresh angle for the afternoon' },
  { withName: (n) => ({ lead: 'Building steadily, ', accent: n }), withoutName: 'Steady progress beats haste' },
  { withName: (n) => ({ lead: 'What are we solving, ', accent: n, trail: '?' }), withoutName: 'What’s worth cracking next?' },
  { withName: (n) => ({ lead: 'On a roll today, ', accent: n, trail: '?' }), withoutName: 'Sharp focus, open desk' },
];

const EVENING_TEMPLATES: GreetingTemplate[] = [
  { withName: (n) => ({ lead: 'Evening session, ', accent: n }), withoutName: 'Evening studio is open' },
  { withName: (n) => ({ lead: 'Good evening, ', accent: n }), withoutName: 'Good evening — let’s create' },
  { withName: (n) => ({ lead: 'Winding down, ', accent: n, trail: '?' }), withoutName: 'Winding down or gearing up?' },
  { withName: (n) => ({ lead: 'Time to tinker, ', accent: n }), withoutName: 'Prime building hours' },
  { withName: (n) => ({ lead: 'Quiet evening, ', accent: n }), withoutName: 'Quiet evening, sharp focus' },
  { withName: (n) => ({ lead: 'Side-project hour, ', accent: n }), withoutName: 'Unwind with a side project' },
  { withName: (n) => ({ lead: 'Closing loops, ', accent: n, trail: '?' }), withoutName: 'Closing loops or starting fresh?' },
  { withName: (n) => ({ lead: 'Golden hour ideas, ', accent: n }), withoutName: 'Golden hour for new ideas' },
  { withName: (n) => ({ lead: 'What’s on tonight, ', accent: n, trail: '?' }), withoutName: 'What’s worth exploring tonight?' },
  { withName: (n) => ({ lead: 'Evening, ', accent: n, trail: ' — ready?' }), withoutName: 'Let’s wrap something up' },
  { withName: (n) => ({ lead: 'After the rush, ', accent: n }), withoutName: 'Calm evening, open workspace' },
  { withName: (n) => ({ lead: 'Glad you’re back, ', accent: n }), withoutName: 'One more spark before night' },
  { withName: (n) => ({ lead: 'Tonight’s canvas, ', accent: n }), withoutName: 'Ready for a focused sprint?' },
  { withName: (n) => ({ lead: 'Settling in, ', accent: n, trail: '?' }), withoutName: 'Settling in for good work' },
];

const DAY_SPECIAL_TEMPLATES: Partial<Record<number, GreetingTemplate[]>> = {
  0: [
    { withName: (n) => ({ lead: 'Slow Sunday ideas, ', accent: n }), withoutName: 'Slow Sunday brainstorming' },
    { withName: (n) => ({ lead: 'Easy Sunday session, ', accent: n }), withoutName: 'Planning the week ahead?' },
  ],
  1: [
    { withName: (n) => ({ lead: 'Fresh week, ', accent: n }), withoutName: 'Fresh week, clean slate' },
    { withName: (n) => ({ lead: 'Monday momentum, ', accent: n }), withoutName: 'Let’s set the pace for Monday' },
  ],
  3: [
    { withName: (n) => ({ lead: 'Midweek push, ', accent: n }), withoutName: 'Midweek momentum' },
  ],
  5: [
    { withName: (n) => ({ lead: 'Friday energy, ', accent: n }), withoutName: 'Friday shipping energy' },
    { withName: (n) => ({ lead: 'Almost the weekend, ', accent: n }), withoutName: 'One strong finish for Friday' },
  ],
  6: [
    { withName: (n) => ({ lead: 'Weekend lab is open, ', accent: n }), withoutName: 'Weekend lab is open' },
    { withName: (n) => ({ lead: 'Saturday build time, ', accent: n }), withoutName: 'No deadlines — just curiosity' },
  ],
};

const OMNIX_TEMPLATES: GreetingTemplate[] = [
  { withName: (n) => ({ lead: 'Sculpt something in 3D, ', accent: n }), withoutName: 'Sculpt something in 3D' },
  { withName: (n) => ({ lead: 'Shape the mesh, ', accent: n }), withoutName: 'From idea to solid geometry' },
  { withName: (n) => ({ lead: 'Omnix studio is ready, ', accent: n }), withoutName: 'Build in three dimensions' },
  { withName: (n) => ({ lead: 'Draft a silhouette, ', accent: n }), withoutName: 'Clean topology starts here' },
  { withName: (n) => ({ lead: 'Ready to model, ', accent: n, trail: '?' }), withoutName: 'Ready to model in Omnix' },
  { withName: (n) => ({ lead: 'Let’s extrude an idea, ', accent: n }), withoutName: 'Precision meshes and live scenes' },
];

const INCOGNITO_TEMPLATES: GreetingTemplate[] = [
  { withName: () => ({ lead: 'Off the record' }), withoutName: 'Off the record' },
  { withName: () => ({ lead: 'Clean slate — nothing saved' }), withoutName: 'Clean slate — nothing saved' },
  { withName: () => ({ lead: 'Private sketchpad open' }), withoutName: 'Private sketchpad open' },
  { withName: () => ({ lead: 'Think freely, leave no trace' }), withoutName: 'Think freely, leave no trace' },
  { withName: () => ({ lead: 'Temporary session ready' }), withoutName: 'Temporary session ready' },
  { withName: () => ({ lead: 'Just passing through?' }), withoutName: 'Just passing through?' },
];

const PROJECT_TEMPLATES: Array<(project: string) => { lead: string; accent: string; trail?: string }> = [
  (p) => ({ lead: 'Back inside ', accent: p }),
  (p) => ({ lead: 'Picking up ', accent: p }),
  (p) => ({ lead: 'Focused on ', accent: p }),
  (p) => ({ lead: 'Inside ', accent: p, trail: ' — what’s next?' }),
  (p) => ({ lead: 'Building out ', accent: p }),
];

const SUBTITLES = [
  'Ask a question, debug a function, or start a fresh draft.',
  'Code, reason, write, or model in 3D — your call.',
  'Drop a file, paste a snippet, or sketch a rough idea.',
  'Clear thinking and fast builds, right when you need them.',
  'Turn a half-formed note into something finished.',
  'Work through a tough problem or explore a new direction.',
  'Switch models anytime from the header — from Onyx to Omnix.',
  'Ready for quick answers or deep multi-step work.',
  'Start from scratch or pick up a thread from earlier.',
  'Built for coding, writing, solving, and spatial design.',
  'No noise, no fluff — just a sharp place to think.',
  'Draft a plan, write the script, or test an idea.',
  'Need a fresh perspective? Toss the problem here.',
  'From quick lookups to full app builds in Coden.',
  'Bring the messy draft — let’s sharpen it together.',
  'One workspace for everyday chats, code, and 3D.',
  'What problem deserves your attention right now?',
  'Think it through, build it out, refine the details.',
];

const OMNIX_SUBTITLES = [
  'Describe a form to generate clean .obj, .stl, or .ply geometry.',
  'Ask for an interactive Three.js scene with lighting and motion.',
  'Dial in proportions, wall thickness, and CAD-ready topology.',
  'Switch presets, orbit, and export right inside the 3D preview.',
];

const INCOGNITO_SUBTITLES = [
  'Nothing from this chat is written to your history.',
  'Explore freely — closing this chat wipes the slate.',
  'A temporary room for quick tests and private thoughts.',
];

const PROJECT_SUBTITLES = [
  'All instructions and context from this project are active.',
  'Keep related drafts, code, and decisions under one roof.',
  'Pick up where your last project thread left off.',
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getTimeBucket(hour: number): {
  key: 'night' | 'morning' | 'afternoon' | 'evening';
  label: string;
} {
  if (hour < 5) return { key: 'night', label: 'Late night' };
  if (hour < 12) return { key: 'morning', label: 'Morning' };
  if (hour < 18) return { key: 'afternoon', label: 'Afternoon' };
  return { key: 'evening', label: 'Evening' };
}

function readLastKey(): string {
  try {
    return localStorage.getItem(LAST_GREETING_KEY) || '';
  } catch {
    return '';
  }
}

function writeLastKey(key: string): void {
  try {
    localStorage.setItem(LAST_GREETING_KEY, key);
  } catch {
    // Ignore storage errors
  }
}

function pickRandomIndex(length: number, avoidIndex?: number): number {
  if (length <= 1) return 0;
  let idx = Math.floor(Math.random() * length);
  if (avoidIndex !== undefined && idx === avoidIndex) {
    idx = (idx + 1 + Math.floor(Math.random() * (length - 1))) % length;
  }
  return idx;
}

export function pickNeoGreeting(options: {
  userName?: string;
  isIncognito?: boolean;
  projectName?: string;
  mode?: NeoMode;
  forceNew?: boolean;
  previousText?: string;
}): GreetingPayload {
  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours();
  const bucket = getTimeBucket(hour);
  const weekday = WEEKDAYS[day] ?? '';
  const cleanName = (options.userName || '').trim();
  const cleanProject = (options.projectName || '').trim();

  if (options.isIncognito) {
    const idx = pickRandomIndex(INCOGNITO_TEMPLATES.length);
    const picked = INCOGNITO_TEMPLATES[idx] ?? INCOGNITO_TEMPLATES[0];
    const subIdx = pickRandomIndex(INCOGNITO_SUBTITLES.length);
    const text = picked.withoutName;
    if (options.previousText === text && INCOGNITO_TEMPLATES.length > 1) {
      const next = INCOGNITO_TEMPLATES[(idx + 1) % INCOGNITO_TEMPLATES.length];
      return {
        lead: next.withoutName,
        fullText: next.withoutName,
        subtitle: INCOGNITO_SUBTITLES[(subIdx + 1) % INCOGNITO_SUBTITLES.length],
        contextLabel: 'Temporary session · Nothing saved',
      };
    }
    return {
      lead: text,
      fullText: text,
      subtitle: INCOGNITO_SUBTITLES[subIdx],
      contextLabel: 'Temporary session · Nothing saved',
    };
  }

  if (cleanProject) {
    const idx = pickRandomIndex(PROJECT_TEMPLATES.length);
    const parts = PROJECT_TEMPLATES[idx](cleanProject);
    const full = `${parts.lead}${parts.accent}${parts.trail ?? ''}`;
    const subIdx = pickRandomIndex(PROJECT_SUBTITLES.length);
    return {
      lead: parts.lead,
      accent: parts.accent,
      trail: parts.trail,
      fullText: full,
      subtitle: PROJECT_SUBTITLES[subIdx],
      contextLabel: `${weekday} · Project workspace`,
    };
  }

  if (options.mode === 'omnix') {
    const last = readLastKey();
    let idx = pickRandomIndex(OMNIX_TEMPLATES.length);
    if (`omnix:${idx}` === last || (options.previousText && OMNIX_TEMPLATES[idx].withoutName === options.previousText)) {
      idx = (idx + 1) % OMNIX_TEMPLATES.length;
    }
    writeLastKey(`omnix:${idx}`);
    const tpl = OMNIX_TEMPLATES[idx];
    const parts = cleanName ? tpl.withName(cleanName) : { lead: tpl.withoutName };
    const full = `${parts.lead}${parts.accent ?? ''}${parts.trail ?? ''}`;
    return {
      ...parts,
      fullText: full,
      subtitle: OMNIX_SUBTITLES[pickRandomIndex(OMNIX_SUBTITLES.length)],
      contextLabel: `NEO Omnix · 3D modeling`,
    };
  }

  const basePool =
    bucket.key === 'night'
      ? LATE_NIGHT_TEMPLATES
      : bucket.key === 'morning'
        ? MORNING_TEMPLATES
        : bucket.key === 'afternoon'
          ? AFTERNOON_TEMPLATES
          : EVENING_TEMPLATES;

  const dayExtras = DAY_SPECIAL_TEMPLATES[day] ?? [];
  const pool = [...basePool, ...dayExtras];

  const lastKey = readLastKey();
  const lastMatch = lastKey.startsWith(`${bucket.key}:`)
    ? Number.parseInt(lastKey.slice(bucket.key.length + 1), 10)
    : undefined;

  let idx = pickRandomIndex(
    pool.length,
    Number.isFinite(lastMatch) ? lastMatch : undefined
  );

  // Also avoid matching the immediately visible greeting on shuffle
  if (options.forceNew && options.previousText) {
    const candidate = cleanName
      ? (() => {
          const p = pool[idx].withName(cleanName);
          return `${p.lead}${p.accent ?? ''}${p.trail ?? ''}`;
        })()
      : pool[idx].withoutName;
    if (candidate === options.previousText) {
      idx = (idx + 1) % pool.length;
    }
  }

  writeLastKey(`${bucket.key}:${idx}`);
  const tpl = pool[idx];
  const parts = cleanName ? tpl.withName(cleanName) : { lead: tpl.withoutName };
  const full = `${parts.lead}${parts.accent ?? ''}${parts.trail ?? ''}`;
  const sub = SUBTITLES[pickRandomIndex(SUBTITLES.length)];

  return {
    ...parts,
    fullText: full,
    subtitle: sub,
    contextLabel: `${weekday} · ${bucket.label}`,
  };
}
