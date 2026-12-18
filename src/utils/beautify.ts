import {LanguageTab} from '../types/snippet';
import {resolvePtHtmlTagToEnglish} from './portugueseCode';

const INDENT_UNIT = '  ';

const HTML_VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const HTML_RAW_PRESERVE_TAGS = new Set(['pre', 'textarea']);

function isVoidTag(tagName: string): boolean {
  const lower = tagName.toLowerCase();
  return HTML_VOID_TAGS.has(lower) || HTML_VOID_TAGS.has(resolvePtHtmlTagToEnglish(lower));
}

function normalizeTagWhitespace(tagRaw: string): string {
  // Collapse extraneous whitespace inside <tag attr="val"  attr2='val2'> outside quotes
  let out = '';
  let quote: '"' | "'" | null = null;
  let lastWasSpace = false;

  for (let i = 0; i < tagRaw.length; i += 1) {
    const ch = tagRaw[i];
    if (quote) {
      out += ch;
      if (ch === quote && tagRaw[i - 1] !== '\\') {
        quote = null;
      }
      lastWasSpace = false;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      lastWasSpace = false;
      continue;
    }

    if (/\s/.test(ch)) {
      if (!lastWasSpace && out.length > 0) {
        out += ' ';
        lastWasSpace = true;
      }
      continue;
    }

    if (ch === '>' && out.endsWith(' ') && !out.endsWith('/ ')) {
      out = out.slice(0, -1);
    }
    out += ch;
    lastWasSpace = false;
  }

  return out.replace(/\s+\/>$/, ' />');
}

function indentBlockLines(text: string, indentLevel: number): string[] {
  const prefix = INDENT_UNIT.repeat(indentLevel);
  return text
    .split('\n')
    .map((line) => (line.trim().length === 0 ? '' : `${prefix}${line}`));
}

export function formatCss(raw: string): string {
  const source = raw.replace(/\r\n?/g, '\n').trim();
  if (!source) return '';

  const lines: string[] = [];
  let current = '';
  let indentLevel = 0;
  let parenDepth = 0;
  let braceDepth = 0;
  let quote: '"' | "'" | null = null;

  const pushCurrentLine = () => {
    const trimmed = current.trim();
    if (trimmed) {
      lines.push(`${INDENT_UNIT.repeat(indentLevel)}${trimmed}`);
    }
    current = '';
  };

  const peekIsDeclarationColon = (startIndex: number): boolean => {
    let q: '"' | "'" | null = null;
    let pDepth = 0;
    for (let j = startIndex + 1; j < source.length; j += 1) {
      const ch = source[j];
      if (q) {
        if (ch === q && source[j - 1] !== '\\') q = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        q = ch;
        continue;
      }
      if (ch === '/' && source[j + 1] === '*') {
        const end = source.indexOf('*/', j + 2);
        if (end === -1) return false;
        j = end + 1;
        continue;
      }
      if (ch === '(') {
        pDepth += 1;
        continue;
      }
      if (ch === ')') {
        pDepth = Math.max(0, pDepth - 1);
        continue;
      }
      if (pDepth === 0) {
        if (ch === ';' || ch === '}') return true;
        if (ch === '{') return false;
      }
    }
    return false;
  };

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1] ?? '';

    if (quote) {
      current += ch;
      if (ch === quote && source[i - 1] !== '\\') {
        quote = null;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const comment = end === -1 ? source.slice(i) : source.slice(i, end + 2);
      if (current.trim().length > 0) {
        current = `${current.trimEnd()} ${comment}`;
      } else {
        lines.push(`${INDENT_UNIT.repeat(indentLevel)}${comment}`);
      }
      i = end === -1 ? source.length - 1 : end + 1;
      if (current.trim().length === 0) {
        continue;
      }
      if (end !== -1 && (source[end + 2] === '\n' || source[end + 2] === '\r')) {
        pushCurrentLine();
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === '(') {
      parenDepth += 1;
      current += ch;
      continue;
    }

    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      current = current.trimEnd() + ch;
      continue;
    }

    if (parenDepth > 0) {
      if (/\s/.test(ch)) {
        if (current.length > 0 && !current.endsWith(' ') && !current.endsWith('(')) {
          current += ' ';
        }
      } else if (ch === ',') {
        current = current.trimEnd() + ', ';
      } else if (ch === ':' && peekIsDeclarationColon(i)) {
        current = current.trimEnd() + ': ';
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '{') {
      const header = current.trim().replace(/\s*,\s*/g, ', ');
      lines.push(`${INDENT_UNIT.repeat(indentLevel)}${header ? `${header} {` : '{'}`);
      current = '';
      indentLevel += 1;
      braceDepth += 1;
      continue;
    }

    if (ch === '}') {
      pushCurrentLine();
      indentLevel = Math.max(0, indentLevel - 1);
      braceDepth = Math.max(0, braceDepth - 1);
      lines.push(`${INDENT_UNIT.repeat(indentLevel)}}`);
      if (indentLevel === 0) {
        lines.push('');
      }
      continue;
    }

    if (ch === ';') {
      current = current.trimEnd() + ';';
      pushCurrentLine();
      continue;
    }

    if (ch === ':') {
      if (braceDepth > 0 && peekIsDeclarationColon(i)) {
        current = current.trimEnd() + ': ';
      } else {
        current += ':';
      }
      continue;
    }

    if (ch === ',') {
      current = current.trimEnd() + ', ';
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0 && !current.endsWith(' ') && !current.endsWith(': ')) {
        current += ' ';
      }
      continue;
    }

    current += ch;
  }

  pushCurrentLine();

  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  return lines.join('\n');
}

interface JsToken {
  type: 'word' | 'string' | 'regex' | 'comment' | 'lineComment' | 'punct' | 'newline';
  value: string;
}

const JS_REGEX_PREV_KEYWORDS = new Set([
  'return',
  'throw',
  'case',
  'delete',
  'void',
  'typeof',
  'instanceof',
  'in',
  'of',
  'new',
  'else',
  'do',
  'yield',
  'await',
]);

const JS_SPACE_AFTER_KEYWORDS = new Set([
  'if',
  'else',
  'for',
  'while',
  'switch',
  'catch',
  'with',
  'return',
  'throw',
  'case',
  'const',
  'let',
  'var',
  'function',
  'class',
  'extends',
  'import',
  'export',
  'from',
  'new',
  'typeof',
  'delete',
  'void',
  'await',
  'yield',
  'async',
  'try',
  'finally',
  'do',
  'in',
  'of',
  'instanceof',
]);

const JS_BINARY_OPS = new Set([
  '===',
  '!==',
  '==',
  '!=',
  '<=',
  '>=',
  '=>',
  '&&',
  '||',
  '??',
  '**',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '=',
  '<',
  '>',
  '+',
  '-',
  '*',
  '/',
  '%',
]);

function tokenizeJs(source: string): JsToken[] {
  const tokens: JsToken[] = [];
  let i = 0;

  const canPrecedeRegex = (): boolean => {
    for (let k = tokens.length - 1; k >= 0; k -= 1) {
      const t = tokens[k];
      if (t.type === 'newline' || t.type === 'comment' || t.type === 'lineComment') {
        continue;
      }
      if (t.type === 'word') {
        return JS_REGEX_PREV_KEYWORDS.has(t.value);
      }
      if (t.type === 'punct') {
        return t.value !== ')' && t.value !== ']' && t.value !== '++' && t.value !== '--';
      }
      return false;
    }
    return true;
  };

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1] ?? '';

    if (ch === '\n') {
      tokens.push({type: 'newline', value: '\n'});
      i += 1;
      continue;
    }

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Single-line comment
    if (ch === '/' && next === '/') {
      const end = source.indexOf('\n', i + 2);
      const val = end === -1 ? source.slice(i) : source.slice(i, end);
      tokens.push({type: 'lineComment', value: val.trimEnd()});
      i = end === -1 ? source.length : end;
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const val = end === -1 ? source.slice(i) : source.slice(i, end + 2);
      tokens.push({type: 'comment', value: val});
      i = end === -1 ? source.length : end + 2;
      continue;
    }

    // Strings & template literals
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      let j = i + 1;
      let braceDepth = 0;
      while (j < source.length) {
        const c = source[j];
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (quote === '`' && c === '$' && source[j + 1] === '{') {
          braceDepth += 1;
          j += 2;
          continue;
        }
        if (quote === '`' && braceDepth > 0) {
          if (c === '{') braceDepth += 1;
          else if (c === '}') braceDepth -= 1;
          j += 1;
          continue;
        }
        if (c === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({type: 'string', value: source.slice(i, j)});
      i = j;
      continue;
    }

    // Regex literal
    if (ch === '/' && canPrecedeRegex()) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < source.length) {
        const c = source[j];
        if (c === '\n') break;
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          j += 1;
          while (j < source.length && /[a-z]/i.test(source[j])) {
            j += 1;
          }
          closed = true;
          break;
        }
        j += 1;
      }
      if (closed) {
        tokens.push({type: 'regex', value: source.slice(i, j)});
        i = j;
        continue;
      }
    }

    // Multi-char punctuation/operators
    const three = source.slice(i, i + 3);
    if (three === '===' || three === '!==' || three === '...') {
      tokens.push({type: 'punct', value: three});
      i += 3;
      continue;
    }

    const two = source.slice(i, i + 2);
    if (
      two === '==' ||
      two === '!=' ||
      two === '<=' ||
      two === '>=' ||
      two === '=>' ||
      two === '&&' ||
      two === '||' ||
      two === '??' ||
      two === '?.' ||
      two === '++' ||
      two === '--' ||
      two === '**' ||
      two === '+=' ||
      two === '-=' ||
      two === '*=' ||
      two === '/=' ||
      two === '%='
    ) {
      tokens.push({type: 'punct', value: two});
      i += 2;
      continue;
    }

    // Words / identifiers / numbers (support Unicode letters for Portuguese JS keywords)
    if (/[a-zA-Z0-9_$\u00C0-\u024F]/.test(ch)) {
      let j = i + 1;
      while (j < source.length && /[a-zA-Z0-9_$.\u00C0-\u024F]/.test(source[j])) {
        if (source[j] === '.' && !/^[0-9]+$/.test(source.slice(i, j))) {
          break;
        }
        j += 1;
      }
      tokens.push({type: 'word', value: source.slice(i, j)});
      i = j;
      continue;
    }

    tokens.push({type: 'punct', value: ch});
    i += 1;
  }

  return tokens;
}

export function formatJs(raw: string): string {
  const source = raw.replace(/\r\n?/g, '\n').trim();
  if (!source) return '';

  const tokens = tokenizeJs(source);
  const lines: string[] = [];
  let line = '';
  let indentLevel = 0;
  let parenDepth = 0;
  let parenKinds: ('for' | 'normal')[] = [];
  let prevSignificant: JsToken | null = null;
  let consecutiveNewlines = 0;

  const flushLine = (forceBlank = false) => {
    const trimmed = line.trim();
    if (trimmed) {
      lines.push(`${INDENT_UNIT.repeat(indentLevel)}${trimmed}`);
      consecutiveNewlines = 0;
    } else if (forceBlank && lines.length > 0 && consecutiveNewlines === 0) {
      lines.push('');
      consecutiveNewlines = 1;
    }
    line = '';
  };

  const peekNextSignificant = (idx: number): JsToken | null => {
    for (let k = idx + 1; k < tokens.length; k += 1) {
      if (tokens[k].type !== 'newline') return tokens[k];
    }
    return null;
  };

  const isUnaryPrefix = (op: string): boolean => {
    if (op !== '+' && op !== '-') return false;
    if (!prevSignificant) return true;
    if (prevSignificant.type === 'word') {
      return JS_SPACE_AFTER_KEYWORDS.has(prevSignificant.value);
    }
    if (prevSignificant.type === 'punct') {
      return (
        prevSignificant.value !== ')' &&
        prevSignificant.value !== ']' &&
        prevSignificant.value !== '++' &&
        prevSignificant.value !== '--'
      );
    }
    return false;
  };

  const isSpaceNeededBetween = (prev: JsToken | null, curr: JsToken): boolean => {
    if (!prev || line.trim().length === 0) return false;
    if (curr.type === 'lineComment' || curr.type === 'comment') return true;
    if (curr.value === ',' || curr.value === ';' || curr.value === ':') return false;
    if (curr.value === '.' || curr.value === '?.') return false;
    if (prev.value === '.' || prev.value === '?.') return false;
    if (prev.value === '(' || prev.value === '[' || curr.value === ')' || curr.value === ']') {
      return false;
    }
    if (prev.value === '!' || prev.value === '...') return false;
    if (prev.value === '++' || prev.value === '--' || curr.value === '++' || curr.value === '--') {
      return false;
    }
    if (curr.value === '(') {
      return prev.type === 'word' && JS_SPACE_AFTER_KEYWORDS.has(prev.value);
    }
    if (curr.value === '[') return false;
    if (prev.value === ',' || prev.value === ':') return true;
    if (prev.value === ';') return true;
    if (prev.value === '?') return true;
    if (curr.value === '?') return true;

    if (JS_BINARY_OPS.has(curr.value)) {
      if (isUnaryPrefix(curr.value)) {
        return (
          prev.type === 'word' ||
          JS_BINARY_OPS.has(prev.value) ||
          prev.value === ',' ||
          prev.value === ':' ||
          prev.value === '?'
        );
      }
      return true;
    }
    if (JS_BINARY_OPS.has(prev.value)) {
      // If prev was a unary +/- right after something, don't put space after it
      if ((prev.value === '+' || prev.value === '-') && line.trimEnd().endsWith(` ${prev.value}`) === false) {
        return false;
      }
      if (
        (prev.value === '+' || prev.value === '-') &&
        /([=(,?:]\s[+-]|^[+-])$/.test(line.trimEnd())
      ) {
        return false;
      }
      return true;
    }

    if (prev.type === 'word' && curr.type === 'word') return true;
    if (prev.type === 'word' && (curr.type === 'string' || curr.type === 'regex')) return true;
    if ((prev.type === 'string' || prev.type === 'regex') && curr.type === 'word') return true;
    if (prev.value === ')' && curr.type === 'word') return true;
    if (prev.value === '{' || curr.value === '{') return true;
    if (prev.value === '}' && curr.type === 'word') return true;
    return false;
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const nextSig = peekNextSignificant(i);

    if (tok.type === 'newline') {
      if (line.trim().length > 0 && parenDepth === 0) {
        // Keep statement continuation if line ends with binary operator or open bracket
        const trimmedLine = line.trimEnd();
        const continuesNextLine =
          nextSig !== null &&
          (nextSig.value === '.' ||
            nextSig.value === '?.' ||
            trimmedLine.endsWith(',') ||
            trimmedLine.endsWith('=>') ||
            trimmedLine.endsWith('&&') ||
            trimmedLine.endsWith('||') ||
            trimmedLine.endsWith('?'));
        if (!continuesNextLine) {
          flushLine();
        }
      } else if (line.trim().length === 0 && parenDepth === 0) {
        flushLine(true);
      }
      continue;
    }

    if (tok.type === 'lineComment') {
      if (line.trim().length > 0) {
        line = `${line.trimEnd()} ${tok.value}`;
        flushLine();
      } else {
        lines.push(`${INDENT_UNIT.repeat(indentLevel)}${tok.value}`);
        consecutiveNewlines = 0;
      }
      continue;
    }

    if (tok.type === 'comment') {
      if (line.trim().length > 0) {
        line = `${line.trimEnd()} ${tok.value}`;
      } else {
        lines.push(`${INDENT_UNIT.repeat(indentLevel)}${tok.value}`);
        consecutiveNewlines = 0;
      }
      continue;
    }

    if (tok.value === '(') {
      const isFor = prevSignificant?.type === 'word' && prevSignificant.value === 'for';
      parenKinds.push(isFor ? 'for' : 'normal');
      parenDepth += 1;
      if (isSpaceNeededBetween(prevSignificant, tok)) line += ' ';
      line += '(';
      prevSignificant = tok;
      continue;
    }

    if (tok.value === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      parenKinds.pop();
      line += ')';
      prevSignificant = tok;
      continue;
    }

    if (tok.value === '{') {
      if (nextSig && nextSig.value === '}') {
        if (line.trim().length > 0 && !line.endsWith(' ')) line += ' ';
        line += '{}';
        // Skip the matching '}'
        while (i + 1 < tokens.length) {
          i += 1;
          if (tokens[i].value === '}') break;
        }
        prevSignificant = {type: 'punct', value: '}'};
        continue;
      }

      if (line.trim().length > 0) {
        line = `${line.trimEnd()} {`;
        flushLine();
      } else {
        lines.push(`${INDENT_UNIT.repeat(indentLevel)}{`);
      }
      indentLevel += 1;
      prevSignificant = tok;
      continue;
    }

    if (tok.value === '}') {
      flushLine();
      indentLevel = Math.max(0, indentLevel - 1);
      const isChainedKeyword =
        nextSig?.type === 'word' &&
        (nextSig.value === 'else' ||
          nextSig.value === 'catch' ||
          nextSig.value === 'finally' ||
          nextSig.value === 'while');
      if (isChainedKeyword || nextSig?.value === ')' || nextSig?.value === ',' || nextSig?.value === ';') {
        line = '}';
      } else {
        lines.push(`${INDENT_UNIT.repeat(indentLevel)}}`);
        consecutiveNewlines = 0;
      }
      prevSignificant = tok;
      continue;
    }

    if (tok.value === ';') {
      const insideForHeader = parenDepth > 0 && parenKinds[parenKinds.length - 1] === 'for';
      line = line.trimEnd() + ';';
      prevSignificant = tok;
      if (!insideForHeader && parenDepth === 0) {
        // Keep trailing lineComment on the same line if right after ';'
        const nextTok = tokens[i + 1];
        if (nextTok && nextTok.type === 'lineComment') {
          continue;
        }
        flushLine();
      }
      continue;
    }

    if (isSpaceNeededBetween(prevSignificant, tok)) {
      line += ' ';
    }
    line += tok.value;
    prevSignificant = tok;
  }

  flushLine();
  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  while (lines.length > 0 && lines[0] === '') {
    lines.shift();
  }

  return lines.join('\n');
}

type HtmlToken =
  | {type: 'comment'; raw: string}
  | {type: 'doctype'; raw: string}
  | {type: 'rawBlock'; openTag: string; inner: string; closeTag: string; tagName: string}
  | {type: 'openTag'; raw: string; tagName: string; selfClosing: boolean}
  | {type: 'closeTag'; raw: string; tagName: string}
  | {type: 'text'; raw: string};

function tokenizeHtml(source: string): HtmlToken[] {
  const tokens: HtmlToken[] = [];
  let i = 0;

  while (i < source.length) {
    if (source[i] === '<') {
      // Comment
      if (source.startsWith('<!--', i)) {
        const end = source.indexOf('-->', i + 4);
        const raw = end === -1 ? source.slice(i) : source.slice(i, end + 3);
        tokens.push({type: 'comment', raw});
        i = end === -1 ? source.length : end + 3;
        continue;
      }

      // Doctype / declaration
      if (source.startsWith('<!', i) || source.startsWith('<?', i)) {
        const end = source.indexOf('>', i + 2);
        const raw = end === -1 ? source.slice(i) : source.slice(i, end + 1);
        tokens.push({type: 'doctype', raw});
        i = end === -1 ? source.length : end + 1;
        continue;
      }

      // Closing tag
      if (source.startsWith('</', i)) {
        const end = source.indexOf('>', i + 2);
        if (end !== -1) {
          const raw = source.slice(i, end + 1);
          const match = /^<\/\s*([^\s>]+)/.exec(raw);
          const tagName = match ? match[1] : '';
          tokens.push({type: 'closeTag', raw: `</${tagName}>`, tagName});
          i = end + 1;
          continue;
        }
      }

      // Opening tag (scan respecting quotes)
      let j = i + 1;
      let quote: '"' | "'" | null = null;
      while (j < source.length) {
        const c = source[j];
        if (quote) {
          if (c === quote && source[j - 1] !== '\\') quote = null;
        } else if (c === '"' || c === "'") {
          quote = c;
        } else if (c === '>') {
          break;
        }
        j += 1;
      }

      if (j < source.length && source[j] === '>') {
        const rawTag = normalizeTagWhitespace(source.slice(i, j + 1));
        const nameMatch = /^<\s*([^\s/>]+)/.exec(rawTag);
        const tagName = nameMatch ? nameMatch[1] : '';
        const lower = tagName.toLowerCase();
        const selfClosing = rawTag.endsWith('/>') || isVoidTag(lower);

        if (
          !selfClosing &&
          (lower === 'style' || lower === 'script' || HTML_RAW_PRESERVE_TAGS.has(lower))
        ) {
          const closeRe = new RegExp(`</\\s*${tagName}\\s*>`, 'i');
          const rest = source.slice(j + 1);
          const closeMatch = closeRe.exec(rest);
          if (closeMatch) {
            const inner = rest.slice(0, closeMatch.index);
            const closeTag = `</${tagName}>`;
            tokens.push({
              type: 'rawBlock',
              openTag: rawTag,
              inner,
              closeTag,
              tagName: lower,
            });
            i = j + 1 + closeMatch.index + closeMatch[0].length;
            continue;
          }
        }

        tokens.push({type: 'openTag', raw: rawTag, tagName, selfClosing});
        i = j + 1;
        continue;
      }
    }

    const nextLt = source.indexOf('<', i + 1);
    const raw = nextLt === -1 ? source.slice(i) : source.slice(i, nextLt);
    tokens.push({type: 'text', raw});
    i = nextLt === -1 ? source.length : nextLt;
  }

  return tokens;
}

export function formatHtml(raw: string): string {
  const source = raw.replace(/\r\n?/g, '\n').trim();
  if (!source) return '';

  const tokens = tokenizeHtml(source);
  const lines: string[] = [];
  let indentLevel = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];

    if (tok.type === 'text') {
      const collapsed = tok.raw.replace(/\s+/g, ' ').trim();
      if (collapsed) {
        lines.push(`${INDENT_UNIT.repeat(indentLevel)}${collapsed}`);
      }
      continue;
    }

    if (tok.type === 'comment' || tok.type === 'doctype') {
      lines.push(`${INDENT_UNIT.repeat(indentLevel)}${tok.raw.trim()}`);
      continue;
    }

    if (tok.type === 'rawBlock') {
      const prefix = INDENT_UNIT.repeat(indentLevel);
      if (HTML_RAW_PRESERVE_TAGS.has(tok.tagName)) {
        lines.push(`${prefix}${tok.openTag}${tok.inner}${tok.closeTag}`);
        continue;
      }
      const trimmedInner = tok.inner.trim();
      if (!trimmedInner) {
        lines.push(`${prefix}${tok.openTag}${tok.closeTag}`);
        continue;
      }
      const formattedInner =
        tok.tagName === 'style' ? formatCss(trimmedInner) : formatJs(trimmedInner);
      lines.push(`${prefix}${tok.openTag}`);
      lines.push(...indentBlockLines(formattedInner, indentLevel + 1));
      lines.push(`${prefix}${tok.closeTag}`);
      continue;
    }

    if (tok.type === 'openTag') {
      const prefix = INDENT_UNIT.repeat(indentLevel);

      if (tok.selfClosing) {
        lines.push(`${prefix}${tok.raw}`);
        continue;
      }

      const next1 = tokens[i + 1];
      const next2 = tokens[i + 2];

      // Empty pair: <div></div>
      if (
        next1?.type === 'closeTag' &&
        next1.tagName.toLowerCase() === tok.tagName.toLowerCase()
      ) {
        lines.push(`${prefix}${tok.raw}${next1.raw}`);
        i += 1;
        continue;
      }

      // Single-line short inline content: <h1>Olá</h1>
      if (
        next1?.type === 'text' &&
        next2?.type === 'closeTag' &&
        next2.tagName.toLowerCase() === tok.tagName.toLowerCase()
      ) {
        const inlineText = next1.raw.replace(/\s+/g, ' ').trim();
        if (!next1.raw.includes('\n') && inlineText.length <= 60) {
          lines.push(`${prefix}${tok.raw}${inlineText}${next2.raw}`);
          i += 2;
          continue;
        }
      }

      // Whitespace text then immediate close tag: <div>  </div> -> <div></div>
      if (
        next1?.type === 'text' &&
        next1.raw.trim() === '' &&
        next2?.type === 'closeTag' &&
        next2.tagName.toLowerCase() === tok.tagName.toLowerCase()
      ) {
        lines.push(`${prefix}${tok.raw}${next2.raw}`);
        i += 2;
        continue;
      }

      lines.push(`${prefix}${tok.raw}`);
      indentLevel += 1;
      continue;
    }

    if (tok.type === 'closeTag') {
      indentLevel = Math.max(0, indentLevel - 1);
      lines.push(`${INDENT_UNIT.repeat(indentLevel)}${tok.raw}`);
    }
  }

  return lines.join('\n');
}

function countStructuralLineDelta(line: string, isReact: boolean): {leadingOutdent: number; netDelta: number} {
  const trimmed = line.trim();
  if (!trimmed) return {leadingOutdent: 0, netDelta: 0};

  // Ignore pure single-line comments
  if (trimmed.startsWith('//') || trimmed.startsWith('/*')) {
    return {leadingOutdent: 0, netDelta: 0};
  }

  let leadingOutdent = 0;
  let i = 0;
  while (i < trimmed.length) {
    const ch = trimmed[i];
    if (ch === '}' || ch === ']' || ch === ')') {
      leadingOutdent += 1;
      i += 1;
    } else if (isReact && trimmed.startsWith('</', i)) {
      leadingOutdent += 1;
      break;
    } else {
      break;
    }
  }

  let delta = 0;
  let quote: '"' | "'" | '`' | null = null;
  for (let idx = 0; idx < trimmed.length; idx += 1) {
    const ch = trimmed[idx];
    const next = trimmed[idx + 1] ?? '';

    if (quote) {
      if (ch === '\\') {
        idx += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '/' && next === '/') break;
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{' || ch === '[' || ch === '(') {
      delta += 1;
    } else if (ch === '}' || ch === ']' || ch === ')') {
      delta -= 1;
    }
  }

  if (isReact) {
    // Count standalone JSX opening/closing tags on lines starting with '<'
    const noStrings = trimmed.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, '');
    const selfClosingCount = (noStrings.match(/\/>/g) || []).length;
    const closeTagCount = (noStrings.match(/<\/[A-Za-z_$][\w$.:-]*\s*>|<\s*\/\s*>/g) || []).length;
    const openTagMatches =
      noStrings.match(/(?:^|[\s(>])<(?:[A-Za-z_$][\w$.:-]*(?:\s[^>]*)?|)>?/g) || [];
    let openTagCount = 0;
    for (const m of openTagMatches) {
      if (m.trim().startsWith('</')) continue;
      if (m.endsWith('>')) openTagCount += 1;
    }
    delta += Math.max(0, openTagCount - selfClosingCount) - closeTagCount;
  }

  return {leadingOutdent, netDelta: delta};
}

function findMatchingBraceEnd(source: string, openIndex: number): number {
  let depth = 0;
  let quote: '"' | "'" | '`' | null = null;
  for (let i = openIndex; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1] ?? '';
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (quote === '`' && ch === '$' && next === '{') {
        depth += 1;
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      const nl = source.indexOf('\n', i + 2);
      if (nl === -1) return -1;
      i = nl;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end === -1) return -1;
      i = end + 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function shouldKeepInlineBraceGroup(inner: string): boolean {
  if (inner.includes('\n')) return false;
  const trimmed = inner.trim();
  if (!trimmed) return true;
  if (trimmed.includes(';')) return false;
  if (/\breturn\b/.test(trimmed)) return false;
  if (trimmed.includes('{') || trimmed.includes('}')) return false;
  // Keep compact destructuring / JSX inline expressions / tiny object literals inline
  if (trimmed.length <= 56 && !/<[A-Za-z>/]/.test(trimmed)) {
    return true;
  }
  return false;
}

function expandCompactTsOrReact(source: string, isReact: boolean): string {
  let out = '';
  let parenDepth = 0;
  let forParenDepths: number[] = [];
  let inlineBraceDepths: number[] = [];
  let braceDepth = 0;
  let quote: '"' | "'" | '`' | null = null;
  let templateExprDepths: number[] = [];

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1] ?? '';

    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < source.length) {
        out += source[i + 1];
        i += 1;
        continue;
      }
      if (quote === '`' && ch === '$' && next === '{') {
        out += '{';
        templateExprDepths.push(braceDepth);
        braceDepth += 1;
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      const nl = source.indexOf('\n', i + 2);
      const segment = nl === -1 ? source.slice(i) : source.slice(i, nl);
      out += segment;
      i = nl === -1 ? source.length - 1 : nl - 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const segment = end === -1 ? source.slice(i) : source.slice(i, end + 2);
      out += segment;
      i = end === -1 ? source.length - 1 : end + 1;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      out += ch;
      continue;
    }

    if (ch === '(') {
      const tail = out.trimEnd();
      if (/\bfor\s*$/.test(tail)) {
        forParenDepths.push(parenDepth + 1);
      }
      parenDepth += 1;
      if (isReact && forParenDepths.length === 0) {
        let k = i + 1;
        while (k < source.length && (source[k] === ' ' || source[k] === '\t')) k += 1;
        if (source[k] === '<' && source[k + 1] && /[A-Za-z/>]/.test(source[k + 1])) {
          out += '(\n';
          i = k - 1;
          continue;
        }
      }
      out += ch;
      continue;
    }

    if (ch === ')') {
      if (forParenDepths.length > 0 && forParenDepths[forParenDepths.length - 1] === parenDepth) {
        forParenDepths.pop();
      }
      parenDepth = Math.max(0, parenDepth - 1);
      out += ch;
      continue;
    }

    if (ch === '{') {
      braceDepth += 1;
      const closeIdx = findMatchingBraceEnd(source, i);
      const inner = closeIdx !== -1 ? source.slice(i + 1, closeIdx) : '';
      if (closeIdx !== -1 && shouldKeepInlineBraceGroup(inner)) {
        inlineBraceDepths.push(braceDepth);
        out += ch;
        continue;
      }
      out += '{\n';
      while (i + 1 < source.length && (source[i + 1] === ' ' || source[i + 1] === '\t')) {
        i += 1;
      }
      continue;
    }

    if (ch === '}') {
      const wasInline =
        inlineBraceDepths.length > 0 &&
        inlineBraceDepths[inlineBraceDepths.length - 1] === braceDepth;
      if (wasInline) {
        inlineBraceDepths.pop();
      }
      braceDepth = Math.max(0, braceDepth - 1);

      if (
        templateExprDepths.length > 0 &&
        templateExprDepths[templateExprDepths.length - 1] === braceDepth
      ) {
        templateExprDepths.pop();
        quote = '`';
        out += ch;
        continue;
      }

      if (wasInline) {
        out += ch;
        continue;
      }

      if (!out.endsWith('\n')) {
        out = out.trimEnd() + '\n';
      }
      out += '}';

      // Peek next non-space char
      let k = i + 1;
      while (k < source.length && (source[k] === ' ' || source[k] === '\t')) k += 1;
      const after = source[k] ?? '';
      const rest = source.slice(k);
      const chained =
        after === ';' ||
        after === ',' ||
        after === ')' ||
        after === '\n' ||
        after === '' ||
        /^(?:else|catch|finally|while)\b/.test(rest);
      if (!chained) {
        out += '\n';
        i = k - 1;
      }
      continue;
    }

    if (ch === ';') {
      out += ';';
      const insideFor = forParenDepths.includes(parenDepth);
      const insideInlineBrace = inlineBraceDepths.length > 0;
      if (!insideFor && !insideInlineBrace) {
        let k = i + 1;
        while (k < source.length && (source[k] === ' ' || source[k] === '\t')) k += 1;
        const after = source[k] ?? '';
        const hasLineComment = source.startsWith('//', k) || source.startsWith('/*', k);
        if (after && after !== '\n' && !hasLineComment) {
          out += '\n';
          i = k - 1;
        }
      }
      continue;
    }

    // Separate adjacent JSX tags or parenthesized JSX closing e.g. </div>)
    if (isReact && ch === '>') {
      out += '>';
      let k = i + 1;
      while (k < source.length && (source[k] === ' ' || source[k] === '\t')) k += 1;
      const beforeArrow = i > 0 && source[i - 1] === '=';
      if (!beforeArrow) {
        if (source[k] === '<' && source[k + 1] && /[A-Za-z/]/.test(source[k + 1])) {
          out += '\n';
          i = k - 1;
        } else if (source[k] === ')') {
          out += '\n';
          i = k - 1;
        }
      }
      continue;
    }

    out += ch;
  }

  return out;
}

export function formatTsOrReact(raw: string, isReact: boolean): string {
  const normalized = raw.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return '';

  const expanded = expandCompactTsOrReact(normalized, isReact);
  const rawLines = expanded.split('\n');
  const out: string[] = [];
  let indentLevel = 0;
  let blankStreak = 0;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (out.length > 0 && blankStreak === 0) {
        out.push('');
        blankStreak = 1;
      }
      continue;
    }
    blankStreak = 0;
    const {leadingOutdent, netDelta} = countStructuralLineDelta(trimmed, isReact);
    const lineIndent = Math.max(0, indentLevel - leadingOutdent);
    out.push(`${INDENT_UNIT.repeat(lineIndent)}${trimmed}`);
    indentLevel = Math.max(0, indentLevel + netDelta);
  }

  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return out.join('\n');
}

export function beautifyCode(code: string, tab: LanguageTab): string {
  if (!code.trim()) return code;
  if (tab === 'html') return formatHtml(code);
  if (tab === 'css') return formatCss(code);
  if (tab === 'ts') return formatTsOrReact(code, false);
  if (tab === 'react') return formatTsOrReact(code, true);
  return formatJs(code);
}
