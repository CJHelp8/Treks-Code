import {beautifyCode} from './beautify';
import {normalizePtKey, resolvePtHtmlTagToEnglish} from './portugueseCode';

export interface SplitHtmlCodeInput {
  html: string;
  css: string;
  js: string;
  portugueseMode?: boolean;
}

export interface SplitHtmlCodeResult {
  html: string;
  css: string;
  js: string;
  extractedCssCount: number;
  extractedJsCount: number;
  unwrappedDocument: boolean;
  changed: boolean;
}

interface ParsedAttr {
  rawName: string;
  canonicalName: string;
  value: string | null;
  rawSegment: string;
}

const PT_ATTR_ALIASES: Record<string, string> = {
  classe: 'class',
  identificador: 'id',
  estilo: 'style',
  tipo: 'type',
  origem: 'src',
  fonte: 'src',
  caminho: 'src',
  idioma: 'lang',
};

const JS_MIME_TYPES = new Set([
  '',
  'text/javascript',
  'application/javascript',
  'application/x-javascript',
  'text/ecmascript',
  'application/ecmascript',
  'javascript',
  'module',
]);

const RAW_TEXT_TAGS = new Set(['textarea', 'pre']);

function canonicalizeTagName(tagName: string): string {
  const lower = tagName.toLowerCase();
  const resolved = resolvePtHtmlTagToEnglish(lower);
  if (resolved) return resolved;
  const normalized = normalizePtKey(lower);
  if (normalized === 'cabeca') return 'head';
  if (normalized === 'titulo-pagina') return 'title';
  return lower;
}

function canonicalizeAttrName(attrName: string): string {
  const lower = attrName.toLowerCase();
  const normalized = normalizePtKey(lower);
  return PT_ATTR_ALIASES[normalized] ?? lower;
}

function dedentBlock(raw: string): string {
  const normalized = raw.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  while (lines.length > 0 && lines[0].trim() === '') {
    lines.shift();
  }
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
    lines.pop();
  }
  if (lines.length === 0) return '';

  let minIndent = Infinity;
  for (const line of lines) {
    if (line.trim().length === 0) continue;
    const match = /^[ \t]*/.exec(line);
    const indentLen = match ? match[0].length : 0;
    if (indentLen < minIndent) minIndent = indentLen;
  }

  if (!Number.isFinite(minIndent) || minIndent === 0) {
    return lines.join('\n').trim();
  }

  return lines
    .map((line) => (line.trim().length === 0 ? '' : line.slice(minIndent)))
    .join('\n')
    .trim();
}

function parseTagAttributes(rawTag: string): {
  tagName: string;
  attrs: ParsedAttr[];
  selfClosing: boolean;
} {
  const inner = rawTag.replace(/^<\s*/, '').replace(/\s*\/?>$/, '');
  const selfClosing = /\/\s*>$/.test(rawTag);
  const nameMatch = /^([^\s/>]+)/.exec(inner);
  const tagName = nameMatch ? nameMatch[1] : '';
  let idx = nameMatch ? nameMatch[0].length : 0;

  const attrs: ParsedAttr[] = [];

  while (idx < inner.length) {
    while (idx < inner.length && /\s/.test(inner[idx])) idx += 1;
    if (idx >= inner.length) break;

    const attrStart = idx;
    while (idx < inner.length && !/[\s=]/.test(inner[idx])) idx += 1;
    const rawName = inner.slice(attrStart, idx);
    if (!rawName) break;

    while (idx < inner.length && /\s/.test(inner[idx])) idx += 1;

    let value: string | null = null;
    if (inner[idx] === '=') {
      idx += 1;
      while (idx < inner.length && /\s/.test(inner[idx])) idx += 1;
      if (idx < inner.length && (inner[idx] === '"' || inner[idx] === "'")) {
        const quote = inner[idx];
        idx += 1;
        const valStart = idx;
        while (idx < inner.length && inner[idx] !== quote) {
          if (inner[idx] === '\\' && idx + 1 < inner.length) idx += 2;
          else idx += 1;
        }
        value = inner.slice(valStart, idx);
        if (inner[idx] === quote) idx += 1;
      } else {
        const valStart = idx;
        while (idx < inner.length && !/\s/.test(inner[idx])) idx += 1;
        value = inner.slice(valStart, idx);
      }
    }

    const rawSegment = inner.slice(attrStart, idx).trim();
    attrs.push({
      rawName,
      canonicalName: canonicalizeAttrName(rawName),
      value,
      rawSegment,
    });
  }

  return {tagName, attrs, selfClosing};
}

function findMatchingCloseTag(
  source: string,
  fromIndex: number,
  rawTagName: string,
  canonicalTag: string
): {start: number; end: number} | null {
  let cursor = fromIndex;
  while (cursor < source.length) {
    const idx = source.indexOf('</', cursor);
    if (idx === -1) return null;
    const closeEnd = source.indexOf('>', idx + 2);
    if (closeEnd === -1) return null;
    const closeName = source.slice(idx + 2, closeEnd).trim();
    if (
      closeName.toLowerCase() === rawTagName.toLowerCase() ||
      canonicalizeTagName(closeName) === canonicalTag
    ) {
      return {start: idx, end: closeEnd + 1};
    }
    cursor = idx + 2;
  }
  return null;
}

function findTagEndOutsideQuotes(source: string, openLtIndex: number): number {
  let j = openLtIndex + 1;
  let quote: '"' | "'" | null = null;
  while (j < source.length) {
    const ch = source[j];
    if (quote) {
      if (ch === quote && source[j - 1] !== '\\') {
        quote = null;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return j;
    }
    j += 1;
  }
  return -1;
}

function isInlineExtractableScript(attrs: ParsedAttr[], innerCode: string): boolean {
  const hasSrc = attrs.some((a) => a.canonicalName === 'src' && (a.value ?? '').trim() !== '');
  if (hasSrc) return false;

  const typeAttr = attrs.find((a) => a.canonicalName === 'type');
  const mime = (typeAttr?.value ?? '').trim().toLowerCase().split(';')[0].trim();
  if (!JS_MIME_TYPES.has(mime)) return false;

  // Keep ES module inline scripts using import/export inside HTML so module semantics aren't lost
  if (mime === 'module' && /(?:^|[;\n\s])(?:import|export)\s+/.test(innerCode)) {
    return false;
  }

  return true;
}

function mergeSeparatedSection(
  existing: string,
  extractedChunks: string[],
  tab: 'css' | 'js'
): string {
  if (extractedChunks.length === 0) return existing;

  const formattedExtracted = extractedChunks
    .map((chunk) => beautifyCode(chunk, tab).trim())
    .filter(Boolean);

  if (formattedExtracted.length === 0) return existing;

  const trimmedExisting = existing.trimEnd();
  const sections: string[] = [];

  if (trimmedExisting.trim().length > 0) {
    sections.push(trimmedExisting);
  }

  for (const chunk of formattedExtracted) {
    const alreadyPresent = sections.some((section) => section.includes(chunk));
    if (!alreadyPresent) {
      sections.push(chunk);
    }
  }

  return beautifyCode(sections.join('\n\n'), tab);
}

export function canSplitHtmlBundle(html: string): boolean {
  const source = html;
  if (!source.trim()) return false;

  let i = 0;
  while (i < source.length) {
    if (source[i] !== '<') {
      const nextLt = source.indexOf('<', i + 1);
      if (nextLt === -1) break;
      i = nextLt;
      continue;
    }

    if (source.startsWith('<!--', i)) {
      const end = source.indexOf('-->', i + 4);
      if (end === -1) break;
      i = end + 3;
      continue;
    }

    if (/^<!doctype\b/i.test(source.slice(i, i + 12))) {
      return true;
    }

    if (source.startsWith('<!', i) || source.startsWith('<?', i)) {
      const end = source.indexOf('>', i + 2);
      if (end === -1) break;
      i = end + 1;
      continue;
    }

    if (source.startsWith('</', i)) {
      const end = source.indexOf('>', i + 2);
      if (end === -1) break;
      const closeName = source.slice(i + 2, end).trim();
      const canonical = canonicalizeTagName(closeName);
      if (canonical === 'html' || canonical === 'head' || canonical === 'body') {
        return true;
      }
      i = end + 1;
      continue;
    }

    const tagEnd = findTagEndOutsideQuotes(source, i);
    if (tagEnd === -1) break;

    const rawTag = source.slice(i, tagEnd + 1);
    const {tagName, attrs, selfClosing} = parseTagAttributes(rawTag);
    const canonical = canonicalizeTagName(tagName);

    if (
      canonical === 'html' ||
      canonical === 'head' ||
      canonical === 'body' ||
      canonical === 'meta' ||
      canonical === 'title'
    ) {
      return true;
    }

    if (!selfClosing && RAW_TEXT_TAGS.has(canonical)) {
      const close = findMatchingCloseTag(source, tagEnd + 1, tagName, canonical);
      i = close ? close.end : tagEnd + 1;
      continue;
    }

    if (!selfClosing && canonical === 'style') {
      return true;
    }

    if (!selfClosing && canonical === 'script') {
      const close = findMatchingCloseTag(source, tagEnd + 1, tagName, canonical);
      const inner = close
        ? source.slice(tagEnd + 1, close.start)
        : source.slice(tagEnd + 1);
      if (isInlineExtractableScript(attrs, inner)) {
        return true;
      }
      i = close ? close.end : tagEnd + 1;
      continue;
    }

    i = tagEnd + 1;
  }

  return false;
}

export function splitAllInOneHtml(input: SplitHtmlCodeInput): SplitHtmlCodeResult {
  const source = input.html.replace(/\r\n?/g, '\n');
  if (!source.trim()) {
    return {
      html: input.html,
      css: input.css,
      js: input.js,
      extractedCssCount: 0,
      extractedJsCount: 0,
      unwrappedDocument: false,
      changed: false,
    };
  }

  const htmlPieces: string[] = [];
  const extractedCssBlocks: string[] = [];
  const extractedJsBlocks: string[] = [];
  const bodyWrapperStack: boolean[] = [];

  let extractedCssCount = 0;
  let extractedJsCount = 0;
  let unwrappedDocument = false;
  let i = 0;

  while (i < source.length) {
    if (source[i] !== '<') {
      const nextLt = source.indexOf('<', i + 1);
      const text = nextLt === -1 ? source.slice(i) : source.slice(i, nextLt);
      htmlPieces.push(text);
      if (nextLt === -1) break;
      i = nextLt;
      continue;
    }

    // Preserve HTML comments intact
    if (source.startsWith('<!--', i)) {
      const end = source.indexOf('-->', i + 4);
      if (end === -1) {
        htmlPieces.push(source.slice(i));
        break;
      }
      htmlPieces.push(source.slice(i, end + 3));
      i = end + 3;
      continue;
    }

    // Strip <!DOCTYPE ...>
    if (/^<!doctype\b/i.test(source.slice(i, i + 12))) {
      const end = source.indexOf('>', i + 2);
      unwrappedDocument = true;
      if (end === -1) break;
      i = end + 1;
      continue;
    }

    // Preserve other declarations
    if (source.startsWith('<!', i) || source.startsWith('<?', i)) {
      const end = source.indexOf('>', i + 2);
      if (end === -1) {
        htmlPieces.push(source.slice(i));
        break;
      }
      htmlPieces.push(source.slice(i, end + 1));
      i = end + 1;
      continue;
    }

    // Closing tags
    if (source.startsWith('</', i)) {
      const end = source.indexOf('>', i + 2);
      if (end === -1) {
        htmlPieces.push(source.slice(i));
        break;
      }
      const rawCloseName = source.slice(i + 2, end).trim();
      const canonical = canonicalizeTagName(rawCloseName);

      if (canonical === 'html' || canonical === 'head' || canonical === 'meta' || canonical === 'title') {
        unwrappedDocument = true;
        i = end + 1;
        continue;
      }

      if (canonical === 'body') {
        unwrappedDocument = true;
        const usedDivWrapper = bodyWrapperStack.pop() ?? false;
        if (usedDivWrapper) {
          htmlPieces.push(input.portugueseMode ? '</caixa>' : '</div>');
        }
        i = end + 1;
        continue;
      }

      htmlPieces.push(source.slice(i, end + 1));
      i = end + 1;
      continue;
    }

    // Opening tag
    const tagEnd = findTagEndOutsideQuotes(source, i);
    if (tagEnd === -1) {
      htmlPieces.push(source.slice(i));
      break;
    }

    const rawTag = source.slice(i, tagEnd + 1);
    const {tagName, attrs, selfClosing} = parseTagAttributes(rawTag);
    const canonical = canonicalizeTagName(tagName);

    // Strip <html>, <head>, <meta>
    if (canonical === 'html' || canonical === 'head' || canonical === 'meta') {
      unwrappedDocument = true;
      i = tagEnd + 1;
      continue;
    }

    // Strip <title>...</title> completely
    if (canonical === 'title') {
      unwrappedDocument = true;
      if (!selfClosing) {
        const close = findMatchingCloseTag(source, tagEnd + 1, tagName, canonical);
        if (close) {
          i = close.end;
          continue;
        }
      }
      i = tagEnd + 1;
      continue;
    }

    // Unwrap <body> / <corpo>, preserving inline style as body CSS & classes/ids on a wrapper div if present
    if (canonical === 'body') {
      unwrappedDocument = true;
      const styleAttr = attrs.find((a) => a.canonicalName === 'style');
      const styleText = styleAttr?.value?.trim() ?? '';
      if (styleText) {
        const selector = input.portugueseMode ? 'corpo' : 'body';
        extractedCssBlocks.push(`${selector} {\n  ${styleText}\n}`);
        extractedCssCount += 1;
      }

      const significantAttrs = attrs.filter(
        (a) => a.canonicalName !== 'style' && a.canonicalName !== 'lang'
      );
      if (!selfClosing && significantAttrs.length > 0) {
        const wrapperTag = input.portugueseMode ? 'caixa' : 'div';
        const attrStr = significantAttrs.map((a) => a.rawSegment).join(' ');
        htmlPieces.push(`<${wrapperTag} ${attrStr}>`);
        bodyWrapperStack.push(true);
      } else {
        bodyWrapperStack.push(false);
      }
      i = tagEnd + 1;
      continue;
    }

    // Preserve <textarea> and <pre> blocks verbatim
    if (!selfClosing && RAW_TEXT_TAGS.has(canonical)) {
      const close = findMatchingCloseTag(source, tagEnd + 1, tagName, canonical);
      if (close) {
        htmlPieces.push(source.slice(i, close.end));
        i = close.end;
      } else {
        htmlPieces.push(rawTag);
        i = tagEnd + 1;
      }
      continue;
    }

    // Extract inline <style> / <estilo>
    if (!selfClosing && canonical === 'style') {
      const close = findMatchingCloseTag(source, tagEnd + 1, tagName, canonical);
      const inner = close
        ? source.slice(tagEnd + 1, close.start)
        : source.slice(tagEnd + 1);
      const cleaned = dedentBlock(inner);
      if (cleaned) {
        extractedCssBlocks.push(cleaned);
        extractedCssCount += 1;
      }
      i = close ? close.end : source.length;
      continue;
    }

    // Extract inline JS <script> / <roteiro> / <programa> (keep external src & non-JS types)
    if (!selfClosing && canonical === 'script') {
      const close = findMatchingCloseTag(source, tagEnd + 1, tagName, canonical);
      const inner = close
        ? source.slice(tagEnd + 1, close.start)
        : source.slice(tagEnd + 1);
      if (isInlineExtractableScript(attrs, inner)) {
        const cleaned = dedentBlock(inner);
        if (cleaned) {
          extractedJsBlocks.push(cleaned);
          extractedJsCount += 1;
        }
        i = close ? close.end : source.length;
        continue;
      }
      if (close) {
        htmlPieces.push(source.slice(i, close.end));
        i = close.end;
      } else {
        htmlPieces.push(rawTag);
        i = tagEnd + 1;
      }
      continue;
    }

    htmlPieces.push(rawTag);
    i = tagEnd + 1;
  }

  const rawJoinedHtml = htmlPieces
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const nextHtml = rawJoinedHtml ? beautifyCode(rawJoinedHtml, 'html') : '';
  const nextCss = mergeSeparatedSection(input.css, extractedCssBlocks, 'css');
  const nextJs = mergeSeparatedSection(input.js, extractedJsBlocks, 'js');

  const changed =
    nextHtml !== input.html || nextCss !== input.css || nextJs !== input.js;

  return {
    html: nextHtml,
    css: nextCss,
    js: nextJs,
    extractedCssCount,
    extractedJsCount,
    unwrappedDocument,
    changed,
  };
}
