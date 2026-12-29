import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { CodeBlock } from './CodeBlock';
import { sanitizeUrl } from '../utils/storage';
import { createArtifactFromBlock } from '../utils/artifacts';
import type { CodeArtifact } from '../types/chat';

interface MarkdownRendererProps {
  content: string;
  messageId: string;
  onOpenArtifact?: (artifact: CodeArtifact) => void;
  isStreaming?: boolean;
}

function looksLikeCurrencyPair(inner: string): boolean {
  // Starts with a number and contains plain prose without LaTeX/math syntax (e.g. "$5 and $10")
  if (/[\\^_{}=<>]/.test(inner)) return false;
  return /^\d[\d,.]*\s+[a-zA-Z]/.test(inner);
}

/**
 * Normalizes alternate LaTeX delimiters (\(...\) and \[...\]) into $...$ and $$...$$
 * outside fenced code blocks and inline code spans, while protecting currency like "$5 and $10".
 */
function preprocessMathMarkdown(markdown: string): string {
  // Split out fenced code blocks (```...``` or ~~~...~~~)
  const fenceRegex = /(```[\s\S]*?```|~~~[\s\S]*?~~~)/g;
  return markdown
    .split(fenceRegex)
    .map((segment, index) => {
      // Odd segments are fenced code blocks — leave untouched
      if (index % 2 === 1) return segment;

      // Split out inline code spans (`...`)
      return segment
        .split(/(`[^`\n]*`)/g)
        .map((part, pIndex) => {
          if (pIndex % 2 === 1) return part;

          // Display math \[ ... \] -> \n$$\n ... \n$$\n
          let out = part.replace(/\\\[([\s\S]*?)\\\]/g, (_match, expr: string) => {
            return `\n$$\n${expr.trim()}\n$$\n`;
          });

          // Single-line $$ ... $$ -> block display math so KaTeX always uses .katex-display
          out = out.replace(/\$\$([^\n$]+?)\$\$/g, (_match, expr: string) => {
            return `\n$$\n${expr.trim()}\n$$\n`;
          });

          // Inline math \( ... \) -> $ ... $
          out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_match, expr: string) => {
            return `$${expr.trim()}$`;
          });

          // Guard plain currency pairs like "$5 and $10" from being parsed as inline math
          out = out.replace(/(?<!\\|\$)\$([^$\n]+?)(?<!\\)\$(?!\$)/g, (match, inner: string) => {
            if (looksLikeCurrencyPair(inner)) {
              return `\\$${inner}\\$`;
            }
            return match;
          });

          return out;
        })
        .join('');
    })
    .join('');
}

export function MarkdownRenderer({
  content,
  messageId,
  onOpenArtifact,
  isStreaming = false,
}: MarkdownRendererProps) {
  const processedContent = preprocessMathMarkdown(content);

  return (
    <div className="neo-prose text-[15px] leading-[1.68] text-[#0F1B33] dark:text-[#E1EBFF] break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: true }]]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: 'ignore' }]]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-editorial text-[24px] font-medium tracking-[-0.015em] text-[#0F1B33] dark:text-[#EEF4FF] mt-6 mb-3 first:mt-0 leading-snug">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-editorial text-[20px] font-medium tracking-[-0.01em] text-[#0F1B33] dark:text-[#EEF4FF] mt-6 mb-2.5 first:mt-0 leading-snug">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-[16px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF] mt-5 mb-2 first:mt-0 leading-snug">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-[15px] font-semibold text-[#0F1B33] dark:text-[#EEF4FF] mt-4 mb-1.5 first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="my-3 first:mt-0 last:mb-0">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="my-3 pl-5 list-disc space-y-1.5 marker:text-[#7087AE] dark:marker:text-[#5D79AA]">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-3 pl-5 list-decimal space-y-1.5 marker:text-[#4D658F] dark:marker:text-[#7F9FD4] marker:tabular-nums">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="pl-1 leading-[1.65]">{children}</li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-4 px-4 py-3 rounded-lg bg-[#E2EBF7] dark:bg-[#162542] border border-[#C8D8EE] dark:border-[#274173] text-[#263B63] dark:text-[#B5CBF2] text-[14.5px]">
              {children}
            </blockquote>
          ),
          hr: () => (
            <hr className="my-6 border-0 border-t border-[#C8D8EE] dark:border-[#274173]" />
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-[#0B1220] dark:text-[#F3F7FF]">
              {children}
            </strong>
          ),
          a: ({ href, children }) => (
            <a
              href={sanitizeUrl(href)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1D4ED8] dark:text-[#60A5FA] underline underline-offset-2 decoration-[#1D4ED8]/35 dark:decoration-[#60A5FA]/35 hover:decoration-current transition-colors"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-xl border border-[#C8D8EE] dark:border-[#274173]">
              <table className="w-full text-left border-collapse text-[13.5px] tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#E5EDF8] dark:bg-[#182848] border-b border-[#C8D8EE] dark:border-[#274173] text-[#0F1B33] dark:text-[#E1EBFF]">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2.5 border-t border-[#DAE5F5] dark:border-[#20355E] text-[#1E3154] dark:text-[#BDD1F5] align-top">
              {children}
            </td>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children, ...props }) => {
            const match = /language-([a-zA-Z0-9_+-]+)/.exec(className || '');
            const rawText = String(children ?? '').replace(/\n$/, '');
            const isBlock = Boolean(match) || rawText.includes('\n');

            if (!isBlock) {
              return (
                <code
                  className="px-1.5 py-0.5 rounded bg-[#DEE8F7] dark:bg-[#1D3057] text-[#1E3A8A] dark:text-[#BFDBFE] font-mono text-[13px] border border-[#C4D5EC] dark:border-[#2D4980]"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            const language = match?.[1] ?? 'text';
            const handleOpen = onOpenArtifact
              ? () => onOpenArtifact(createArtifactFromBlock(messageId, language, rawText))
              : undefined;

            return (
              <CodeBlock
                code={rawText}
                language={language}
                onOpenArtifact={handleOpen}
              />
            );
          },
        }}
      >
        {processedContent}
      </ReactMarkdown>
      {isStreaming && (
        <span
          aria-hidden="true"
          className="inline-block w-[7px] h-[16px] ml-0.5 align-middle bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-[1px] animate-pulse"
        />
      )}
    </div>
  );
}
