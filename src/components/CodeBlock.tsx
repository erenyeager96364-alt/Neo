import { useMemo, useState } from 'react';
import { Check, Copy, Download, PanelRightOpen } from 'lucide-react';
import { tokenizeCode, TOKEN_CLASSES } from '../utils/syntaxHighlight';
import {
  buildFilename,
  getLanguageLabel,
  inferArtifactTitle,
} from '../utils/artifacts';
import { downloadTextFile } from '../utils/storage';

interface CodeBlockProps {
  code: string;
  language: string;
  onOpenArtifact?: () => void;
  showLineNumbers?: boolean;
  compact?: boolean;
  className?: string;
}

export function CodeBlock({
  code,
  language,
  onOpenArtifact,
  showLineNumbers = false,
  compact = false,
  className = '',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const label = getLanguageLabel(language);
  const tokens = useMemo(() => tokenizeCode(code, language), [code, language]);
  const lines = useMemo(() => code.split('\n'), [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const handleDownload = () => {
    const title = inferArtifactTitle(language, code, 0);
    const filename = buildFilename(title, language);
    downloadTextFile(filename, code);
  };

  return (
    <div
      className={`my-4 overflow-hidden rounded-xl border border-[#C8D8EE] dark:border-[#274173] bg-[#FFFFFF] dark:bg-[#13203A] ${className}`}
    >
      {!compact && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2 border-b border-[#DAE5F5] dark:border-[#223863] bg-[#EBF1FA] dark:bg-[#182848]">
          <div className="flex items-center gap-2 text-xs text-[#4D658F] dark:text-[#7F9FD4] min-w-0">
            <span className="font-mono font-medium text-[#0F1B33] dark:text-[#D8E5FF] whitespace-nowrap">
              {label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              {lines.length} {lines.length === 1 ? 'line' : 'lines'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onOpenArtifact && (
              <button
                type="button"
                onClick={onOpenArtifact}
                className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-[#2F4670] dark:text-[#9EB9E6] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D1DFF2] dark:hover:bg-[#263F70] rounded-md transition-colors whitespace-nowrap shrink-0"
                title="Open in code canvas"
              >
                <PanelRightOpen className="w-3.5 h-3.5" />
                <span>Canvas</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center p-1.5 text-[#2F4670] dark:text-[#9EB9E6] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D1DFF2] dark:hover:bg-[#263F70] rounded-md transition-colors shrink-0"
              aria-label={`Download ${label} code`}
              title="Download file"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-[#2F4670] dark:text-[#9EB9E6] hover:text-[#0F1B33] dark:hover:text-[#E1EBFF] hover:bg-[#D1DFF2] dark:hover:bg-[#263F70] rounded-md transition-colors whitespace-nowrap shrink-0"
              aria-label="Copy code"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1D6B4A] dark:text-[#6EC59C]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        {showLineNumbers ? (
          <div className="flex min-w-max py-3.5 text-[13px] leading-[1.6] font-mono">
            <div
              aria-hidden="true"
              className="select-none pl-4 pr-4 text-right text-[#7E94B8] dark:text-[#5B7BB0] tabular-nums border-r border-[#DFEAFA] dark:border-[#20355E]"
            >
              {lines.map((_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <pre className="px-4 m-0 bg-transparent">
              <code>
                {tokens.map((token, idx) => (
                  <span key={idx} className={TOKEN_CLASSES[token.type]}>
                    {token.value}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        ) : (
          <pre className="px-4 py-3.5 m-0 text-[13px] leading-[1.6] font-mono bg-transparent">
            <code>
              {tokens.map((token, idx) => (
                <span key={idx} className={TOKEN_CLASSES[token.type]}>
                  {token.value}
                </span>
              ))}
            </code>
          </pre>
        )}
      </div>
    </div>
  );
}
