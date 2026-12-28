export type TokenType =
  | 'plain'
  | 'keyword'
  | 'string'
  | 'comment'
  | 'number'
  | 'type'
  | 'func'
  | 'tag'
  | 'attr'
  | 'operator';

export interface Token {
  type: TokenType;
  value: string;
}

const JS_KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'debugger', 'default', 'delete', 'do', 'else', 'enum', 'export', 'extends',
  'false', 'finally', 'for', 'from', 'function', 'if', 'implements', 'import',
  'in', 'instanceof', 'interface', 'let', 'new', 'null', 'of', 'package',
  'private', 'protected', 'public', 'readonly', 'return', 'static', 'super',
  'switch', 'this', 'throw', 'true', 'try', 'type', 'typeof', 'undefined',
  'var', 'void', 'while', 'with', 'yield', 'as', 'satisfies', 'declare',
]);

const PY_KEYWORDS = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
  'del', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass',
  'raise', 'return', 'True', 'try', 'while', 'with', 'yield', 'match', 'case',
]);

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
  'DELETE', 'CREATE', 'TABLE', 'DROP', 'ALTER', 'ADD', 'JOIN', 'LEFT', 'RIGHT',
  'INNER', 'OUTER', 'FULL', 'ON', 'AS', 'AND', 'OR', 'NOT', 'NULL', 'IS', 'IN',
  'ORDER', 'BY', 'GROUP', 'HAVING', 'LIMIT', 'OFFSET', 'DISTINCT', 'UNION',
  'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'INDEX', 'UNIQUE', 'DEFAULT',
  'CASCADE', 'EXISTS', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'TRUE', 'FALSE',
]);

const SYSTEM_KEYWORDS = new Set([
  'fn', 'let', 'mut', 'pub', 'struct', 'enum', 'impl', 'trait', 'for', 'in',
  'while', 'loop', 'if', 'else', 'match', 'return', 'use', 'mod', 'crate',
  'const', 'static', 'where', 'async', 'await', 'move', 'unsafe', 'type',
  'func', 'package', 'import', 'var', 'defer', 'go', 'chan', 'select', 'range',
  'interface', 'map', 'true', 'false', 'nil', 'None', 'Some', 'Ok', 'Err',
  'public', 'private', 'protected', 'void', 'int', 'float', 'double', 'bool',
  'char', 'string', 'class', 'extends', 'implements', 'new', 'this', 'super',
]);

const BASH_KEYWORDS = new Set([
  'if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'while',
  'case', 'esac', 'function', 'return', 'export', 'local', 'readonly', 'echo',
  'exit', 'cd', 'ls', 'mkdir', 'rm', 'cp', 'mv', 'grep', 'sed', 'awk', 'curl',
  'npm', 'npx', 'git', 'node', 'tsx', 'python', 'python3', 'docker', 'sudo',
]);

function normalizeLang(lang: string): string {
  const l = lang.toLowerCase().trim();
  if (['ts', 'tsx', 'js', 'jsx', 'typescript', 'javascript', 'mjs', 'cjs'].includes(l)) return 'js';
  if (['py', 'python'].includes(l)) return 'py';
  if (['html', 'htm', 'xml', 'svg'].includes(l)) return 'html';
  if (['css', 'scss', 'sass'].includes(l)) return 'css';
  if (['json', 'jsonc'].includes(l)) return 'json';
  if (['sql', 'postgres', 'postgresql', 'sqlite', 'mysql'].includes(l)) return 'sql';
  if (['bash', 'sh', 'shell', 'zsh'].includes(l)) return 'bash';
  if (['rust', 'rs', 'go', 'golang', 'java', 'kotlin', 'kt', 'swift', 'c', 'cpp', 'cs', 'csharp'].includes(l)) {
    return 'sys';
  }
  return 'plain';
}

export function tokenizeCode(code: string, rawLanguage: string): Token[] {
  const lang = normalizeLang(rawLanguage);
  if (lang === 'plain' || code.length > 50_000) {
    return [{ type: 'plain', value: code }];
  }

  const tokens: Token[] = [];
  let i = 0;
  const len = code.length;

  const pushToken = (type: TokenType, value: string) => {
    if (!value) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === type) {
      prev.value += value;
    } else {
      tokens.push({ type, value });
    }
  };

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1];

    // Comments
    if (lang === 'html' && ch === '<' && code.startsWith('<!--', i)) {
      const end = code.indexOf('-->', i + 4);
      const stop = end === -1 ? len : end + 3;
      pushToken('comment', code.slice(i, stop));
      i = stop;
      continue;
    }

    if ((lang === 'js' || lang === 'sys' || lang === 'css') && ch === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2);
      const stop = end === -1 ? len : end + 2;
      pushToken('comment', code.slice(i, stop));
      i = stop;
      continue;
    }

    if ((lang === 'js' || lang === 'sys') && ch === '/' && next === '/') {
      const end = code.indexOf('\n', i + 2);
      const stop = end === -1 ? len : end;
      pushToken('comment', code.slice(i, stop));
      i = stop;
      continue;
    }

    if ((lang === 'py' || lang === 'bash') && ch === '#') {
      const end = code.indexOf('\n', i + 1);
      const stop = end === -1 ? len : end;
      pushToken('comment', code.slice(i, stop));
      i = stop;
      continue;
    }

    if (lang === 'sql' && ch === '-' && next === '-') {
      const end = code.indexOf('\n', i + 2);
      const stop = end === -1 ? len : end;
      pushToken('comment', code.slice(i, stop));
      i = stop;
      continue;
    }

    // Strings
    if (ch === '"' || ch === "'" || (ch === '`' && (lang === 'js' || lang === 'bash' || lang === 'sql'))) {
      const quote = ch;
      let j = i + 1;
      // Handle Python triple quotes
      if (lang === 'py' && (quote === '"' || quote === "'") && code.startsWith(quote.repeat(3), i)) {
        const end = code.indexOf(quote.repeat(3), i + 3);
        const stop = end === -1 ? len : end + 3;
        pushToken('string', code.slice(i, stop));
        i = stop;
        continue;
      }
      while (j < len) {
        if (code[j] === '\\') {
          j += 2;
          continue;
        }
        if (code[j] === quote) {
          j += 1;
          break;
        }
        if (code[j] === '\n' && quote !== '`') {
          break;
        }
        j += 1;
      }
      const strVal = code.slice(i, j);
      if (lang === 'json' && code.slice(j).trimStart().startsWith(':')) {
        pushToken('attr', strVal);
      } else {
        pushToken('string', strVal);
      }
      i = j;
      continue;
    }

    // HTML/XML tags
    if (lang === 'html' && ch === '<') {
      let j = i + 1;
      if (code[j] === '/') j += 1;
      let nameStart = j;
      while (j < len && /[A-Za-z0-9:_-]/.test(code[j])) j += 1;
      if (j > nameStart) {
        pushToken('operator', code.slice(i, nameStart));
        pushToken('tag', code.slice(nameStart, j));
        i = j;
        continue;
      }
    }

    // Numbers
    if (/\d/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(code[i - 1]))) {
      let j = i + 1;
      while (j < len && /[0-9._a-fA-FxXoObB]/.test(code[j])) j += 1;
      pushToken('number', code.slice(i, j));
      i = j;
      continue;
    }

    // Identifiers & keywords
    if (/[A-Za-z_$@]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_$-]/.test(code[j]) && (lang === 'css' || code[j] !== '-')) {
        j += 1;
      }
      const word = code.slice(i, j);

      if (lang === 'json') {
        if (word === 'true' || word === 'false' || word === 'null') {
          pushToken('keyword', word);
        } else {
          pushToken('plain', word);
        }
      } else if (lang === 'js') {
        if (JS_KEYWORDS.has(word)) {
          pushToken('keyword', word);
        } else if (code[j] === '(') {
          pushToken('func', word);
        } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
          pushToken('type', word);
        } else {
          pushToken('plain', word);
        }
      } else if (lang === 'py') {
        if (PY_KEYWORDS.has(word)) {
          pushToken('keyword', word);
        } else if (word.startsWith('@')) {
          pushToken('attr', word);
        } else if (code[j] === '(') {
          pushToken('func', word);
        } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
          pushToken('type', word);
        } else {
          pushToken('plain', word);
        }
      } else if (lang === 'sql') {
        if (SQL_KEYWORDS.has(word.toUpperCase())) {
          pushToken('keyword', word);
        } else if (code[j] === '(') {
          pushToken('func', word);
        } else {
          pushToken('plain', word);
        }
      } else if (lang === 'sys') {
        if (SYSTEM_KEYWORDS.has(word)) {
          pushToken('keyword', word);
        } else if (code[j] === '(') {
          pushToken('func', word);
        } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
          pushToken('type', word);
        } else {
          pushToken('plain', word);
        }
      } else if (lang === 'bash') {
        if (BASH_KEYWORDS.has(word)) {
          pushToken('keyword', word);
        } else if (word.startsWith('$')) {
          pushToken('attr', word);
        } else {
          pushToken('plain', word);
        }
      } else if (lang === 'css') {
        if (word.startsWith('@')) {
          pushToken('keyword', word);
        } else if (code.slice(j).trimStart().startsWith(':')) {
          pushToken('attr', word);
        } else {
          pushToken('plain', word);
        }
      } else if (lang === 'html') {
        if (code[j] === '=') {
          pushToken('attr', word);
        } else {
          pushToken('plain', word);
        }
      } else {
        pushToken('plain', word);
      }

      i = j;
      continue;
    }

    pushToken('plain', ch);
    i += 1;
  }

  return tokens;
}

export const TOKEN_CLASSES: Record<TokenType, string> = {
  plain: 'text-[#1F2328] dark:text-[#E6E6EA]',
  keyword: 'text-[#2B50AA] dark:text-[#7DA2F5] font-medium',
  string: 'text-[#1D6B4A] dark:text-[#6EC59C]',
  comment: 'text-[#73736D] dark:text-[#7A7A86] italic',
  number: 'text-[#9E4F12] dark:text-[#E4A56D]',
  type: 'text-[#6A3FA0] dark:text-[#C0A0F2]',
  func: 'text-[#0F5C7E] dark:text-[#68BCE0]',
  tag: 'text-[#2B50AA] dark:text-[#7DA2F5]',
  attr: 'text-[#8B4C15] dark:text-[#DEB17B]',
  operator: 'text-[#64645E] dark:text-[#8E8E98]',
};
