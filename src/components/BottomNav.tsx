import { Code2, Copy, Layers, MessageSquare } from 'lucide-react';
import type { AppView } from '../types/chat';

interface BottomNavProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  Icon: typeof MessageSquare;
}> = [
  { id: 'chat', label: 'Chat', Icon: MessageSquare },
  { id: 'projects', label: 'Projects', Icon: Layers },
  { id: 'coden', label: 'Coden', Icon: Code2 },
  { id: 'artifacts', label: 'Artifacts', Icon: Copy },
];

export function BottomNav({ activeView, onChangeView }: BottomNavProps) {
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeView)
  );

  return (
    <nav
      aria-label="Primary navigation"
      className="w-full max-w-[420px] mx-auto rounded-full border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF]/95 dark:bg-[#13203A]/95 backdrop-blur-md p-1.5 shadow-[0_10px_30px_rgba(15,27,51,0.12)] dark:shadow-[0_12px_34px_rgba(0,0,0,0.5)] animate-neo-composer-float [animation-delay:100ms]"
    >
      <div className="relative grid grid-cols-4">
        {/* Gliding active pill indicator */}
        <div
          aria-hidden="true"
          style={{
            width: '25%',
            transform: `translateX(${activeIndex * 100}%)`,
          }}
          className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-[#DCE9FF] dark:bg-[#20355E] shadow-[0_2px_10px_rgba(29,78,216,0.14)] dark:shadow-[0_2px_14px_rgba(59,130,246,0.22)] transition-transform duration-350 ease-[cubic-bezier(0.34,1.36,0.64,1)]"
        />

        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeView(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative z-10 min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-full px-1.5 py-1.5 transition-colors duration-200 active:scale-[0.94] whitespace-nowrap ${
                active
                  ? 'text-[#1D4ED8] dark:text-[#EEF4FF]'
                  : 'text-[#5E759D] dark:text-[#89A9DC] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
              }`}
            >
              <Icon
                key={active ? `${id}-active` : id}
                className={`w-[18px] h-[18px] stroke-[1.9] shrink-0 transition-transform duration-200 ${
                  active ? 'animate-neo-icon-pop' : ''
                }`}
              />
              <span className="text-[11px] font-medium leading-none tracking-[-0.01em]">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
