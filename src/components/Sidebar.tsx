import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Layers,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  Moon,
  Sun,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import type { AppView, Conversation, ThemeMode } from '../types/chat';
import { groupConversations } from '../utils/storage';
import { NeoMark } from './NeoMark';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  isOpen: boolean;
  isMobileOpen: boolean;
  theme: ThemeMode;
  userName: string;
  hideNameAction?: boolean;
  onEditName: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onTogglePin: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onExportChat: (id: string) => void;
  onClearAll: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onCloseDesktop: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  conversations,
  activeId,
  activeView,
  onChangeView,
  isOpen,
  isMobileOpen,
  theme,
  userName,
  hideNameAction = false,
  onEditName,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onTogglePin,
  onDeleteChat,
  onExportChat,
  onClearAll,
  onToggleTheme,
  onOpenSettings,
  onCloseDesktop,
  onCloseMobile,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  useEffect(() => {
    const handleClickOutside = () => {
      setMenuId(null);
      setConfirmClear(false);
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const visible = conversations.filter((c) => !c.isIncognito);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return visible;
    return visible.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const groups = useMemo(() => groupConversations(filtered), [filtered]);

  const commitRename = (id: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
    setDraftTitle('');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full w-[264px] bg-[#E2EBF7] dark:bg-[#101B30] border-r border-[#C8D8EE] dark:border-[#223863] select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-2.5">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="inline-flex items-center gap-2.5 px-1.5 py-1 rounded-lg hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] transition-colors"
        >
          <NeoMark className="w-6 h-6" />
          <span className="font-editorial text-[19px] font-medium tracking-[-0.02em] text-[#0F1B33] dark:text-[#E9F1FF] leading-none">
            Neo
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseDesktop();
            onCloseMobile();
          }}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] transition-colors"
          aria-label="Close sidebar"
          title="Close sidebar"
        >
          <PanelLeftClose className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* Primary views switcher */}
      <div className="px-3 pb-2 space-y-0.5">
        {(
          [
            { id: 'chat', label: 'Chat', Icon: MessageSquare },
            { id: 'projects', label: 'Projects', Icon: Layers },
            { id: 'coden', label: 'Coden', Icon: Code2 },
            { id: 'artifacts', label: 'Artifacts', Icon: Copy },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onChangeView(id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] font-medium transition-colors ${
                active
                  ? 'bg-[#C8D8EE] dark:bg-[#1D3057] text-[#1D4ED8] dark:text-[#EEF4FF]'
                  : 'text-[#263B63] dark:text-[#A9C2ED] hover:bg-[#D4E1F3] dark:hover:bg-[#192A4C] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Primary New Chat button */}
      <div className="px-3 pb-2.5">
        <button
          type="button"
          onClick={() => {
            onChangeView('chat');
            onNewChat();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] bg-[#FFFFFF] dark:bg-[#1A2B4D] border border-[#BED1EB] dark:border-[#2B477D] hover:border-[#9BB5DC] dark:hover:border-[#3F61A3] hover:bg-[#F4F8FE] dark:hover:bg-[#223863] transition-colors"
        >
          <Plus className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
          <span className="whitespace-nowrap">New chat</span>
        </button>
      </div>

      {/* Search */}
      {conversations.length > 0 && (
        <div className="px-3 pb-2">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-[#6B82A9] dark:text-[#5975A5] absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats"
              aria-label="Search chats"
              className="w-full pl-8 pr-7 py-1.5 rounded-md bg-transparent hover:bg-[#D4E1F3]/70 dark:hover:bg-[#1C2F54] focus:bg-[#FFFFFF] dark:focus:bg-[#182848] border border-transparent focus:border-[#A4BCE0] dark:focus:border-[#385896] text-[13px] text-[#0F1B33] dark:text-[#E1EBFF] placeholder:text-[#6B82A9] dark:placeholder:text-[#5975A5] outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 p-0.5 rounded text-[#6B82A9] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Conversation list */}
      <nav aria-label="Chat history" className="flex-1 min-h-0 overflow-y-auto px-2 py-1 space-y-4">
        {groups.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-[12.5px] text-[#5E759D] dark:text-[#6683B5]">
              {searchQuery ? 'No matching chats.' : 'Your conversations will appear here.'}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <h3 className="px-2.5 mb-1 text-[11.5px] font-medium text-[#5E759D] dark:text-[#6683B5]">
                {group.label}
              </h3>
              <ul className="space-y-0.5">
                {group.items.map((conv) => {
                  const isActive = conv.id === activeId;
                  const isEditing = conv.id === editingId;
                  const isMenuOpen = conv.id === menuId;

                  return (
                    <li key={conv.id} className="relative group">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename(conv.id);
                          }}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFFFFF] dark:bg-[#1C2F54] border border-[#1D4ED8] dark:border-[#3B82F6]"
                        >
                          <input
                            ref={editInputRef}
                            type="text"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            onBlur={() => commitRename(conv.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            className="flex-1 min-w-0 bg-transparent text-[13px] text-[#0F1B33] dark:text-[#E1EBFF] outline-none"
                          />
                          <button
                            type="submit"
                            onMouseDown={(e) => e.preventDefault()}
                            className="p-0.5 text-[#1D4ED8] dark:text-[#60A5FA]"
                            aria-label="Save title"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <div className="relative flex items-center">
                          <button
                            type="button"
                            onClick={() => {
                              onChangeView('chat');
                              onSelectChat(conv.id);
                              onCloseMobile();
                            }}
                            className={`w-full flex items-center gap-2 pl-2.5 pr-8 py-1.5 rounded-lg text-left text-[13.5px] leading-snug transition-colors ${
                              isActive
                                ? 'bg-[#C5D6EE] dark:bg-[#20355E] text-[#0B1220] dark:text-[#EEF4FF] font-medium'
                                : 'text-[#263B63] dark:text-[#A9C2ED] hover:bg-[#D3E0F2] dark:hover:bg-[#192A4C] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
                            }`}
                          >
                            {conv.pinned && (
                              <Pin className="w-3 h-3 text-[#4D658F] dark:text-[#7492C5] shrink-0" />
                            )}
                            <span className="truncate">{conv.title}</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuId(isMenuOpen ? null : conv.id);
                            }}
                            aria-label={`Options for ${conv.title}`}
                            className={`absolute right-1 inline-flex items-center justify-center w-6 h-6 rounded-md text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#B2C8E6] dark:hover:bg-[#304D87] transition-opacity ${
                              isMenuOpen || isActive
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                            }`}
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {isMenuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-1 top-full mt-1 z-40 w-44 rounded-lg border border-[#BED1EB] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#1A2B4D] shadow-lg py-1"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onTogglePin(conv.id);
                              setMenuId(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-1.5 text-[12.5px] text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E5EDF8] dark:hover:bg-[#274173]"
                          >
                            {conv.pinned ? (
                              <>
                                <PinOff className="w-3.5 h-3.5 text-[#4D658F] dark:text-[#7F9FD4]" />
                                <span>Unpin</span>
                              </>
                            ) : (
                              <>
                                <Pin className="w-3.5 h-3.5 text-[#4D658F] dark:text-[#7F9FD4]" />
                                <span>Pin</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDraftTitle(conv.title);
                              setEditingId(conv.id);
                              setMenuId(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-1.5 text-[12.5px] text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E5EDF8] dark:hover:bg-[#274173]"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#4D658F] dark:text-[#7F9FD4]" />
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onExportChat(conv.id);
                              setMenuId(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-1.5 text-[12.5px] text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E5EDF8] dark:hover:bg-[#274173]"
                          >
                            <Download className="w-3.5 h-3.5 text-[#4D658F] dark:text-[#7F9FD4]" />
                            <span>Export Markdown</span>
                          </button>
                          <div className="my-1 border-t border-[#DAE5F5] dark:border-[#2A457A]" />
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteChat(conv.id);
                              setMenuId(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-1.5 text-[12.5px] text-[#B42318] dark:text-[#F07D73] hover:bg-[#FEECEB] dark:hover:bg-[#3A2221]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </nav>

      {/* Footer controls */}
      <div className="px-2.5 py-2.5 border-t border-[#C8D8EE] dark:border-[#223863] space-y-0.5">
        {!hideNameAction && (
          <button
            type="button"
            onClick={() => {
              onEditName();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] text-[#263B63] dark:text-[#A9C2ED] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <UserRound className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
              <span className="truncate font-medium">
                {userName || 'Set your name'}
              </span>
            </span>
            <Pencil className="w-3.5 h-3.5 opacity-60 shrink-0" />
          </button>
        )}

        <PWAInstallButton />

        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] text-[#263B63] dark:text-[#A9C2ED] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] transition-colors"
        >
          <span className="inline-flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#D9A15B]" />
            ) : (
              <Moon className="w-4 h-4 text-[#4D658F]" />
            )}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-[#263B63] dark:text-[#A9C2ED] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] transition-colors"
        >
          <Settings className="w-4 h-4 text-[#4D658F] dark:text-[#7F9FD4] shrink-0" />
          <span>Settings</span>
        </button>

        {conversations.some((c) => !c.isIncognito) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (confirmClear) {
                onClearAll();
                setConfirmClear(false);
              } else {
                setConfirmClear(true);
              }
            }}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors ${
              confirmClear
                ? 'bg-[#FEECEB] dark:bg-[#3A2221] text-[#B42318] dark:text-[#F07D73] font-medium'
                : 'text-[#4D658F] dark:text-[#7492C5] hover:bg-[#D0DEF1] dark:hover:bg-[#1D3057] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{confirmClear ? 'Click again to clear all' : 'Clear history'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden md:block h-full shrink-0 overflow-hidden transition-[width] duration-200 ease-out ${
          isOpen ? 'w-[264px]' : 'w-0'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px] animate-neo-backdrop-in"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
