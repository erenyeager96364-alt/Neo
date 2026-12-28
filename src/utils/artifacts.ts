import type { CodeArtifact, Message, PreviewableKind } from '../types/chat';

const LANGUAGE_EXTENSIONS: Record<string, string> = {
  typescript: 'ts',
  ts: 'ts',
  tsx: 'tsx',
  javascript: 'js',
  js: 'js',
  jsx: 'jsx',
  python: 'py',
  py: 'py',
  html: 'html',
  htm: 'html',
  svg: 'svg',
  css: 'css',
  scss: 'scss',
  json: 'json',
  csv: 'csv',
  tsv: 'tsv',
  yaml: 'yml',
  yml: 'yml',
  sql: 'sql',
  bash: 'sh',
  sh: 'sh',
  shell: 'sh',
  zsh: 'sh',
  rust: 'rs',
  rs: 'rs',
  go: 'go',
  golang: 'go',
  java: 'java',
  kotlin: 'kt',
  swift: 'swift',
  c: 'c',
  cpp: 'cpp',
  csharp: 'cs',
  cs: 'cs',
  ruby: 'rb',
  rb: 'rb',
  php: 'php',
  markdown: 'md',
  md: 'md',
  xml: 'xml',
  toml: 'toml',
  ini: 'ini',
  env: 'env',
  dockerfile: 'Dockerfile',
  obj: 'obj',
  stl: 'stl',
  ply: 'ply',
  gltf: 'gltf',
  glb: 'glb',
  rtf: 'rtf',
  txt: 'txt',
  text: 'txt',
};

const DISPLAY_LANGUAGES: Record<string, string> = {
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  javascript: 'JavaScript',
  jsx: 'JSX',
  py: 'Python',
  python: 'Python',
  html: 'HTML',
  htm: 'HTML',
  svg: 'SVG',
  css: 'CSS',
  scss: 'SCSS',
  json: 'JSON',
  csv: 'CSV',
  tsv: 'TSV',
  yaml: 'YAML',
  yml: 'YAML',
  sql: 'SQL',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  zsh: 'Shell',
  rs: 'Rust',
  rust: 'Rust',
  go: 'Go',
  golang: 'Go',
  java: 'Java',
  kt: 'Kotlin',
  kotlin: 'Kotlin',
  swift: 'Swift',
  cpp: 'C++',
  cs: 'C#',
  csharp: 'C#',
  rb: 'Ruby',
  ruby: 'Ruby',
  php: 'PHP',
  md: 'Markdown',
  markdown: 'Markdown',
  xml: 'XML',
  toml: 'TOML',
  ini: 'INI',
  dockerfile: 'Dockerfile',
  obj: 'Wavefront OBJ',
  stl: 'STL 3D',
  ply: 'PLY 3D',
  gltf: 'glTF 3D',
  glb: 'GLB 3D',
  text: 'Text',
  txt: 'Text',
};

export function getExtensionForLanguage(language: string): string {
  const key = language.toLowerCase().trim();
  return LANGUAGE_EXTENSIONS[key] ?? 'txt';
}

export function getLanguageFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower === 'dockerfile' || lower.endsWith('/dockerfile')) return 'dockerfile';
  const ext = lower.split('.').pop() ?? '';
  if (ext && LANGUAGE_EXTENSIONS[ext]) return ext;
  return ext || 'text';
}

export function getLanguageLabel(language: string): string {
  const key = language.toLowerCase().trim();
  if (!key) return 'File';
  return DISPLAY_LANGUAGES[key] ?? key.toUpperCase();
}

export function is3DPreviewable(kind: PreviewableKind): boolean {
  return (
    kind === '3d-obj' ||
    kind === '3d-stl' ||
    kind === '3d-ply' ||
    kind === '3d-gltf' ||
    kind === '3d-glb'
  );
}

export function getPreviewableKind(
  language: string,
  code: string,
  filename?: string
): PreviewableKind {
  const key = language.toLowerCase().trim();
  const ext = filename?.toLowerCase().split('.').pop() ?? '';

  if (key === 'glb' || ext === 'glb') return '3d-glb';
  if (key === 'gltf' || ext === 'gltf') return '3d-gltf';
  if (key === 'obj' || ext === 'obj') return '3d-obj';
  if (key === 'stl' || ext === 'stl') return '3d-stl';
  if (key === 'ply' || ext === 'ply') return '3d-ply';

  if (key === 'html' || key === 'htm' || ext === 'html' || ext === 'htm') return 'html';
  if (key === 'svg' || ext === 'svg') return 'svg';
  if ((key === 'xml' || ext === 'xml') && code.trimStart().startsWith('<svg')) return 'svg';
  if (key === 'markdown' || key === 'md' || ext === 'md') return 'markdown';
  if (key === 'csv' || key === 'tsv' || ext === 'csv' || ext === 'tsv') return 'csv';
  if (key === 'json' || ext === 'json') return 'json';

  // Heuristic detection for unlabeled OBJ/STL snippets
  const head = code.trimStart().slice(0, 220);
  if (/^v\s+-?\d+(\.\d+)?\s+-?\d+(\.\d+)?\s+-?\d+(\.\d+)?/m.test(head) && /\nf\s+\d+/m.test(code)) {
    return '3d-obj';
  }
  if (/^solid\s/i.test(head) && /facet normal/i.test(code)) {
    return '3d-stl';
  }
  if (/^ply\s*\nformat ascii/i.test(head)) {
    return '3d-ply';
  }

  return null;
}

export function inferArtifactTitle(language: string, code: string, index: number): string {
  const trimmed = code.trim();
  const key = language.toLowerCase().trim();

  if (key === 'html' || key === 'htm') {
    const titleMatch = trimmed.match(/<title[^>]*>([^<]{2,48})<\/title>/i);
    if (titleMatch?.[1]) return titleMatch[1].trim();
  }

  if (key === 'obj' || key === 'stl' || key === 'ply') {
    const objName = trimmed.match(/^(?:o|g|solid)\s+([^\n]{2,40})/m);
    if (objName?.[1]) return objName[1].trim();
    return `3D Model ${index + 1}`;
  }

  const funcMatch = trimmed.match(
    /(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|class|interface|type|const|def|fn|struct|func)\s+([A-Za-z_][A-Za-z0-9_]{1,36})/
  );
  if (funcMatch?.[1]) return funcMatch[1];

  const langLabel = getLanguageLabel(language);
  return `${langLabel} file ${index + 1}`;
}

export function buildFilename(title: string, language: string): string {
  const ext = getExtensionForLanguage(language);
  if (ext === 'Dockerfile') return 'Dockerfile';
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return `${slug || 'artifact'}.${ext}`;
}

export function extractArtifactsFromMessages(messages: Message[]): CodeArtifact[] {
  const artifacts: CodeArtifact[] = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g;

  for (const message of messages) {
    // Also expose uploaded 3D model attachments as instant previewable artifacts!
    if (message.role === 'user' && message.attachments) {
      for (const att of message.attachments) {
        if (att.type === 'model3d') {
          const ext = att.name.split('.').pop()?.toLowerCase() ?? 'obj';
          artifacts.push({
            id: `${message.id}_att_${att.id}`,
            messageId: message.id,
            language: ext,
            title: att.name,
            filename: att.name,
            code: att.data,
            previewable: getPreviewableKind(ext, att.data, att.name),
            isBase64: att.isBase64,
          });
        }
      }
    }

    if (message.role !== 'assistant' || !message.text) continue;
    let match: RegExpExecArray | null;
    let localIndex = 0;

    while ((match = fenceRegex.exec(message.text)) !== null) {
      const language = (match[1] || 'text').toLowerCase().trim();
      const code = match[2].replace(/\n$/, '');
      if (code.trim().length === 0) continue;

      const lineCount = code.split('\n').length;
      const previewable = getPreviewableKind(language, code);

      if (lineCount >= 4 || previewable !== null) {
        const title = inferArtifactTitle(language, code, artifacts.length);
        artifacts.push({
          id: `${message.id}_code_${localIndex}`,
          messageId: message.id,
          language,
          title,
          filename: buildFilename(title, language),
          code,
          previewable,
        });
      }
      localIndex += 1;
    }
  }

  return artifacts;
}

export function createArtifactFromBlock(
  messageId: string,
  language: string,
  code: string
): CodeArtifact {
  const cleanLang = (language || 'text').toLowerCase().trim();
  const title = inferArtifactTitle(cleanLang, code, 0);
  return {
    id: `${messageId}_${cleanLang}_${code.length}`,
    messageId,
    language: cleanLang,
    title,
    filename: buildFilename(title, cleanLang),
    code,
    previewable: getPreviewableKind(cleanLang, code),
  };
}

/** Parse CSV/TSV text cleanly supporting quoted fields. */
export function parseDelimitedTable(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
      if (ch === '\r') i += 1;
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface ExportFormatOption {
  id: string;
  label: string;
  ext: string;
  mime: string;
  build: (artifact: CodeArtifact) => string;
}

function baseNameWithoutExt(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function getExportFormats(artifact: CodeArtifact): ExportFormatOption[] {
  const baseExt = getExtensionForLanguage(artifact.language);
  const formats: ExportFormatOption[] = [];

  if (!artifact.isBase64) {
    formats.push({
      id: 'source',
      label: `Original (.${baseExt})`,
      ext: baseExt,
      mime: 'text/plain;charset=utf-8',
      build: (a) => a.code,
    });
  }

  if (artifact.previewable === 'csv') {
    formats.push({
      id: 'tsv',
      label: 'Tab-Separated (.tsv)',
      ext: 'tsv',
      mime: 'text/tab-separated-values;charset=utf-8',
      build: (a) => {
        const delim = a.language === 'tsv' ? '\t' : ',';
        return parseDelimitedTable(a.code, delim)
          .map((r) => r.join('\t'))
          .join('\n');
      },
    });
    formats.push({
      id: 'json',
      label: 'JSON Array (.json)',
      ext: 'json',
      mime: 'application/json;charset=utf-8',
      build: (a) => {
        const delim = a.language === 'tsv' ? '\t' : ',';
        const rows = parseDelimitedTable(a.code, delim);
        if (rows.length < 2) return JSON.stringify(rows, null, 2);
        const headers = rows[0];
        const items = rows.slice(1).map((r) => {
          const obj: Record<string, string> = {};
          headers.forEach((h, i) => {
            obj[h || `col_${i + 1}`] = r[i] ?? '';
          });
          return obj;
        });
        return JSON.stringify(items, null, 2);
      },
    });
  }

  if (artifact.previewable === 'json') {
    formats.push({
      id: 'csv',
      label: 'Spreadsheet CSV (.csv)',
      ext: 'csv',
      mime: 'text/csv;charset=utf-8',
      build: (a) => {
        try {
          const parsed = JSON.parse(a.code);
          if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
            const keys = Array.from(
              new Set(parsed.flatMap((item) => (item && typeof item === 'object' ? Object.keys(item) : [])))
            );
            const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            return [
              keys.map(esc).join(','),
              ...parsed.map((item) =>
                keys.map((k) => esc((item as Record<string, unknown>)?.[k])).join(',')
              ),
            ].join('\n');
          }
          return a.code;
        } catch {
          return a.code;
        }
      },
    });
  }

  if (artifact.previewable === 'svg') {
    formats.push({
      id: 'html',
      label: 'Standalone Web Page (.html)',
      ext: 'html',
      mime: 'text/html;charset=utf-8',
      build: (a) =>
        `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(a.title)}</title><style>html,body{margin:0;height:100%;display:flex;align-items:center;justify-content:center;background:#F0F5FC}</style></head><body>${a.code}</body></html>`,
    });
  }

  if (artifact.previewable === 'markdown' || baseExt === 'md' || baseExt === 'txt') {
    formats.push({
      id: 'html',
      label: 'Web Document (.html)',
      ext: 'html',
      mime: 'text/html;charset=utf-8',
      build: (a) =>
        `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(a.title)}</title><style>body{font-family:system-ui,sans-serif;max-width:740px;margin:48px auto;padding:0 24px;line-height:1.65;color:#0F1B33;white-space:pre-wrap}</style></head><body>${escapeHtml(a.code)}</body></html>`,
    });
    formats.push({
      id: 'doc',
      label: 'Word Document (.doc)',
      ext: 'doc',
      mime: 'application/msword;charset=utf-8',
      build: (a) =>
        `<html><head><meta charset="utf-8"><title>${escapeHtml(a.title)}</title></head><body style="font-family:Calibri,Arial,sans-serif;line-height:1.5;white-space:pre-wrap">${escapeHtml(a.code)}</body></html>`,
    });
    formats.push({
      id: 'txt',
      label: 'Plain Text (.txt)',
      ext: 'txt',
      mime: 'text/plain;charset=utf-8',
      build: (a) => a.code,
    });
  }

  // Always offer TXT/HTML/custom extensions if not already listed
  if (!formats.some((f) => f.ext === 'txt') && !artifact.isBase64) {
    formats.push({
      id: 'txt',
      label: 'Plain Text (.txt)',
      ext: 'txt',
      mime: 'text/plain;charset=utf-8',
      build: (a) => a.code,
    });
  }
  if (!formats.some((f) => f.ext === 'json') && !artifact.isBase64) {
    formats.push({
      id: 'json-wrap',
      label: 'Wrapped JSON (.json)',
      ext: 'json',
      mime: 'application/json;charset=utf-8',
      build: (a) =>
        JSON.stringify(
          { filename: a.filename, language: a.language, content: a.code },
          null,
          2
        ),
    });
  }

  return formats;
}

export function getConvertedFilename(artifact: CodeArtifact, ext: string): string {
  return `${baseNameWithoutExt(artifact.filename)}.${ext}`;
}
