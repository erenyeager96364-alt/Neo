import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  Eye,
  FileDown,
  Pencil,
  Table2,
  X,
} from 'lucide-react';
import type { CodeArtifact } from '../types/chat';
import { CodeBlock } from './CodeBlock';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ModelPreview3D } from './ModelPreview3D';
import {
  getConvertedFilename,
  getExportFormats,
  getLanguageLabel,
  is3DPreviewable,
  parseDelimitedTable,
} from '../utils/artifacts';
import { downloadBase64File, downloadTextFile } from '../utils/storage';

interface ArtifactPanelProps {
  artifact: CodeArtifact;
  allArtifacts: CodeArtifact[];
  darkMode?: boolean;
  onSelectArtifact: (artifact: CodeArtifact) => void;
  onClose: () => void;
}

export function ArtifactPanel({
  artifact,
  allArtifacts,
  darkMode = false,
  onSelectArtifact,
  onClose,
}: ArtifactPanelProps) {
  const is3D = is3DPreviewable(artifact.previewable);
  const canPreview = Boolean(artifact.previewable);

  const [codeDraft, setCodeDraft] = useState(artifact.code);
  const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'edit'>(
    canPreview ? 'preview' : 'code'
  );
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    setCodeDraft(artifact.code);
    setActiveTab(artifact.previewable ? 'preview' : 'code');
    setMenuOpen(false);
    setExportOpen(false);
  }, [artifact.id, artifact.code, artifact.previewable]);

  const effectiveArtifact = useMemo(
    () => ({ ...artifact, code: codeDraft }),
    [artifact, codeDraft]
  );

  const exportFormats = useMemo(
    () => getExportFormats(effectiveArtifact),
    [effectiveArtifact]
  );

  const csvRows = useMemo(() => {
    if (artifact.previewable !== 'csv') return [];
    const delim = artifact.language === 'tsv' ? '\t' : ',';
    return parseDelimitedTable(codeDraft, delim);
  }, [artifact.previewable, artifact.language, codeDraft]);

  const formattedJson = useMemo(() => {
    if (artifact.previewable !== 'json') return '';
    try {
      return JSON.stringify(JSON.parse(codeDraft), null, 2);
    } catch {
      return codeDraft;
    }
  }, [artifact.previewable, codeDraft]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeDraft);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handlePrimaryDownload = () => {
    if (artifact.isBase64) {
      downloadBase64File(artifact.filename, artifact.code);
    } else {
      downloadTextFile(artifact.filename, codeDraft);
    }
  };

  const previewDoc =
    artifact.previewable === 'svg'
      ? `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;display:flex;align-items:center;justify-content:center;background:#ffffff;overflow:auto;padding:24px;box-sizing:border-box}svg{max-width:100%;max-height:100%;height:auto}</style></head><body>${codeDraft}</body></html>`
      : codeDraft;

  return (
    <aside
      aria-label="Artifact canvas"
      className="flex flex-col h-full w-full lg:w-[48%] lg:min-w-[440px] lg:max-w-[740px] border-l border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#101B30] shrink-0 animate-neo-panel-in"
      onClick={() => {
        setMenuOpen(false);
        setExportOpen(false);
      }}
    >
      {/* Panel header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#C8D8EE] dark:border-[#274173] bg-[#F0F5FC] dark:bg-[#13203A]">
        <div className="relative min-w-0 flex-1" onClick={(e) => e.stopPropagation()}>
          {allArtifacts.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 max-w-full px-2 py-1 -ml-2 rounded-md text-left hover:bg-[#DAE5F5] dark:hover:bg-[#20355E] transition-colors"
              >
                <span className="text-sm font-semibold text-[#0F1B33] dark:text-[#E1EBFF] truncate">
                  {artifact.title}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#4D658F] dark:text-[#7F9FD4] shrink-0" />
              </button>
              {menuOpen && (
                <div className="absolute left-0 top-full mt-1.5 z-30 w-64 max-h-72 overflow-y-auto rounded-lg border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#182848] shadow-lg py-1 animate-neo-pop-down">
                  {allArtifacts.map((item) => {
                    const selected = item.id === artifact.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectArtifact(item);
                          setMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                          selected
                            ? 'bg-[#DCE9FF] dark:bg-[#183268] text-[#1D4ED8] dark:text-[#93C5FD]'
                            : 'text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E5EDF8] dark:hover:bg-[#243B69]'
                        }`}
                      >
                        <span className="font-medium truncate">{item.title}</span>
                        <span className="font-mono text-[11px] text-[#4D658F] dark:text-[#7F9FD4] shrink-0">
                          {getLanguageLabel(item.language)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <h2 className="text-sm font-semibold text-[#0F1B33] dark:text-[#E1EBFF] truncate">
              {artifact.title}
            </h2>
          )}
          <div className="flex items-center gap-1.5 text-[11.5px] text-[#4D658F] dark:text-[#7F9FD4] mt-0.5 truncate">
            <span className="font-mono">{artifact.filename}</span>
            <span aria-hidden="true">·</span>
            <span>{getLanguageLabel(artifact.language)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          {/* Segmented view tabs */}
          <div className="flex items-center p-0.5 rounded-lg bg-[#D7E3F4] dark:bg-[#1E3259] mr-1">
            {canPreview && (
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'preview'
                    ? 'bg-[#FFFFFF] dark:bg-[#101B30] text-[#0F1B33] dark:text-[#E1EBFF] shadow-xs'
                    : 'text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
                }`}
              >
                {is3D ? (
                  <Box className="w-3.5 h-3.5" />
                ) : artifact.previewable === 'csv' ? (
                  <Table2 className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">{is3D ? '3D' : 'Preview'}</span>
              </button>
            )}
            {!artifact.isBase64 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('code')}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'code'
                      ? 'bg-[#FFFFFF] dark:bg-[#101B30] text-[#0F1B33] dark:text-[#E1EBFF] shadow-xs'
                      : 'text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Source</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('edit')}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'edit'
                      ? 'bg-[#FFFFFF] dark:bg-[#101B30] text-[#0F1B33] dark:text-[#E1EBFF] shadow-xs'
                      : 'text-[#4D658F] dark:text-[#7F9FD4] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF]'
                  }`}
                  title="Edit source live"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {!artifact.isBase64 && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#2F4670] dark:text-[#9EB9E6] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#20355E] transition-colors shrink-0"
              aria-label="Copy content"
              title="Copy"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#1D6B4A] dark:text-[#6EC59C]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          )}

          {/* Multi-format Export dropdown */}
          <div className="relative">
            {exportFormats.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setExportOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-[#2F4670] dark:text-[#9EB9E6] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#20355E] transition-colors shrink-0 whitespace-nowrap"
                  title="Export file format"
                >
                  <FileDown className="w-4 h-4" />
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
                {exportOpen && (
                  <div className="absolute right-0 top-full mt-1.5 z-40 w-56 rounded-xl border border-[#BED1EB] dark:border-[#2D4980] bg-[#FFFFFF] dark:bg-[#1A2B4D] shadow-xl py-1.5 animate-neo-pop-down">
                    <div className="px-3 py-1 text-[11px] font-medium text-[#5E759D] dark:text-[#7492C5]">
                      Export as file
                    </div>
                    {exportFormats.map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          downloadTextFile(
                            getConvertedFilename(effectiveArtifact, fmt.ext),
                            fmt.build(effectiveArtifact),
                            fmt.mime
                          );
                          setExportOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-[12.5px] text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E5EDF8] dark:hover:bg-[#274173] transition-colors"
                      >
                        <span className="truncate">{fmt.label}</span>
                        <Download className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={handlePrimaryDownload}
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#2F4670] dark:text-[#9EB9E6] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#20355E] transition-colors shrink-0"
                aria-label="Download file"
                title="Download"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#2F4670] dark:text-[#9EB9E6] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#DAE5F5] dark:hover:bg-[#20355E] transition-colors shrink-0"
            aria-label="Close canvas"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto">
        {activeTab === 'preview' && is3D ? (
          <ModelPreview3D
            filename={artifact.filename}
            format={artifact.previewable as '3d-obj' | '3d-stl' | '3d-ply' | '3d-gltf' | '3d-glb'}
            data={codeDraft}
            isBase64={artifact.isBase64}
            darkMode={darkMode}
          />
        ) : activeTab === 'preview' && artifact.previewable === 'markdown' ? (
          <div className="p-6 max-w-prose">
            <MarkdownRenderer
              content={codeDraft}
              messageId={`${artifact.messageId}_preview`}
            />
          </div>
        ) : activeTab === 'preview' && artifact.previewable === 'csv' ? (
          <div className="p-4 overflow-x-auto">
            {csvRows.length === 0 ? (
              <p className="text-sm text-[#4D658F] dark:text-[#7F9FD4]">No rows to preview.</p>
            ) : (
              <div className="rounded-xl border border-[#C8D8EE] dark:border-[#274173] overflow-hidden">
                <table className="w-full text-left border-collapse text-[13px] tabular-nums">
                  <thead className="bg-[#E5EDF8] dark:bg-[#182848] border-b border-[#C8D8EE] dark:border-[#274173]">
                    <tr>
                      {csvRows[0].map((cell, i) => (
                        <th key={i} className="px-3.5 py-2.5 font-semibold text-[#0F1B33] dark:text-[#E1EBFF] whitespace-nowrap">
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvRows.slice(1).map((row, ri) => (
                      <tr key={ri} className="border-t border-[#DAE5F5] dark:border-[#20355E]">
                        {csvRows[0].map((_, ci) => (
                          <td key={ci} className="px-3.5 py-2 text-[#1E3154] dark:text-[#BDD1F5] whitespace-nowrap">
                            {row[ci] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activeTab === 'preview' && artifact.previewable === 'json' ? (
          <div className="h-full">
            <CodeBlock
              code={formattedJson}
              language="json"
              showLineNumbers
              compact
              className="my-0 border-0 rounded-none h-full"
            />
          </div>
        ) : activeTab === 'preview' &&
          (artifact.previewable === 'html' || artifact.previewable === 'svg') ? (
          <div className="h-full w-full bg-[#FFFFFF]">
            <iframe
              title={`Preview: ${artifact.title}`}
              sandbox="allow-scripts"
              srcDoc={previewDoc}
              className="w-full h-full border-0 bg-[#FFFFFF]"
            />
          </div>
        ) : activeTab === 'edit' && !artifact.isBase64 ? (
          <textarea
            value={codeDraft}
            onChange={(e) => setCodeDraft(e.target.value)}
            spellCheck={false}
            aria-label="Edit artifact source"
            className="w-full h-full min-h-[360px] p-4 bg-[#FFFFFF] dark:bg-[#101B30] font-mono text-[13px] leading-[1.6] text-[#1F2328] dark:text-[#D8E5FF] outline-none resize-none"
          />
        ) : (
          <div className="h-full">
            {artifact.isBase64 ? (
              <div className="p-8 text-center text-[13.5px] text-[#4D658F] dark:text-[#7F9FD4]">
                Binary file ready to download ({artifact.filename}).
              </div>
            ) : (
              <CodeBlock
                code={codeDraft}
                language={artifact.language}
                showLineNumbers
                compact
                className="my-0 border-0 rounded-none h-full"
              />
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
