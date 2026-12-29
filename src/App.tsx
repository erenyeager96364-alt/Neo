import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Bot,
  Code2,
  Ghost,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Settings,
  Sun,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  normalizeEffort,
  normalizeNeoModel,
  type AppView,
  type Attachment,
  type CodeArtifact,
  type CodenFile,
  type Conversation,
  type EffortLevel,
  type Message,
  type NeoMode,
  type NeoModelId,
  type Project,
  type ThemeMode,
  type WebSource,
} from './types/chat';
import {
  createId,
  downloadTextFile,
  fallbackTitleFromPrompt,
  formatConversationAsMarkdown,
  hasSeenNamePrompt,
  loadCodenFiles,
  loadConversations,
  loadProjects,
  loadTheme,
  loadUserName,
  markNamePromptDismissed,
  saveCodenFiles,
  saveConversations,
  saveProjects,
  saveTheme,
  saveUserName,
} from './utils/storage';
import { extractArtifactsFromMessages } from './utils/artifacts';
import { calculateContextWindow } from './utils/contextWindow';
import {
  applyServerNeoToAiReset,
  clearLocalNeoToAiSession,
  detectClientAiAgent,
  formatCountdown,
  getNeoResetTokenFromUrl,
  getNeoToAiTargetFromUrl,
  getOrCreateNeoToAiSession,
  getRemainingNeoToAiMs,
  type NeoToAiSession,
} from './utils/neoToAi';
import {
  isSpeechSupported,
  loadVoiceEnabled,
  loadVoiceName,
  primeNeoSpeech,
  saveVoiceEnabled,
  saveVoiceName,
  speakNeoText,
  stopNeoSpeech,
} from './utils/voice';
import { Sidebar } from './components/Sidebar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { MessageItem } from './components/MessageItem';
import { Composer } from './components/Composer';
const ArtifactPanel = lazy(() =>
  import('./components/ArtifactPanel').then((m) => ({ default: m.ArtifactPanel }))
);
const CodenWorkspace = lazy(() =>
  import('./components/CodenWorkspace').then((m) => ({ default: m.CodenWorkspace }))
);
import { LoadingScreen } from './components/LoadingScreen';
import { NamePrompt } from './components/NamePrompt';
import { BottomNav } from './components/BottomNav';
import { ProjectsView } from './components/ProjectsView';
import { ArtifactsGallery } from './components/ArtifactsGallery';
import { ModelSwitcher } from './components/ModelSwitcher';
import { ContextWindowButton } from './components/ContextWindowButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsModal } from './components/SettingsModal';

interface StreamEventPayload {
  type: 'delta' | 'thought' | 'sources' | 'notice' | 'done' | 'error';
  text?: string;
  message?: string;
  sources?: WebSource[];
  webUsed?: boolean;
  neoToAiExpired?: boolean;
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [codenFiles, setCodenFiles] = useState<CodenFile[]>(() => loadCodenFiles());
  const [userName, setUserName] = useState<string>(() => loadUserName());
  const [showNamePrompt, setShowNamePrompt] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<AppView>('chat');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pendingProjectId, setPendingProjectId] = useState<string | null>(null);
  const [isIncognito, setIsIncognito] = useState<boolean>(false);
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => loadVoiceEnabled());
  const [voiceName, setVoiceName] = useState<string>(() => loadVoiceName());
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [model, setModel] = useState<NeoModelId>(() => {
    if (detectClientAiAgent()) {
      return getNeoToAiTargetFromUrl().model ?? 'onyx';
    }
    return 'onyx';
  });
  const [mode, setMode] = useState<NeoMode>(() => {
    if (detectClientAiAgent()) {
      return getNeoToAiTargetFromUrl().mode ?? 'general';
    }
    return 'general';
  });
  const [effort, setEffort] = useState<EffortLevel>('low');
  const [webSearch, setWebSearch] = useState(false);
  const [imageMode, setImageMode] = useState(false);

  const [isStreaming, setIsStreaming] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [activeArtifact, setActiveArtifact] = useState<CodeArtifact | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isStandaloneApp, setIsStandaloneApp] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const nav = navigator as Navigator & { standalone?: boolean };
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      nav.standalone === true ||
      document.referrer.startsWith('android-app://')
    );
  });
  const [isExpanded, setIsExpanded] = useState(false);
  const [neoToAiSession, setNeoToAiSession] = useState<NeoToAiSession | null>(() =>
    detectClientAiAgent() ? getOrCreateNeoToAiSession() : null
  );
  const [sessionContextChecked, setSessionContextChecked] = useState<boolean>(false);
  const [neoToAiRemainingMs, setNeoToAiRemainingMs] = useState<number>(() =>
    neoToAiSession ? getRemainingNeoToAiMs(neoToAiSession) : 0
  );

  const neoToAiActive = Boolean(neoToAiSession);
  const neoToAiExpired = sessionContextChecked && neoToAiActive && neoToAiRemainingMs <= 0;

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const voiceEnabledRef = useRef(voiceEnabled);
  const voiceNameRef = useRef(voiceName);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
    saveVoiceEnabled(voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    voiceNameRef.current = voiceName;
    saveVoiceName(voiceName);
  }, [voiceName]);

  useEffect(() => {
    return () => {
      stopNeoSpeech();
    };
  }, []);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const activeProject = useMemo(() => {
    const pid = activeConversation?.projectId ?? pendingProjectId;
    if (!pid) return null;
    return projects.find((p) => p.id === pid) ?? null;
  }, [activeConversation?.projectId, pendingProjectId, projects]);

  const activeIsIncognito = activeConversation ? Boolean(activeConversation.isIncognito) : isIncognito;

  const conversationArtifacts = useMemo(
    () => (activeConversation ? extractArtifactsFromMessages(activeConversation.messages) : []),
    [activeConversation]
  );

  const contextStats = useMemo(
    () =>
      calculateContextWindow({
        model,
        messages: activeConversation?.messages ?? [],
        draftText: input,
        draftAttachments: attachments,
        projectInstructions: activeProject?.instructions,
        userName: neoToAiActive ? '' : userName,
      }),
    [
      model,
      activeConversation?.messages,
      input,
      attachments,
      activeProject?.instructions,
      neoToAiActive,
      userName,
    ]
  );

  // Sync theme class & storage
  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  // Persist non-incognito conversations
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  // Persist projects
  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  // Persist Coden workspace files
  useEffect(() => {
    saveCodenFiles(codenFiles);
  }, [codenFiles]);

  // Check server-side headers/agent signals & armed refresh tokens (timer only starts when an AI opens Neo)
  useEffect(() => {
    let cancelled = false;
    const checkContext = async () => {
      try {
        const params = new URLSearchParams();
        if (detectClientAiAgent()) {
          params.set('clientAi', '1');
        }
        const neoReset = getNeoResetTokenFromUrl();
        if (neoReset) {
          params.set('neoReset', neoReset);
        }
        const qs = params.toString();
        const res = await fetch(`/api/session-context${qs ? `?${qs}` : ''}`);
        if (res.ok) {
          const data = (await res.json()) as {
            isExternalAi?: boolean;
            resetApplied?: boolean;
            resetId?: string;
            startedAt?: number;
          };
          if (!cancelled) {
            if (data.resetApplied && data.resetId && typeof data.startedAt === 'number') {
              const session = applyServerNeoToAiReset(data.resetId, data.startedAt);
              setNeoToAiSession(session);
              setNeoToAiRemainingMs(getRemainingNeoToAiMs(session));
              setShowNamePrompt(false);
            } else if (data.isExternalAi) {
              const session = getOrCreateNeoToAiSession();
              setNeoToAiSession(session);
              setNeoToAiRemainingMs(getRemainingNeoToAiMs(session));
              setShowNamePrompt(false);
            }
          }
        }
      } catch {
        // Ignore network errors during initial detection
      } finally {
        if (!cancelled) {
          setSessionContextChecked(true);
        }
      }
    };
    void checkContext();
    return () => {
      cancelled = true;
    };
  }, []);

  // Ask the user's name once on first launch right after splash closes (disabled in Neo to AI mode)
  useEffect(() => {
    if (neoToAiActive) {
      setShowNamePrompt(false);
      return;
    }
    if (!showSplash && sessionContextChecked && !hasSeenNamePrompt()) {
      setShowNamePrompt(true);
    }
  }, [showSplash, sessionContextChecked, neoToAiActive]);

  // Track standalone app mode & fullscreen changes so Expand button never shows in installed apps
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const minimalQuery = window.matchMedia('(display-mode: minimal-ui)');
    const checkStandalone = () => {
      const nav = navigator as Navigator & { standalone?: boolean };
      const inApp =
        standaloneQuery.matches ||
        minimalQuery.matches ||
        nav.standalone === true ||
        document.referrer.startsWith('android-app://');
      setIsStandaloneApp(inApp);
    };
    const handleFullscreenChange = () => {
      const fsActive = Boolean(document.fullscreenElement);
      setIsExpanded(fsActive);
      checkStandalone();
    };
    standaloneQuery.addEventListener?.('change', checkStandalone);
    minimalQuery.addEventListener?.('change', checkStandalone);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      standaloneQuery.removeEventListener?.('change', checkStandalone);
      minimalQuery.removeEventListener?.('change', checkStandalone);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Keep activeArtifact in sync when switching chats
  useEffect(() => {
    setActiveArtifact(null);
  }, [activeId]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        handleNewChat();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
        } else if (mobileSidebarOpen) {
          setMobileSidebarOpen(false);
        } else if (activeArtifact) {
          setActiveArtifact(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    isNearBottomRef.current = true;
    setShowScrollButton(false);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance < 140;
    isNearBottomRef.current = nearBottom;
    setShowScrollButton(!nearBottom && el.scrollHeight > el.clientHeight + 80);
  }, []);

  // Auto-scroll smoothly as streaming tokens arrive
  useEffect(() => {
    if (isStreaming && isNearBottomRef.current) {
      scrollToBottom('auto');
    }
  }, [activeConversation?.messages, isStreaming, scrollToBottom]);

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setStreamingMessageId(null);
    stopNeoSpeech();
    setSpeakingMessageId(null);
  }, []);

  // Enforce strict 5-minute countdown timer when Neo to AI mode is active
  useEffect(() => {
    if (!neoToAiSession) return;
    const updateRemaining = () => {
      const remaining = getRemainingNeoToAiMs(neoToAiSession);
      setNeoToAiRemainingMs(remaining);
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 250);
    return () => window.clearInterval(timer);
  }, [neoToAiSession]);

  // Immediately stop any active stream once the 5-minute Neo to AI limit expires
  useEffect(() => {
    if (neoToAiExpired) {
      stopGeneration();
    }
  }, [neoToAiExpired, stopGeneration]);

  const handleRefreshNeoToAi = useCallback(
    async (password: string): Promise<{ shareUrl: string }> => {
      stopGeneration();
      const res = await fetch('/api/neo-to-ai/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        shareQuery?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not refresh Neo to AI timer.');
      }

      // Do NOT start the 5-minute timer in the human's browser; wait until another AI opens Neo
      clearLocalNeoToAiSession();
      setNeoToAiSession(null);
      setNeoToAiRemainingMs(0);

      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const shareQuery = data.shareQuery || '/?mode=neo-to-ai';
      return { shareUrl: `${origin}${shareQuery}` };
    },
    [stopGeneration]
  );

  const handleNewChat = useCallback(() => {
    stopGeneration();
    setActiveView('chat');
    setActiveId(null);
    setPendingProjectId(null);
    setIsIncognito(false);
    setInput('');
    setAttachments([]);
    setActiveArtifact(null);
    setShowScrollButton(false);
  }, [stopGeneration]);

  const handleToggleIncognito = useCallback(() => {
    stopGeneration();
    const next = !activeIsIncognito;
    setActiveView('chat');
    setActiveId(null);
    setPendingProjectId(null);
    setIsIncognito(next);
    setInput('');
    setAttachments([]);
    setActiveArtifact(null);
    setShowScrollButton(false);
  }, [activeIsIncognito, stopGeneration]);

  const handleStartChatInProject = useCallback(
    (projectId: string) => {
      stopGeneration();
      setActiveView('chat');
      setActiveId(null);
      setPendingProjectId(projectId);
      setIsIncognito(false);
      setInput('');
      setAttachments([]);
      setActiveArtifact(null);
      setShowScrollButton(false);
    },
    [stopGeneration]
  );

  const handleCreateProject = useCallback(
    (data: { name: string; description: string; instructions: string }): Project => {
      const now = Date.now();
      const project: Project = {
        id: createId('proj'),
        name: data.name,
        description: data.description,
        instructions: data.instructions,
        createdAt: now,
        updatedAt: now,
      };
      setProjects((prev) => [project, ...prev]);
      return project;
    },
    []
  );

  const handleUpdateProject = useCallback(
    (id: string, data: { name: string; description: string; instructions: string }) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, ...data, updatedAt: Date.now() } : p
        )
      );
    },
    []
  );

  const handleDeleteProject = useCallback(
    (id: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setConversations((prev) =>
        prev.map((c) => (c.projectId === id ? { ...c, projectId: undefined } : c))
      );
      if (pendingProjectId === id) setPendingProjectId(null);
    },
    [pendingProjectId]
  );

  const handleSaveUserName = useCallback((nextName: string) => {
    const cleaned = nextName.trim().slice(0, 60);
    setUserName(cleaned);
    saveUserName(cleaned);
    setShowNamePrompt(false);
  }, []);

  const handleSkipUserName = useCallback(() => {
    markNamePromptDismissed();
    setShowNamePrompt(false);
  }, []);

  const handleSelectChat = useCallback(
    (id: string) => {
      if (id === activeId && activeView === 'chat') return;
      stopGeneration();
      const target = conversations.find((c) => c.id === id);
      if (target) {
        setModel(normalizeNeoModel(target.model));
        setMode(target.mode);
        setEffort(normalizeEffort(target.effort ?? target.thinkingLevel));
        setWebSearch(Boolean(target.webSearch));
        setIsIncognito(Boolean(target.isIncognito));
        setPendingProjectId(target.projectId ?? null);
      }
      setActiveView('chat');
      setActiveId(id);
      setInput('');
      setAttachments([]);
      window.setTimeout(() => scrollToBottom('auto'), 20);
    },
    [activeId, activeView, conversations, stopGeneration, scrollToBottom]
  );

  const handleRenameChat = useCallback((id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title, updatedAt: Date.now() } : c))
    );
  }, []);

  const handleTogglePin = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c))
    );
  }, []);

  const handleDeleteChat = useCallback(
    (id: string) => {
      if (id === activeId) {
        stopGeneration();
        setActiveId(null);
        setActiveArtifact(null);
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
    },
    [activeId, stopGeneration]
  );

  const handleExportChat = useCallback(
    (id: string) => {
      const target = conversations.find((c) => c.id === id);
      if (!target) return;
      const md = formatConversationAsMarkdown(target);
      const slug = target.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);
      downloadTextFile(`${slug || 'neo-chat'}.md`, md, 'text/markdown;charset=utf-8');
    },
    [conversations]
  );

  const handleClearAll = useCallback(() => {
    stopGeneration();
    setConversations([]);
    setActiveId(null);
    setActiveArtifact(null);
  }, [stopGeneration]);

  const generateAutoTitle = useCallback(async (convId: string, prompt: string, reply: string) => {
    try {
      const res = await fetch('/api/title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, reply }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { title?: string | null };
      if (data.title && data.title.trim()) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, title: data.title!.trim() } : c))
        );
      }
    } catch {
      // Quietly keep fallback title
    }
  }, []);

  const streamResponse = useCallback(
    async (
      convId: string,
      historyForApi: Message[],
      assistantMessageId: string,
      selectedModel: NeoModelId,
      selectedMode: NeoMode,
      selectedEffort: EffortLevel,
      selectedWebSearch: boolean,
      shouldAutoTitle: boolean,
      firstUserPrompt: string,
      projectInstructions?: string,
      skipAutoTitle?: boolean
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);
      setStreamingMessageId(assistantMessageId);

      let accumulatedText = '';
      let accumulatedThought = '';

      const updateAssistant = (patch: Partial<Message>) => {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMessageId ? { ...m, ...patch } : m
                  ),
                }
              : c
          )
        );
      };

      try {
        const contextParts: string[] = [];
        if (userName.trim() && !neoToAiActive) {
          contextParts.push(
            `The user's name is "${userName.trim()}". Use it warmly and naturally when greeting them or opening the conversation.`
          );
        }
        if (projectInstructions && projectInstructions.trim()) {
          contextParts.push(`Project instructions:\n${projectInstructions.trim()}`);
        }
        const contextPrefix =
          contextParts.length > 0 ? `[Context: ${contextParts.join(' | ')}]\n\n` : '';

        let appliedContext = false;
        const apiMessages = historyForApi
          .filter((m) => !m.error && (m.text.trim() || (m.attachments && m.attachments.length > 0)))
          .map((m) => {
            let textPayload = m.text;
            if (!appliedContext && m.role === 'user' && contextPrefix) {
              textPayload = `${contextPrefix}${m.text}`;
              appliedContext = true;
            }
            return {
              role: m.role,
              text: textPayload,
              attachments: m.attachments?.map((a) => ({
                type: a.type,
                name: a.name,
                mimeType: a.mimeType,
                data: a.data,
                isBase64: a.isBase64,
              })),
            };
          });

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: apiMessages,
            model: selectedModel,
            mode: selectedMode,
            effort: selectedEffort,
            webSearch: selectedWebSearch,
            neoToAiMode: neoToAiActive,
            neoToAiSessionId: neoToAiSession?.sessionId,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errMsg =
            response.status === 404 || response.status === 405
              ? "Neo's backend isn't running on this host. Reinstall Neo from the published full-stack app link."
              : 'Unable to reach Neo right now. Please try again.';
          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            try {
              const errJson = (await response.json()) as {
                error?: string;
                neoToAiExpired?: boolean;
              };
              if (errJson.neoToAiExpired) {
                setNeoToAiRemainingMs(0);
              }
              if (errJson.error) errMsg = errJson.error;
            } catch {
              // Keep status-appropriate default message
            }
          }
          updateAssistant({ error: errMsg });
          return;
        }

        const resContentType = response.headers.get('content-type') || '';
        if (!resContentType.includes('text/event-stream')) {
          updateAssistant({
            error:
              "Neo's backend isn't available on this host. Open and reinstall Neo from the published app link.",
          });
          return;
        }

        if (!response.body) {
          updateAssistant({ error: 'Received an empty response stream from the server.' });
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let separatorIdx: number;
          while ((separatorIdx = buffer.indexOf('\n\n')) !== -1) {
            const rawEvent = buffer.slice(0, separatorIdx).trim();
            buffer = buffer.slice(separatorIdx + 2);

            if (!rawEvent.startsWith('data:')) continue;
            const jsonStr = rawEvent.replace(/^data:\s*/, '');
            if (!jsonStr) continue;

            let event: StreamEventPayload;
            try {
              event = JSON.parse(jsonStr) as StreamEventPayload;
            } catch {
              continue;
            }

            if (event.type === 'delta' && event.text) {
              accumulatedText += event.text;
              updateAssistant({ text: accumulatedText });
            } else if (event.type === 'thought' && event.text) {
              accumulatedThought += event.text;
              updateAssistant({ thought: accumulatedThought });
            } else if (event.type === 'notice' && event.message) {
              updateAssistant({ notice: event.message });
            } else if (event.type === 'sources' && Array.isArray(event.sources)) {
              updateAssistant({ sources: event.sources });
            } else if (event.type === 'done') {
              if (typeof event.webUsed === 'boolean') {
                updateAssistant({ webUsed: event.webUsed });
              }
            } else if (event.type === 'error') {
              if (event.neoToAiExpired) {
                setNeoToAiRemainingMs(0);
              }
              updateAssistant({
                error: event.message || 'An error occurred while generating the response.',
              });
              return;
            }
          }
        }

        if (shouldAutoTitle && !skipAutoTitle && accumulatedText.trim()) {
          void generateAutoTitle(convId, firstUserPrompt, accumulatedText);
        }
        if (voiceEnabledRef.current && accumulatedText.trim()) {
          speakNeoText(accumulatedText, {
            voiceName: voiceNameRef.current,
            onStart: () => setSpeakingMessageId(assistantMessageId),
            onEnd: () =>
              setSpeakingMessageId((cur) => (cur === assistantMessageId ? null : cur)),
            onError: () =>
              setSpeakingMessageId((cur) => (cur === assistantMessageId ? null : cur)),
          });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          if (!accumulatedText.trim() && !accumulatedThought.trim()) {
            // Remove empty assistant placeholder if aborted before any output
            setConversations((prev) =>
              prev.map((c) =>
                c.id === convId
                  ? {
                      ...c,
                      messages: c.messages.filter((m) => m.id !== assistantMessageId),
                    }
                  : c
              )
            );
          }
          return;
        }
        updateAssistant({
          error: 'Network interruption while streaming response. Please try again.',
        });
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
        setStreamingMessageId(null);
      }
    },
    [generateAutoTitle, neoToAiActive, neoToAiSession?.sessionId, userName]
  );

  const generateImageResponse = useCallback(
    async (
      convId: string,
      assistantMessageId: string,
      promptText: string,
      shouldAutoTitle: boolean,
      skipAutoTitle?: boolean
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);
      setStreamingMessageId(assistantMessageId);

      const updateAssistant = (patch: Partial<Message>) => {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMessageId ? { ...m, ...patch } : m
                  ),
                }
              : c
          )
        );
      };

      try {
        const res = await fetch('/api/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: promptText,
            steps: 4,
            neoToAiMode: neoToAiActive,
            neoToAiSessionId: neoToAiSession?.sessionId,
          }),
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => ({}))) as {
          image?: string;
          mimeType?: string;
          prompt?: string;
          error?: string;
          neoToAiExpired?: boolean;
        };
        if (data.neoToAiExpired) {
          setNeoToAiRemainingMs(0);
        }
        if (!res.ok || !data.image) {
          updateAssistant({
            isGeneratingImage: false,
            error: data.error || 'Unable to generate that image right now. Please try again.',
          });
          return;
        }
        updateAssistant({
          isGeneratingImage: false,
          generatedImage: {
            dataUrl: data.image,
            mimeType: data.mimeType || 'image/jpeg',
            prompt: data.prompt || promptText,
            createdAt: Date.now(),
          },
        });
        if (shouldAutoTitle && !skipAutoTitle) {
          void generateAutoTitle(convId, `Image: ${promptText}`, '');
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          updateAssistant({ isGeneratingImage: false });
          return;
        }
        updateAssistant({
          isGeneratingImage: false,
          error: 'Could not reach the image generator. Please try again.',
        });
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
        setStreamingMessageId(null);
      }
    },
    [generateAutoTitle, neoToAiActive, neoToAiSession?.sessionId]
  );

  const IMAGE_INTENT_RE =
    /^\s*(?:please\s+)?(?:generate|create|make|draw|paint|render|illustrate)\s+(?:me\s+)?(?:an?\s+)?(?:image|picture|photo|illustration|artwork|drawing|painting|portrait|wallpaper|logo|icon)\s+(?:of|showing|with|depicting)\s+(.+)/i;

  const sendMessage = useCallback(
    (
      overrideText?: string,
      overrideMode?: NeoMode,
      overrideModel?: NeoModelId,
      overrideEffort?: EffortLevel
    ) => {
      if (isStreaming || neoToAiExpired) return;
      const text = (overrideText ?? input).trim();
      const pendingAttachments = overrideText ? [] : attachments;
      if (!text && pendingAttachments.length === 0) return;

      stopNeoSpeech();
      setSpeakingMessageId(null);
      if (voiceEnabledRef.current) {
        primeNeoSpeech();
      }

      const effectiveModel = overrideModel ?? model;
      const effectiveMode = overrideMode ?? mode;
      const effectiveEffort = overrideEffort ?? effort;
      const now = Date.now();

      const intentMatch =
        pendingAttachments.length === 0 && effectiveMode !== 'omnix'
          ? IMAGE_INTENT_RE.exec(text)
          : null;
      const shouldGenerateImage =
        pendingAttachments.length === 0 &&
        Boolean(text) &&
        (imageMode || Boolean(intentMatch));
      const imagePromptText = imageMode
        ? text
        : intentMatch?.[1]?.trim() || text;

      const userMsg: Message = {
        id: createId('msg'),
        role: 'user',
        text,
        attachments: pendingAttachments.length > 0 ? pendingAttachments : undefined,
        createdAt: now,
        model: effectiveModel,
        mode: effectiveMode,
        effort: effectiveEffort,
      };

      const assistantMsg: Message = {
        id: createId('msg'),
        role: 'assistant',
        text: '',
        createdAt: now + 1,
        model: effectiveModel,
        mode: effectiveMode,
        effort: effectiveEffort,
        webUsed: shouldGenerateImage ? false : webSearch,
        isGeneratingImage: shouldGenerateImage || undefined,
      };

      let targetConvId: string;
      let historyForApi: Message[];
      let shouldAutoTitle = false;
      const targetProjectId = activeConversation?.projectId ?? (isIncognito ? undefined : pendingProjectId ?? undefined);
      const targetProjectInstructions = targetProjectId
        ? projects.find((p) => p.id === targetProjectId)?.instructions
        : undefined;
      const convIsIncognito = activeConversation
        ? Boolean(activeConversation.isIncognito)
        : isIncognito || neoToAiActive;

      if (!activeConversation) {
        targetConvId = createId('conv');
        shouldAutoTitle = !convIsIncognito && !neoToAiActive;
        const newConv: Conversation = {
          id: targetConvId,
          title: neoToAiActive
            ? 'Neo to AI'
            : convIsIncognito
              ? 'Temporary chat'
              : fallbackTitleFromPrompt(text || pendingAttachments[0]?.name || 'New chat'),
          messages: [userMsg, assistantMsg],
          createdAt: now,
          updatedAt: now,
          model: effectiveModel,
          mode: effectiveMode,
          effort: effectiveEffort,
          webSearch,
          projectId: targetProjectId,
          isIncognito: convIsIncognito || undefined,
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveId(targetConvId);
        historyForApi = [userMsg];
        if (targetProjectId) {
          setProjects((prev) =>
            prev.map((p) => (p.id === targetProjectId ? { ...p, updatedAt: now } : p))
          );
        }
      } else {
        targetConvId = activeConversation.id;
        historyForApi = [...activeConversation.messages, userMsg];
        setConversations((prev) =>
          prev
            .map((c) =>
              c.id === targetConvId
                ? {
                    ...c,
                    model: effectiveModel,
                    mode: effectiveMode,
                    effort: effectiveEffort,
                    webSearch,
                    updatedAt: now,
                    messages: [...c.messages, userMsg, assistantMsg],
                  }
                : c
            )
            .sort((a, b) => b.updatedAt - a.updatedAt)
        );
      }

      if (!overrideText) {
        setInput('');
        setAttachments([]);
      }
      setModel(effectiveModel);
      setMode(effectiveMode);
      setEffort(effectiveEffort);
      isNearBottomRef.current = true;
      window.setTimeout(() => scrollToBottom('smooth'), 40);

      if (shouldGenerateImage) {
        void generateImageResponse(
          targetConvId,
          assistantMsg.id,
          imagePromptText,
          shouldAutoTitle,
          convIsIncognito || neoToAiActive
        );
      } else {
        void streamResponse(
          targetConvId,
          historyForApi,
          assistantMsg.id,
          effectiveModel,
          effectiveMode,
          effectiveEffort,
          webSearch,
          shouldAutoTitle,
          text || pendingAttachments[0]?.name || '',
          targetProjectInstructions,
          convIsIncognito || neoToAiActive
        );
      }
    },
    [
      isStreaming,
      neoToAiExpired,
      neoToAiActive,
      input,
      attachments,
      model,
      mode,
      effort,
      webSearch,
      activeConversation,
      isIncognito,
      pendingProjectId,
      projects,
      scrollToBottom,
      streamResponse,
      imageMode,
      generateImageResponse,
    ]
  );

  const handleRegenerate = useCallback(
    (assistantMessageId: string) => {
      if (!activeConversation || isStreaming || neoToAiExpired) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
      if (idx <= 0) return;

      stopNeoSpeech();
      setSpeakingMessageId(null);
      if (voiceEnabledRef.current) {
        primeNeoSpeech();
      }

      const historyBefore = activeConversation.messages.slice(0, idx);
      const lastUser = [...historyBefore].reverse().find((m) => m.role === 'user');
      if (!lastUser) return;

      const targetMsg = activeConversation.messages[idx];
      const regenImageIntent =
        Boolean(targetMsg?.generatedImage) ||
        targetMsg?.isGeneratingImage !== undefined ||
        (imageMode && Boolean(lastUser.text.trim())) ||
        IMAGE_INTENT_RE.test(lastUser.text);

      const freshAssistant: Message = {
        id: createId('msg'),
        role: 'assistant',
        text: '',
        createdAt: Date.now(),
        model,
        mode,
        effort,
        webUsed: regenImageIntent ? false : webSearch,
        isGeneratingImage: regenImageIntent || undefined,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: [...historyBefore, freshAssistant],
              }
            : c
        )
      );

      isNearBottomRef.current = true;
      if (regenImageIntent) {
        const match = IMAGE_INTENT_RE.exec(lastUser.text);
        const promptForImage = targetMsg?.generatedImage?.prompt || match?.[1]?.trim() || lastUser.text;
        void generateImageResponse(
          activeConversation.id,
          freshAssistant.id,
          promptForImage,
          false,
          Boolean(activeConversation.isIncognito)
        );
        return;
      }

      const projInstructions = activeConversation.projectId
        ? projects.find((p) => p.id === activeConversation.projectId)?.instructions
        : undefined;
      void streamResponse(
        activeConversation.id,
        historyBefore,
        freshAssistant.id,
        model,
        mode,
        effort,
        webSearch,
        false,
        lastUser.text,
        projInstructions,
        Boolean(activeConversation.isIncognito)
      );
    },
    [
      activeConversation,
      isStreaming,
      neoToAiExpired,
      model,
      mode,
      effort,
      webSearch,
      imageMode,
      projects,
      streamResponse,
      generateImageResponse,
    ]
  );

  const handleEditUserMessage = useCallback(
    (messageId: string, newText: string) => {
      if (!activeConversation || isStreaming || neoToAiExpired) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === messageId);
      if (idx === -1) return;

      stopNeoSpeech();
      setSpeakingMessageId(null);
      if (voiceEnabledRef.current) {
        primeNeoSpeech();
      }

      const prior = activeConversation.messages.slice(0, idx);
      const originalUser = activeConversation.messages[idx];
      const updatedUser: Message = {
        ...originalUser,
        text: newText,
        createdAt: Date.now(),
      };
      const freshAssistant: Message = {
        id: createId('msg'),
        role: 'assistant',
        text: '',
        createdAt: Date.now() + 1,
        model,
        mode,
        effort,
        webUsed: webSearch,
      };

      const historyForApi = [...prior, updatedUser];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: [...prior, updatedUser, freshAssistant],
              }
            : c
        )
      );

      isNearBottomRef.current = true;
      const projInstructions = activeConversation.projectId
        ? projects.find((p) => p.id === activeConversation.projectId)?.instructions
        : undefined;
      void streamResponse(
        activeConversation.id,
        historyForApi,
        freshAssistant.id,
        model,
        mode,
        effort,
        webSearch,
        false,
        newText,
        projInstructions,
        Boolean(activeConversation.isIncognito)
      );
    },
    [
      activeConversation,
      isStreaming,
      neoToAiExpired,
      model,
      mode,
      effort,
      webSearch,
      projects,
      streamResponse,
    ]
  );

  const handleFeedback = useCallback(
    (messageId: string, feedback: 'up' | 'down' | null) => {
      if (!activeConversation) return;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === messageId ? { ...m, feedback } : m
                ),
              }
            : c
        )
      );
    },
    [activeConversation]
  );

  const handleToggleArtifactPanel = useCallback(() => {
    if (activeArtifact) {
      setActiveArtifact(null);
    } else if (conversationArtifacts.length > 0) {
      setActiveArtifact(conversationArtifacts[conversationArtifacts.length - 1]);
    }
  }, [activeArtifact, conversationArtifacts]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (next) {
        primeNeoSpeech();
      } else {
        stopNeoSpeech();
        setSpeakingMessageId(null);
      }
      return next;
    });
  }, []);

  const handleToggleSpeakMessage = useCallback(
    (messageId: string, text: string) => {
      if (speakingMessageId === messageId) {
        stopNeoSpeech();
        setSpeakingMessageId(null);
        return;
      }
      speakNeoText(text, {
        voiceName: voiceNameRef.current,
        onStart: () => setSpeakingMessageId(messageId),
        onEnd: () => setSpeakingMessageId((cur) => (cur === messageId ? null : cur)),
        onError: () => setSpeakingMessageId((cur) => (cur === messageId ? null : cur)),
      });
    },
    [speakingMessageId]
  );

  const handleSelectModel = useCallback((nextModel: NeoModelId) => {
    setModel(nextModel);
    setEffort(nextModel === 'onyx' ? 'low' : nextModel === 'argo' ? 'high' : 'medium');
    setMode((prev) => (prev === 'omnix' ? 'general' : prev));
  }, []);

  const handleTrimOlderMessages = useCallback(() => {
    if (!activeConversation || isStreaming) return;
    if (activeConversation.messages.length <= 4) return;
    const kept = activeConversation.messages.slice(-4);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? { ...c, messages: kept, updatedAt: Date.now() }
          : c
      )
    );
  }, [activeConversation, isStreaming]);

  const handleToggleExpand = useCallback(async () => {
    if (isStandaloneApp) return;
    const nextExpanded = !isExpanded;
    if (nextExpanded) {
      setSidebarOpen(false);
      setMobileSidebarOpen(false);
      if (document.fullscreenEnabled && !document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen();
        } catch {
          // Fall back gracefully to maximized layout in-tab
        }
      }
      setIsExpanded(true);
    } else {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // Ignore exit rejection
        }
      }
      setIsExpanded(false);
    }
  }, [isExpanded, isStandaloneApp]);

  const lastAssistantId = useMemo(() => {
    if (!activeConversation) return null;
    for (let i = activeConversation.messages.length - 1; i >= 0; i -= 1) {
      if (activeConversation.messages[i].role === 'assistant') {
        return activeConversation.messages[i].id;
      }
    }
    return null;
  }, [activeConversation]);

  return (
    <div className="flex h-dvh w-full max-w-full overflow-hidden bg-[#F0F5FC] dark:bg-[#0B1220] text-[#0F1B33] dark:text-[#E1EBFF]">
      <OfflineIndicator />
      {showSplash && <LoadingScreen onDone={() => setShowSplash(false)} />}
      {!showSplash && !neoToAiActive && showNamePrompt && (
        <NamePrompt
          initialName={userName}
          allowClose={hasSeenNamePrompt()}
          onSave={handleSaveUserName}
          onSkip={handleSkipUserName}
        />
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        userName={userName}
        hideNameAction={neoToAiActive}
        onEditName={() => {
          if (!neoToAiActive) setShowNamePrompt(true);
        }}
        hasHistory={conversations.some((c) => !c.isIncognito)}
        onClearAll={handleClearAll}
        neoToAiActive={neoToAiActive}
        neoToAiExpired={neoToAiExpired}
        neoToAiRemainingMs={neoToAiRemainingMs}
        onRefreshNeoToAi={handleRefreshNeoToAi}
        voiceEnabled={voiceEnabled}
        onToggleVoice={handleToggleVoice}
        voiceName={voiceName}
        onSelectVoiceName={setVoiceName}
      />

      <Sidebar
        conversations={conversations}
        activeId={activeId}
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          if (view === 'coden' || view === 'projects') {
            setActiveArtifact(null);
          }
        }}
        isOpen={sidebarOpen}
        isMobileOpen={mobileSidebarOpen}
        theme={theme}
        userName={userName}
        hideNameAction={neoToAiActive}
        onEditName={() => {
          if (!neoToAiActive) setShowNamePrompt(true);
        }}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onTogglePin={handleTogglePin}
        onDeleteChat={handleDeleteChat}
        onExportChat={handleExportChat}
        onClearAll={handleClearAll}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        onCloseDesktop={() => setSidebarOpen(false)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main workspace area + optional side-by-side artifact canvas */}
      <div className="flex-1 flex min-w-0 h-full overflow-hidden">
        <main className="flex-1 flex flex-col min-w-0 h-full relative">
          {/* Minimal reference-style top header */}
          <header className="flex items-center justify-between gap-3 h-[56px] px-3 sm:px-4 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Mobile staggered 2-line menu icon */}
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full text-[#263B63] dark:text-[#DCE8FF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-colors shrink-0 active:scale-95"
                aria-label="Open menu"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-[21px] h-[21px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <line x1="4" y1="9" x2="20" y2="9" />
                  <line x1="4" y1="15" x2="14" y2="15" />
                </svg>
              </button>

              {/* Desktop reopen toggle when sidebar is collapsed */}
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full text-[#263B63] dark:text-[#DCE8FF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-colors shrink-0 active:scale-95"
                  aria-label="Open menu"
                  title="Open menu"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-[20px] h-[20px]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <line x1="4" y1="9" x2="20" y2="9" />
                    <line x1="4" y1="15" x2="14" y2="15" />
                  </svg>
                </button>
              )}

              {/* Dedicated model switcher button */}
              <ModelSwitcher
                model={model}
                mode={mode}
                effort={effort}
                onSelectModel={handleSelectModel}
                onSelectMode={setMode}
                onSelectEffort={setEffort}
              />

              {/* Contextual view / chat title on wider screens */}
              {activeView === 'coden' ? (
                <div className="hidden sm:inline-flex items-center gap-1.5 min-w-0 pl-1">
                  <Terminal className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                  <h2 className="text-[14px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF] truncate">
                    Coden
                  </h2>
                </div>
              ) : activeView === 'chat' && activeConversation ? (
                <h2 className="hidden lg:block text-[14px] font-medium text-[#4D658F] dark:text-[#89A9DC] truncate pl-1">
                  {activeConversation.title}
                </h2>
              ) : null}
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
              {activeView === 'chat' && conversationArtifacts.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleArtifactPanel}
                  className={`inline-flex items-center gap-1.5 px-2.5 h-8 sm:h-9 rounded-full text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeArtifact
                      ? 'bg-[#DCE9FF] dark:bg-[#183268] text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'text-[#2F4670] dark:text-[#A6BFEA] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54]'
                  }`}
                >
                  <Code2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Canvas</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-75">
                    {conversationArtifacts.length}
                  </span>
                </button>
              )}

              {/* Context window live usage indicator */}
              <ContextWindowButton
                stats={contextStats}
                canTrim={Boolean(activeConversation && activeConversation.messages.length > 4 && !isStreaming)}
                onTrimOlder={handleTrimOlderMessages}
                onNewChat={handleNewChat}
              />

              {isSpeechSupported() && (
                <button
                  type="button"
                  data-neo-voice-toggle="true"
                  onClick={handleToggleVoice}
                  aria-pressed={voiceEnabled}
                  aria-label={voiceEnabled ? 'Turn Neo voice off' : 'Turn Neo voice on'}
                  title={voiceEnabled ? 'Neo Voice: On' : 'Neo Voice: Off'}
                  className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full transition-colors shrink-0 active:scale-95 ${
                    voiceEnabled
                      ? 'bg-[#DCE9FF] dark:bg-[#1D3E80] text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'text-[#3B527D] dark:text-[#9BB6E6] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54]'
                  }`}
                >
                  {voiceEnabled ? (
                    <Volume2 className="w-[17px] h-[17px]" />
                  ) : (
                    <VolumeX className="w-[17px] h-[17px]" />
                  )}
                </button>
              )}

              {!isStandaloneApp && (
                <button
                  type="button"
                  onClick={() => void handleToggleExpand()}
                  className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-[#3B527D] dark:text-[#9BB6E6] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-colors shrink-0 active:scale-95"
                  aria-label={isExpanded ? 'Exit full screen' : 'Expand chatbot'}
                  title={isExpanded ? 'Exit full screen' : 'Expand chatbot'}
                >
                  {isExpanded ? (
                    <Minimize2 className="w-[17px] h-[17px]" />
                  ) : (
                    <Maximize2 className="w-[17px] h-[17px]" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-[#3B527D] dark:text-[#9BB6E6] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-colors shrink-0 active:scale-95"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              >
                {theme === 'dark' ? (
                  <Sun key="sun" className="w-[18px] h-[18px] animate-neo-theme-spin" />
                ) : (
                  <Moon key="moon" className="w-[18px] h-[18px] animate-neo-theme-spin" />
                )}
              </button>

              <button
                type="button"
                data-neo-open-settings="true"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-[#3B527D] dark:text-[#9BB6E6] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54] transition-colors shrink-0 active:scale-95"
                aria-label="Open settings"
                title="Settings"
              >
                <Settings className="w-[18px] h-[18px]" />
              </button>

              <button
                type="button"
                onClick={handleToggleIncognito}
                aria-pressed={activeIsIncognito}
                className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full transition-colors shrink-0 active:scale-95 ${
                  activeIsIncognito
                    ? 'bg-[#DCE9FF] dark:bg-[#1D3E80] text-[#1D4ED8] dark:text-[#93C5FD]'
                    : 'text-[#3B527D] dark:text-[#DCE8FF] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF] hover:bg-[#DAE5F5] dark:hover:bg-[#1C2F54]'
                }`}
                aria-label={
                  activeIsIncognito ? 'Exit temporary chat' : 'Start temporary chat'
                }
                title={
                  activeIsIncognito
                    ? 'Temporary chat active (not saved)'
                    : 'Temporary chat (not saved)'
                }
              >
                <Ghost className="w-[19px] h-[19px]" />
              </button>
            </div>
          </header>

          {/* Hidden Neo to AI banner — only rendered when an external AI activates it */}
          {neoToAiActive && (
            <div
              role="status"
              aria-live="polite"
              className={`mx-3 sm:mx-4 mb-1 px-3 py-1.5 rounded-xl border text-[12px] font-medium flex flex-wrap items-center justify-between gap-2 shrink-0 ${
                neoToAiExpired
                  ? 'border-[#F2C7C3] dark:border-[#5C2A27] bg-[#FDF3F2] dark:bg-[#2A1918] text-[#9E2118] dark:text-[#F4938A]'
                  : 'border-[#BED1EB] dark:border-[#274173] bg-[#E6EFFB] dark:bg-[#13203A] text-[#1D4ED8] dark:text-[#93C5FD]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                {neoToAiExpired ? (
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {neoToAiExpired
                    ? 'Neo to AI · 5-minute limit reached. Conversation disabled.'
                    : 'Neo to AI'}
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {!neoToAiExpired && (
                  <select
                    aria-label="Select model for Neo to AI session"
                    data-neo-ai-model-select="true"
                    value={mode === 'omnix' ? 'omnix' : model}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'omnix') {
                        setMode('omnix');
                      } else {
                        handleSelectModel(val as NeoModelId);
                        if (mode === 'omnix') setMode('general');
                      }
                    }}
                    className="rounded-lg border border-[#BED1EB] dark:border-[#2D4980] bg-[#FFFFFF]/80 dark:bg-[#0F1B33] px-2 py-0.5 text-[11.5px] font-medium text-[#0F1B33] dark:text-[#EEF4FF] outline-none cursor-pointer"
                  >
                    <option value="onyx">NEO Onyx</option>
                    <option value="genesis">NEO Genesis</option>
                    <option value="argo">NEO Argo</option>
                    <option value="omnix">Neo Omnix (3D)</option>
                  </select>
                )}
                <span className="font-mono tabular-nums shrink-0">
                  {neoToAiExpired ? '0:00' : formatCountdown(neoToAiRemainingMs)}
                </span>
                {neoToAiExpired && (
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-label="Open Settings to refresh Neo to AI"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#9E2118]/35 dark:border-[#F4938A]/35 bg-[#9E2118] dark:bg-[#E05246] text-white text-[11.5px] font-semibold hover:opacity-90 transition-colors shrink-0 active:scale-95"
                  >
                    <Settings className="w-3 h-3" />
                    <span>Settings</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Main view body */}
          <div
            key={activeView}
            className="flex-1 min-h-0 flex flex-col relative overflow-hidden animate-neo-view-in"
          >
          {activeView === 'coden' ? (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden pb-[74px]">
              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center text-[13px] text-[#5E759D] dark:text-[#7F9FD4]">
                    Loading Coden…
                  </div>
                }
              >
                <CodenWorkspace
                  files={codenFiles}
                  onFilesChange={setCodenFiles}
                  model={model}
                  onModelChange={handleSelectModel}
                  effort={effort}
                  onEffortChange={setEffort}
                  darkMode={theme === 'dark'}
                  neoToAiMode={neoToAiActive}
                  neoToAiSessionId={neoToAiSession?.sessionId}
                  conversationDisabled={neoToAiExpired}
                  onNeoToAiExpired={() => setNeoToAiRemainingMs(0)}
                  onOpenSettings={neoToAiActive ? () => setSettingsOpen(true) : undefined}
                />
              </Suspense>
            </div>
          ) : activeView === 'projects' ? (
            <ProjectsView
              projects={projects}
              conversations={conversations}
              onCreateProject={handleCreateProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
              onSelectChat={handleSelectChat}
              onStartChatInProject={handleStartChatInProject}
            />
          ) : activeView === 'artifacts' ? (
            <ArtifactsGallery
              conversations={conversations}
              onOpenArtifact={(artifact, convId) => {
                setActiveArtifact(artifact);
                if (convId && activeId !== convId) {
                  setActiveId(convId);
                }
              }}
            />
          ) : (
            <div className="flex-1 min-h-0 flex flex-col relative">
              {!activeConversation ? (
                <WelcomeScreen
                  userName={neoToAiActive ? undefined : userName}
                  isIncognito={isIncognito}
                  projectName={activeProject?.name}
                  neoToAiActive={neoToAiActive}
                  neoToAiExpired={neoToAiExpired}
                  model={model}
                  mode={mode}
                  onSelectModel={handleSelectModel}
                  onSelectMode={setMode}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onOpenCoden={() => setActiveView('coden')}
                  onQuickAction={({
                    prompt,
                    model: nextModel,
                    mode: nextMode,
                    effort: nextEffort,
                  }) => {
                    if (nextModel) handleSelectModel(nextModel);
                    if (nextMode) setMode(nextMode);
                    if (nextEffort) setEffort(nextEffort);
                    if (typeof prompt === 'string' && prompt.length > 0) {
                      setInput(prompt);
                    }
                    window.setTimeout(() => {
                      const el = document.querySelector<HTMLTextAreaElement>(
                        'textarea[aria-label="Chat with Neo"]'
                      );
                      el?.focus();
                      if (el && prompt) {
                        el.setSelectionRange(el.value.length, el.value.length);
                      }
                    }, 40);
                  }}
                />
              ) : (
                <>
                  <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-3 pb-40"
                  >
                    <div className="max-w-[760px] mx-auto space-y-7">
                      {activeConversation.messages.map((msg) => (
                        <MessageItem
                          key={msg.id}
                          message={msg}
                          isStreaming={isStreaming && msg.id === streamingMessageId}
                          isLastAssistant={msg.id === lastAssistantId}
                          isSpeaking={speakingMessageId === msg.id}
                          onRegenerate={
                            msg.role === 'assistant' && !neoToAiExpired
                              ? () => handleRegenerate(msg.id)
                              : undefined
                          }
                          onEditUserMessage={
                            msg.role === 'user' && !neoToAiExpired
                              ? handleEditUserMessage
                              : undefined
                          }
                          onFeedback={
                            msg.role === 'assistant' ? handleFeedback : undefined
                          }
                          onToggleSpeak={
                            msg.role === 'assistant' && msg.text && isSpeechSupported()
                              ? () => handleToggleSpeakMessage(msg.id, msg.text)
                              : undefined
                          }
                          onOpenArtifact={(artifact) => setActiveArtifact(artifact)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Scroll-to-bottom button */}
                  {showScrollButton && (
                    <button
                      type="button"
                      onClick={() => scrollToBottom('smooth')}
                      className="absolute bottom-[154px] left-1/2 -translate-x-1/2 z-20 inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#C8D8EE] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#162542] text-[#263B63] dark:text-[#BDD1F5] shadow-md hover:bg-[#EBF1FA] dark:hover:bg-[#253D6C] hover:scale-110 active:scale-95 transition-all duration-200 animate-neo-scroll-btn"
                      aria-label="Scroll to latest message"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}

              {/* Floating pill composer docked above BottomNav */}
              <div className="pointer-events-none absolute inset-x-0 bottom-[76px] z-20 px-3 sm:px-6 pt-6 pb-2 bg-gradient-to-t from-[#F0F5FC] via-[#F0F5FC]/90 to-transparent dark:from-[#0B1220] dark:via-[#0B1220]/90">
                <div className="pointer-events-auto max-w-[720px] mx-auto">
                  <Composer
                    value={input}
                    onChange={setInput}
                    attachments={attachments}
                    onAttachmentsChange={setAttachments}
                    model={model}
                    onModelChange={handleSelectModel}
                    mode={mode}
                    onModeChange={setMode}
                    effort={effort}
                    onEffortChange={setEffort}
                    webSearch={webSearch}
                    onWebSearchChange={setWebSearch}
                    imageMode={imageMode}
                    onImageModeChange={setImageMode}
                    isStreaming={isStreaming}
                    onSubmit={() => sendMessage()}
                    onStop={stopGeneration}
                    placeholder={
                      neoToAiActive
                        ? 'Neo to AI session…'
                        : imageMode
                          ? 'Describe the image you want to create…'
                          : activeIsIncognito
                            ? 'Temporary chat with Neo'
                            : 'Chat with Neo'
                    }
                    menuPlacement="top"
                    disabled={neoToAiExpired}
                    disabledNotice="Neo to AI · 5-minute limit reached. Conversation disabled."
                    disabledActionLabel="Open Settings"
                    onDisabledAction={neoToAiActive ? () => setSettingsOpen(true) : undefined}
                  />
                </div>
              </div>
            </div>
          )}
          </div>

          {/* Persistent centered floating Bottom Navigation Pill */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3 sm:px-4 pt-1 pb-[max(env(safe-area-inset-bottom),10px)]">
            <div className="pointer-events-auto">
              <BottomNav
                activeView={activeView}
                onChangeView={(view) => {
                  setActiveView(view);
                  if (view === 'coden' || view === 'projects') {
                    setActiveArtifact(null);
                  }
                }}
              />
            </div>
          </div>
        </main>

        {/* Desktop side-by-side Artifact Canvas */}
        {(activeView === 'chat' || activeView === 'artifacts') && activeArtifact && (
          <div className="hidden lg:flex h-full shrink-0">
            <Suspense
              fallback={
                <div className="w-[460px] max-w-[46vw] h-full border-l border-[#C8D8EE] dark:border-[#243B69] bg-[#F6F9FE] dark:bg-[#0F1A2E] flex items-center justify-center text-[13px] text-[#5E759D] dark:text-[#7F9FD4]">
                  Loading Canvas…
                </div>
              }
            >
              <ArtifactPanel
                artifact={activeArtifact}
                allArtifacts={
                  conversationArtifacts.some((a) => a.id === activeArtifact.id)
                    ? conversationArtifacts
                    : [...conversationArtifacts, activeArtifact]
                }
                darkMode={theme === 'dark'}
                onSelectArtifact={setActiveArtifact}
                onClose={() => setActiveArtifact(null)}
              />
            </Suspense>
          </div>
        )}

        {/* Mobile/Tablet overlay Artifact Canvas */}
        {(activeView === 'chat' || activeView === 'artifacts') && activeArtifact && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/45 animate-neo-backdrop-in"
              onClick={() => setActiveArtifact(null)}
              aria-hidden="true"
            />
            <div className="relative z-10 ml-auto w-full max-w-[600px] h-full">
              <Suspense
                fallback={
                  <div className="w-full h-full bg-[#F6F9FE] dark:bg-[#0F1A2E] flex items-center justify-center text-[13px] text-[#5E759D] dark:text-[#7F9FD4]">
                    Loading Canvas…
                  </div>
                }
              >
                <ArtifactPanel
                  artifact={activeArtifact}
                  allArtifacts={
                    conversationArtifacts.some((a) => a.id === activeArtifact.id)
                      ? conversationArtifacts
                      : [...conversationArtifacts, activeArtifact]
                  }
                  darkMode={theme === 'dark'}
                  onSelectArtifact={setActiveArtifact}
                  onClose={() => setActiveArtifact(null)}
                />
              </Suspense>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
