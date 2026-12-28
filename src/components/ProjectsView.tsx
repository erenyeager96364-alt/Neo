import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Layers,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { Conversation, Project } from '../types/chat';

interface ProjectsViewProps {
  projects: Project[];
  conversations: Conversation[];
  onCreateProject: (data: { name: string; description: string; instructions: string }) => Project;
  onUpdateProject: (id: string, data: { name: string; description: string; instructions: string }) => void;
  onDeleteProject: (id: string) => void;
  onSelectChat: (id: string) => void;
  onStartChatInProject: (projectId: string) => void;
}

function formatRelativeDate(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function ProjectsView({
  projects,
  conversations,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onSelectChat,
  onStartChatInProject,
}: ProjectsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) ?? null,
    [projects, selectedId]
  );

  const projectChatsMap = useMemo(() => {
    const map = new Map<string, Conversation[]>();
    for (const conv of conversations) {
      if (!conv.projectId || conv.isIncognito) continue;
      const list = map.get(conv.projectId) ?? [];
      list.push(conv);
      map.set(conv.projectId, list);
    }
    return map;
  }, [conversations]);

  const openCreateForm = () => {
    setEditingProject(null);
    setName('');
    setDescription('');
    setInstructions('');
    setIsFormOpen(true);
  };

  const openEditForm = (project: Project) => {
    setEditingProject(project);
    setName(project.name);
    setDescription(project.description);
    setInstructions(project.instructions);
    setIsFormOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim();
    if (!cleanedName) return;
    const payload = {
      name: cleanedName,
      description: description.trim(),
      instructions: instructions.trim(),
    };
    if (editingProject) {
      onUpdateProject(editingProject.id, payload);
    } else {
      const created = onCreateProject(payload);
      setSelectedId(created.id);
    }
    setIsFormOpen(false);
    setEditingProject(null);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 sm:px-6 pt-4 pb-32">
      <div className="w-full max-w-[960px] mx-auto">
        {selectedProject ? (
          <div className="animate-neo-fade-up">
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setConfirmDeleteId(null);
              }}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4D658F] dark:text-[#89A9DC] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] transition-colors mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All projects</span>
            </button>

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#C8D8EE] dark:border-[#223863]">
              <div className="min-w-0">
                <h1 className="font-editorial text-[clamp(1.65rem,3vw,2.2rem)] font-normal tracking-[-0.025em] text-[#0F1B33] dark:text-[#EEF4FF] leading-tight">
                  {selectedProject.name}
                </h1>
                {selectedProject.description && (
                  <p className="mt-1.5 text-[14.5px] text-[#4D658F] dark:text-[#89A9DC] max-w-[60ch]">
                    {selectedProject.description}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2 text-[12.5px] text-[#5E759D] dark:text-[#7492C5] tabular-nums">
                  <span>
                    {(projectChatsMap.get(selectedProject.id) ?? []).length}{' '}
                    {(projectChatsMap.get(selectedProject.id) ?? []).length === 1
                      ? 'chat'
                      : 'chats'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Updated {formatRelativeDate(selectedProject.updatedAt)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => openEditForm(selectedProject)}
                  className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-full border border-[#C8D8EE] dark:border-[#2A457A] bg-[#FFFFFF] dark:bg-[#13203A] text-[13px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E6EEF9] dark:hover:bg-[#1C2F54] transition-colors whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartChatInProject(selectedProject.id)}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] text-[#FFFFFF] text-[13px] font-medium transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>New chat</span>
                </button>
              </div>
            </div>

            {selectedProject.instructions && (
              <div className="mt-6 rounded-2xl border border-[#C8D8EE] dark:border-[#223863] bg-[#FFFFFF] dark:bg-[#13203A] p-4 sm:p-5">
                <h2 className="text-[12.5px] font-medium text-[#5E759D] dark:text-[#7F9FD4] mb-1.5">
                  Project instructions
                </h2>
                <p className="text-[14px] leading-relaxed text-[#0F1B33] dark:text-[#E1EBFF] whitespace-pre-wrap">
                  {selectedProject.instructions}
                </p>
              </div>
            )}

            <div className="mt-6">
              <h2 className="text-[13px] font-medium text-[#5E759D] dark:text-[#7F9FD4] mb-3">
                Conversations
              </h2>
              {(projectChatsMap.get(selectedProject.id) ?? []).length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#BED1EB] dark:border-[#274173] py-12 px-4 text-center">
                  <MessageSquare className="w-6 h-6 mx-auto text-[#6B82A9] dark:text-[#5D79AA] mb-2" />
                  <p className="text-[14px] text-[#4D658F] dark:text-[#89A9DC]">
                    No conversations in this project yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => onStartChatInProject(selectedProject.id)}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-[#DCE9FF] dark:bg-[#1A3670] text-[#1D4ED8] dark:text-[#93C5FD] text-[13px] font-medium hover:opacity-90 transition-opacity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Start first chat</span>
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#D7E3F4] dark:divide-[#1F345C] rounded-2xl border border-[#C8D8EE] dark:border-[#223863] bg-[#FFFFFF] dark:bg-[#13203A] overflow-hidden">
                  {(projectChatsMap.get(selectedProject.id) ?? []).map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => onSelectChat(conv.id)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#EDF3FC] dark:hover:bg-[#192B4D] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MessageSquare className="w-4 h-4 text-[#5E759D] dark:text-[#7F9FD4] shrink-0" />
                        <span className="text-[14px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] truncate">
                          {conv.title}
                        </span>
                      </div>
                      <span className="text-[12px] text-[#5E759D] dark:text-[#7492C5] shrink-0 tabular-nums">
                        {formatRelativeDate(conv.updatedAt)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8 pt-4 border-t border-[#D7E3F4] dark:border-[#1F345C] flex justify-end">
              {confirmDeleteId === selectedProject.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-[13px] text-[#B42318] dark:text-[#F07D73]">
                    Delete project? Chats remain in history.
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-3 h-9 rounded-full text-[13px] text-[#4D658F] dark:text-[#89A9DC] hover:bg-[#E6EEF9] dark:hover:bg-[#1C2F54]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteProject(selectedProject.id);
                      setConfirmDeleteId(null);
                      setSelectedId(null);
                    }}
                    className="px-3.5 h-9 rounded-full bg-[#B42318] text-white text-[13px] font-medium hover:opacity-90"
                  >
                    Confirm delete
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedProject.id)}
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full text-[13px] text-[#B42318] dark:text-[#F07D73] hover:bg-[#FEECEB] dark:hover:bg-[#3A2221] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete project</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="animate-neo-fade-up">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h1 className="font-editorial text-[clamp(1.7rem,3vw,2.25rem)] font-normal tracking-[-0.025em] text-[#0F1B33] dark:text-[#EEF4FF] leading-tight">
                  Projects
                </h1>
                <p className="mt-1 text-[14px] text-[#4D658F] dark:text-[#89A9DC]">
                  Organize related chats with custom instructions and shared context.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] text-[#FFFFFF] text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>New project</span>
              </button>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#BED1EB] dark:border-[#274173] bg-[#FFFFFF]/50 dark:bg-[#13203A]/50 py-16 px-6 text-center">
                <Layers className="w-8 h-8 mx-auto text-[#1D4ED8] dark:text-[#60A5FA] opacity-80 mb-3" />
                <h2 className="text-[16px] font-medium text-[#0F1B33] dark:text-[#EEF4FF]">
                  No projects yet
                </h2>
                <p className="mt-1.5 text-[14px] text-[#4D658F] dark:text-[#89A9DC] max-w-[40ch] mx-auto">
                  Group your coding, writing, or research chats together with tailored instructions for Neo.
                </p>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="mt-5 inline-flex items-center gap-1.5 px-5 h-10 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] text-[#FFFFFF] text-[13.5px] font-medium transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create your first project</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {projects.map((project, idx) => {
                  const count = (projectChatsMap.get(project.id) ?? []).length;
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => setSelectedId(project.id)}
                      style={{ animationDelay: `${Math.min(idx * 50, 350)}ms` }}
                      className="group flex flex-col justify-between text-left rounded-2xl border border-[#C8D8EE] dark:border-[#223863] bg-[#FFFFFF] dark:bg-[#13203A] hover:border-[#60A5FA]/70 dark:hover:border-[#4B79CE] hover:bg-[#F7FAFF] dark:hover:bg-[#172746] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(29,78,216,0.12)] dark:hover:shadow-[0_14px_30px_rgba(0,0,0,0.4)] p-5 min-h-[144px] transition-all duration-200 active:scale-[0.98] animate-neo-card-pop"
                    >
                      <div>
                        <h3 className="text-[15.5px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF] leading-snug truncate group-hover:text-[#1D4ED8] dark:group-hover:text-[#93C5FD] transition-colors">
                          {project.name}
                        </h3>
                        <p className="mt-1.5 text-[13px] text-[#4D658F] dark:text-[#89A9DC] line-clamp-2 leading-relaxed">
                          {project.description ||
                            project.instructions ||
                            'No description added yet.'}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center gap-2 text-[12px] text-[#5E759D] dark:text-[#7492C5] tabular-nums">
                        <span>
                          {count} {count === 1 ? 'chat' : 'chats'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeDate(project.updatedAt)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create / Edit Project Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px] animate-neo-backdrop-in"
          onClick={() => setIsFormOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-3xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#13203A] p-6 shadow-2xl animate-neo-pop-up"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-editorial text-[22px] text-[#0F1B33] dark:text-[#EEF4FF]">
                {editingProject ? 'Edit project' : 'New project'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Close modal"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#5E759D] dark:text-[#7F9FD4] hover:bg-[#E6EEF9] dark:hover:bg-[#1E335C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-[12.5px] font-medium text-[#4D658F] dark:text-[#89A9DC] mb-1.5">
                  Project name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. Portfolio redesign"
                  required
                  autoFocus
                  className="w-full h-11 px-3.5 rounded-xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#F4F8FE] dark:bg-[#0E1729] text-[14px] text-[#0F1B33] dark:text-[#EEF4FF] placeholder:text-[#6B82A9] dark:placeholder:text-[#5D79AA] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] outline-none"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#4D658F] dark:text-[#89A9DC] mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={140}
                  placeholder="Short note about what this project is for"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#F4F8FE] dark:bg-[#0E1729] text-[14px] text-[#0F1B33] dark:text-[#EEF4FF] placeholder:text-[#6B82A9] dark:placeholder:text-[#5D79AA] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] outline-none"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#4D658F] dark:text-[#89A9DC] mb-1.5">
                  Custom instructions for Neo
                </label>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={4}
                  maxLength={1600}
                  placeholder="Optional guidelines, tone, stack, or context Neo should remember in every chat inside this project."
                  className="w-full p-3.5 rounded-xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#F4F8FE] dark:bg-[#0E1729] text-[14px] text-[#0F1B33] dark:text-[#EEF4FF] placeholder:text-[#6B82A9] dark:placeholder:text-[#5D79AA] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] outline-none resize-none leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 h-10 rounded-full text-[13.5px] font-medium text-[#4D658F] dark:text-[#89A9DC] hover:bg-[#E6EEF9] dark:hover:bg-[#1E335C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="px-5 h-10 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] disabled:opacity-50 text-[#FFFFFF] text-[13.5px] font-medium transition-colors"
                >
                  {editingProject ? 'Save changes' : 'Create project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
