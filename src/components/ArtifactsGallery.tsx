import { useMemo, useState } from 'react';
import {
  Box,
  Code2,
  Copy,
  FileSpreadsheet,
  FileText,
  Globe,
  Search,
  X,
} from 'lucide-react';
import type { CodeArtifact, Conversation } from '../types/chat';
import {
  extractArtifactsFromMessages,
  getLanguageLabel,
  is3DPreviewable,
} from '../utils/artifacts';

type ArtifactFilter = 'all' | '3d' | 'web' | 'code' | 'docs';

interface GalleryEntry {
  artifact: CodeArtifact;
  conversationId: string;
  conversationTitle: string;
  updatedAt: number;
  category: Exclude<ArtifactFilter, 'all'>;
}

interface ArtifactsGalleryProps {
  conversations: Conversation[];
  onOpenArtifact: (artifact: CodeArtifact, conversationId: string) => void;
}

function classifyArtifact(artifact: CodeArtifact): Exclude<ArtifactFilter, 'all'> {
  if (is3DPreviewable(artifact.previewable)) return '3d';
  if (artifact.previewable === 'html' || artifact.previewable === 'svg') return 'web';
  if (
    artifact.previewable === 'csv' ||
    artifact.previewable === 'json' ||
    artifact.previewable === 'markdown'
  ) {
    return 'docs';
  }
  return 'code';
}

function CategoryIcon({ category }: { category: Exclude<ArtifactFilter, 'all'> }) {
  if (category === '3d') return <Box className="w-4 h-4" />;
  if (category === 'web') return <Globe className="w-4 h-4" />;
  if (category === 'docs') return <FileSpreadsheet className="w-4 h-4" />;
  return <Code2 className="w-4 h-4" />;
}

const FILTER_TABS: Array<{ id: ArtifactFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: '3d', label: '3D Models' },
  { id: 'web', label: 'Web & SVG' },
  { id: 'code', label: 'Code' },
  { id: 'docs', label: 'Data & Docs' },
];

export function ArtifactsGallery({ conversations, onOpenArtifact }: ArtifactsGalleryProps) {
  const [filter, setFilter] = useState<ArtifactFilter>('all');
  const [query, setQuery] = useState('');

  const entries = useMemo<GalleryEntry[]>(() => {
    const items: GalleryEntry[] = [];
    for (const conv of conversations) {
      const found = extractArtifactsFromMessages(conv.messages);
      for (const art of found) {
        items.push({
          artifact: art,
          conversationId: conv.id,
          conversationTitle: conv.title,
          updatedAt: conv.updatedAt,
          category: classifyArtifact(art),
        });
      }
    }
    return items.sort((a, b) => b.updatedAt - a.updatedAt);
  }, [conversations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter !== 'all' && entry.category !== filter) return false;
      if (!q) return true;
      return (
        entry.artifact.title.toLowerCase().includes(q) ||
        entry.artifact.filename.toLowerCase().includes(q) ||
        entry.conversationTitle.toLowerCase().includes(q) ||
        getLanguageLabel(entry.artifact.language).toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 sm:px-6 pt-4 pb-32">
      <div className="w-full max-w-[1040px] mx-auto animate-neo-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h1 className="font-editorial text-[clamp(1.7rem,3vw,2.25rem)] font-normal tracking-[-0.025em] text-[#0F1B33] dark:text-[#EEF4FF] leading-tight">
              Artifacts
            </h1>
            <p className="mt-1 text-[14px] text-[#4D658F] dark:text-[#89A9DC]">
              Browse generated code, web prototypes, data files, and interactive 3D models.
            </p>
          </div>

          {entries.length > 0 && (
            <div className="relative w-full sm:w-[240px]">
              <Search className="w-4 h-4 text-[#6B82A9] dark:text-[#5D79AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search artifacts"
                aria-label="Search artifacts"
                className="w-full h-10 pl-9 pr-8 rounded-full border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#13203A] text-[13.5px] text-[#0F1B33] dark:text-[#EEF4FF] placeholder:text-[#6B82A9] dark:placeholder:text-[#5D79AA] focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B82A9] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Interactive filter bar */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#E2EBF7] dark:bg-[#13203A] border border-[#C8D8EE] dark:border-[#223863] w-fit max-w-full overflow-x-auto mb-6">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FFFFFF] dark:bg-[#20355E] text-[#1D4ED8] dark:text-[#EEF4FF] shadow-xs'
                    : 'text-[#4D658F] dark:text-[#89A9DC] hover:text-[#0F1B33] dark:hover:text-[#EEF4FF]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#BED1EB] dark:border-[#274173] bg-[#FFFFFF]/50 dark:bg-[#13203A]/50 py-16 px-6 text-center">
            {entries.length === 0 ? (
              <>
                <Copy className="w-8 h-8 mx-auto text-[#1D4ED8] dark:text-[#60A5FA] opacity-80 mb-3" />
                <h2 className="text-[16px] font-medium text-[#0F1B33] dark:text-[#EEF4FF]">
                  No artifacts yet
                </h2>
                <p className="mt-1.5 text-[14px] text-[#4D658F] dark:text-[#89A9DC] max-w-[42ch] mx-auto">
                  Ask Neo to generate code, build an HTML page, create a CSV table, or design a 3D model and it will appear here.
                </p>
              </>
            ) : (
              <>
                <FileText className="w-7 h-7 mx-auto text-[#5E759D] dark:text-[#7F9FD4] mb-2" />
                <p className="text-[14px] text-[#4D658F] dark:text-[#89A9DC]">
                  No artifacts match your filter.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((entry, idx) => {
              const langLabel = getLanguageLabel(entry.artifact.language);
              return (
                <button
                  key={`${entry.conversationId}_${entry.artifact.id}`}
                  type="button"
                  onClick={() => onOpenArtifact(entry.artifact, entry.conversationId)}
                  style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                  className="group flex flex-col justify-between text-left rounded-2xl border border-[#C8D8EE] dark:border-[#223863] bg-[#FFFFFF] dark:bg-[#13203A] hover:border-[#60A5FA]/70 dark:hover:border-[#4B79CE] hover:bg-[#F7FAFF] dark:hover:bg-[#172746] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(29,78,216,0.12)] dark:hover:shadow-[0_14px_30px_rgba(0,0,0,0.4)] p-4 min-h-[132px] transition-all duration-200 active:scale-[0.98] animate-neo-card-pop"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[14.5px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF] leading-snug truncate group-hover:text-[#1D4ED8] dark:group-hover:text-[#93C5FD] transition-colors">
                        {entry.artifact.title}
                      </h3>
                      <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[#5E759D] dark:text-[#7492C5] truncate">
                        <span>{langLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate font-mono text-[11px]">
                          {entry.artifact.filename}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#EDF3FC] dark:bg-[#1C2F54] text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200">
                      <CategoryIcon category={entry.category} />
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E6EEF9] dark:border-[#1E335C] flex items-center justify-between gap-2 text-[12px] text-[#5E759D] dark:text-[#7492C5]">
                    <span className="truncate">{entry.conversationTitle}</span>
                    <span className="shrink-0 text-[#1D4ED8] dark:text-[#93C5FD] font-medium group-hover:translate-x-0.5 transition-transform">
                      Open
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
