import {translatePortugueseHtml} from './portugueseCode';

export interface SourceHtmlElement {
  path: string;
  tagName: string;
  canonicalTag: string;
  openTagStart: number;
  openTagEnd: number;
  innerStart: number;
  innerEnd: number;
  closeTagEnd: number;
  isVoid: boolean;
  hasChildElements: boolean;
  parentPath: string | null;
}

export interface VisualBreadcrumbItem {
  path: string;
  label: string;
}

export interface DomTreeNode {
  path: string;
  tagName: string;
  label: string;
  id?: string;
  className?: string;
  children: DomTreeNode[];
}

export interface VisualElementSnapshot {
  path: string;
  tagName: string;
  canonicalTag: string;
  friendlyLabel: string;
  isBody: boolean;
  isVoid: boolean;
  isContainer: boolean;
  hasChildElements: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  childrenSummary: VisualBreadcrumbItem[];
  breadcrumbs: VisualBreadcrumbItem[];
  text: string;
  attrs: {
    href?: string;
    target?: string;
    src?: string;
    alt?: string;
    placeholder?: string;
  };
  id?: string;
  className?: string;
  rawAttrs?: Record<string, string>;
  computed: {
    color: string;
    colorDisplay?: string;
    backgroundColor: string;
    backgroundColorDisplay?: string;
    backgroundTransparent: boolean;
    borderColor: string;
    borderColorDisplay?: string;
    borderTransparent?: boolean;
    fontSize: number;
    fontWeight: string;
    fontFamily?: string;
    fontStyle?: string;
    lineHeight?: string;
    letterSpacing?: string;
    textAlign: 'left' | 'center' | 'right' | 'justify';
    textDecoration?: string;
    textTransform?: string;
    textShadow?: string;
    whiteSpace?: string;
    padding: number;
    paddingTop?: number;
    paddingRight?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    marginTop?: number;
    marginRight?: number;
    marginBottom?: number;
    marginLeft?: number;
    borderRadius: number;
    borderTopLeftRadius?: number;
    borderTopRightRadius?: number;
    borderBottomRightRadius?: number;
    borderBottomLeftRadius?: number;
    borderWidth: number;
    borderStyle?: string;
    position: string;
    offsetX: number;
    offsetY: number;
    right?: string;
    bottom?: string;
    zIndex?: string;
    opacity: number;
    shadowMode: 'none' | 'soft' | 'strong';
    boxShadow?: string;
    widthMode: 'auto' | 'half' | 'full';
    width?: string;
    height?: string;
    minWidth?: string;
    maxWidth?: string;
    minHeight?: string;
    maxHeight?: string;
    boxSizing?: string;
    overflow?: string;
    aspectRatio?: string;
    display: string;
    flexDirection?: string;
    justifyContent?: string;
    alignItems?: string;
    flexWrap?: string;
    gap?: string;
    gridTemplateColumns?: string;
    cursor?: string;
    backgroundImage?: string;
    backgroundSize?: string;
    backgroundPosition?: string;
    backgroundRepeat?: string;
    objectFit?: string;
    filter?: string;
    backdropFilter?: string;
    transform?: string;
    transition?: string;
    animation?: string;
  };
  inlineProps: string[];
}

export interface VisualStylePatch {
  text?: string;
  attr?: {
    name: 'href' | 'target' | 'src' | 'alt' | 'placeholder';
    value: string | null;
  };
  rawAttr?: {
    name: string;
    value: string | null;
  };
  styles?: Record<string, string | null>;
}

const VOID_TAGS = new Set([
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
  // Portuguese void aliases
  'imagem',
  'foto',
  'entrada',
  'campo',
  'quebra',
  'quebra-linha',
  'quebralinha',
  'linha',
  'divisor',
  'vinculo',
  'metadado',
]);

const RAW_TEXT_TAGS = new Set([
  'style',
  'script',
  'textarea',
  'title',
  'estilo',
  'roteiro',
  'programa',
  'areatexto',
  'caixatexto',
  'area-texto',
  'titulo-pagina',
]);

const SKIP_ANNOTATE_TAGS = new Set([
  'html',
  'head',
  'body',
  'style',
  'script',
  'link',
  'meta',
  'title',
  'cabeca',
  'corpo',
  'estilo',
  'roteiro',
  'programa',
  'vinculo',
  'metadado',
  'titulo-pagina',
]);

const PT_TAG_TO_CANONICAL: Record<string, string> = {
  caixa: 'div',
  bloco: 'div',
  divisao: 'div',
  trecho: 'span',
  pedaco: 'span',
  paragrafo: 'p',
  texto: 'p',
  titulo: 'h1',
  titulo1: 'h1',
  titulo2: 'h2',
  subtitulo: 'h2',
  titulo3: 'h3',
  titulo4: 'h4',
  titulo5: 'h5',
  titulo6: 'h6',
  botao: 'button',
  ancora: 'a',
  ligacao: 'a',
  imagem: 'img',
  foto: 'img',
  entrada: 'input',
  campo: 'input',
  rotulo: 'label',
  etiqueta: 'label',
  formulario: 'form',
  areatexto: 'textarea',
  caixatexto: 'textarea',
  'area-texto': 'textarea',
  selecao: 'select',
  escolher: 'select',
  opcao: 'option',
  lista: 'ul',
  'lista-ordenada': 'ol',
  'lista-numerada': 'ol',
  listaordenada: 'ol',
  item: 'li',
  'item-lista': 'li',
  principal: 'main',
  cabecalho: 'header',
  topo: 'header',
  navegacao: 'nav',
  secao: 'section',
  artigo: 'article',
  lateral: 'aside',
  rodape: 'footer',
  negrito: 'strong',
  forte: 'strong',
  enfase: 'em',
  italico: 'em',
  sublinhado: 'u',
  codigo: 'code',
  preformatado: 'pre',
  quebra: 'br',
  'quebra-linha': 'br',
  quebralinha: 'br',
  linha: 'hr',
  divisor: 'hr',
  tabela: 'table',
  'cabecalho-tabela': 'thead',
  'corpo-tabela': 'tbody',
  'linha-tabela': 'tr',
  'celula-cabecalho': 'th',
  celula: 'td',
  tela: 'canvas',
  pintura: 'canvas',
  video: 'video',
  audio: 'audio',
  som: 'audio',
  'quadro-embutido': 'iframe',
  dialogo: 'dialog',
  modal: 'dialog',
  detalhes: 'details',
  resumo: 'summary',
  estilo: 'style',
  roteiro: 'script',
  programa: 'script',
  vinculo: 'link',
  metadado: 'meta',
  'titulo-pagina': 'title',
  cabeca: 'head',
  corpo: 'body',
  citacao: 'blockquote',
  figura: 'figure',
  legenda: 'figcaption',
  progresso: 'progress',
  'barra-progresso': 'progress',
};

const FRIENDLY_TAG_NAMES: Record<string, string> = {
  body: 'Página inteira',
  main: 'Conteúdo principal',
  header: 'Cabeçalho',
  nav: 'Navegação',
  section: 'Seção',
  article: 'Artigo',
  aside: 'Barra lateral',
  footer: 'Rodapé',
  div: 'Caixa',
  span: 'Trecho',
  h1: 'Título principal',
  h2: 'Subtítulo',
  h3: 'Título 3',
  h4: 'Título 4',
  h5: 'Título 5',
  h6: 'Título 6',
  p: 'Parágrafo',
  a: 'Link',
  button: 'Botão',
  img: 'Imagem',
  input: 'Campo',
  textarea: 'Área de texto',
  label: 'Rótulo',
  form: 'Formulário',
  select: 'Seleção',
  option: 'Opção',
  ul: 'Lista',
  ol: 'Lista numerada',
  li: 'Item da lista',
  strong: 'Texto em negrito',
  em: 'Texto em itálico',
  b: 'Negrito',
  i: 'Itálico',
  code: 'Código',
  blockquote: 'Citação',
  figure: 'Figura',
  figcaption: 'Legenda',
  table: 'Tabela',
};

function normalizeKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function getCanonicalTagName(tagName: string): string {
  const norm = normalizeKey(tagName);
  return PT_TAG_TO_CANONICAL[norm] ?? norm;
}

export function getFriendlyTagLabel(tagName: string): string {
  const canonical = getCanonicalTagName(tagName);
  return FRIENDLY_TAG_NAMES[canonical] ?? canonical;
}

interface OpenFrame {
  element: SourceHtmlElement;
  childCount: number;
}

export function parseSourceHtmlElements(html: string): SourceHtmlElement[] {
  const elements: SourceHtmlElement[] = [];
  if (!html) return elements;

  const stack: OpenFrame[] = [];
  let rootChildCount = 0;
  let i = 0;

  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) break;

    if (html.startsWith('<!--', lt)) {
      const closeComment = html.indexOf('-->', lt + 4);
      i = closeComment === -1 ? html.length : closeComment + 3;
      continue;
    }

    if (html[lt + 1] === '!') {
      const gt = html.indexOf('>', lt);
      i = gt === -1 ? html.length : gt + 1;
      continue;
    }

    const isClosing = html[lt + 1] === '/';
    const nameStart = lt + (isClosing ? 2 : 1);
    let nameEnd = nameStart;
    while (nameEnd < html.length && /[a-zA-Z\u00C0-\u024F0-9:-]/.test(html[nameEnd])) {
      nameEnd += 1;
    }

    if (nameEnd === nameStart) {
      i = lt + 1;
      continue;
    }

    const rawTag = html.slice(nameStart, nameEnd);
    const normTag = normalizeKey(rawTag);
    const canonicalTag = getCanonicalTagName(rawTag);

    // Scan to tag end `>` respecting quotes
    let j = nameEnd;
    let inQuote: '"' | "'" | null = null;
    while (j < html.length) {
      const ch = html[j];
      if (inQuote) {
        if (ch === inQuote) inQuote = null;
        j += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inQuote = ch;
        j += 1;
        continue;
      }
      if (ch === '>') {
        j += 1;
        break;
      }
      j += 1;
    }

    const openTagEnd = j;
    const restOfTag = html.slice(nameEnd, openTagEnd);
    const selfClosing = /\/\s*>$/.test(restOfTag);

    if (isClosing) {
      // Unwind matching ancestor on stack
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        if (
          stack[s].element.canonicalTag === canonicalTag ||
          normalizeKey(stack[s].element.tagName) === normTag
        ) {
          for (let k = stack.length - 1; k >= s; k -= 1) {
            const popped = stack.pop()!;
            if (k === s) {
              popped.element.innerEnd = lt;
              popped.element.closeTagEnd = openTagEnd;
            } else {
              popped.element.innerEnd = lt;
              popped.element.closeTagEnd = lt;
            }
          }
          break;
        }
      }
      i = openTagEnd;
      continue;
    }

    // Handle <head>...</head> skip if user pasted a full document
    if (canonicalTag === 'head' && !selfClosing) {
      const closeHead = new RegExp(`</(?:${rawTag}|head)\\s*>`, 'i').exec(html.slice(openTagEnd));
      i = closeHead ? openTagEnd + closeHead.index + closeHead[0].length : openTagEnd;
      continue;
    }

    // Wrapper tags <html> / <body> don't consume path indices
    if (canonicalTag === 'html' || canonicalTag === 'body') {
      i = openTagEnd;
      continue;
    }

    const isVoid = selfClosing || VOID_TAGS.has(normTag) || VOID_TAGS.has(canonicalTag);
    const parentFrame = stack.length > 0 ? stack[stack.length - 1] : null;
    const indexInParent = parentFrame ? parentFrame.childCount : rootChildCount;

    if (parentFrame) {
      parentFrame.childCount += 1;
      parentFrame.element.hasChildElements = true;
    } else {
      rootChildCount += 1;
    }

    const path = parentFrame
      ? `${parentFrame.element.path}.${indexInParent}`
      : String(indexInParent);

    const el: SourceHtmlElement = {
      path,
      tagName: rawTag,
      canonicalTag,
      openTagStart: lt,
      openTagEnd,
      innerStart: isVoid ? -1 : openTagEnd,
      innerEnd: isVoid ? -1 : html.length,
      closeTagEnd: openTagEnd,
      isVoid,
      hasChildElements: false,
      parentPath: parentFrame ? parentFrame.element.path : null,
    };

    elements.push(el);

    if (!isVoid && (RAW_TEXT_TAGS.has(normTag) || RAW_TEXT_TAGS.has(canonicalTag))) {
      const escapedRaw = rawTag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const closePattern = new RegExp(`</(?:${escapedRaw}|${canonicalTag})\\s*>`, 'i');
      const closeMatch = closePattern.exec(html.slice(openTagEnd));
      if (closeMatch) {
        el.innerEnd = openTagEnd + closeMatch.index;
        el.closeTagEnd = el.innerEnd + closeMatch[0].length;
        i = el.closeTagEnd;
      } else {
        i = openTagEnd;
      }
      continue;
    }

    if (!isVoid) {
      stack.push({element: el, childCount: 0});
    }

    i = openTagEnd;
  }

  return elements;
}

export function annotatePreviewHtml(html: string, portugueseMode = false): string {
  const elements = parseSourceHtmlElements(html);
  if (elements.length === 0) {
    return portugueseMode ? translatePortugueseHtml(html) : html;
  }

  let annotated = '';
  let cursor = 0;

  for (const el of elements) {
    if (SKIP_ANNOTATE_TAGS.has(el.canonicalTag)) continue;
    const tagStr = html.slice(el.openTagStart, el.openTagEnd);
    const isSelf = /\/\s*>$/.test(tagStr);
    const insertOffset = isSelf
      ? el.openTagStart + tagStr.lastIndexOf('/')
      : el.openTagEnd - 1;

    annotated += html.slice(cursor, insertOffset);
    annotated += ` data-treks-path="${el.path}"`;
    cursor = insertOffset;
  }

  annotated += html.slice(cursor);
  return portugueseMode ? translatePortugueseHtml(annotated) : annotated;
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttrValue(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

export function updateElementTextInHtml(
  html: string,
  path: string,
  nextText: string
): string {
  const elements = parseSourceHtmlElements(html);
  const target = elements.find((item) => item.path === path);
  if (!target || target.isVoid || target.innerStart < 0 || target.innerEnd < target.innerStart) {
    return html;
  }
  if (target.hasChildElements) {
    return html;
  }

  const safeText =
    target.canonicalTag === 'textarea' ? nextText : escapeHtmlText(nextText);
  return (
    html.slice(0, target.innerStart) +
    safeText +
    html.slice(target.innerEnd)
  );
}

interface ParsedAttr {
  name: string;
  normName: string;
  start: number;
  end: number;
  value: string;
}

function parseOpenTagAttributes(tagText: string): ParsedAttr[] {
  const attrs: ParsedAttr[] = [];
  // Skip '<tagName'
  let i = 1;
  while (i < tagText.length && !/\s|>|\//.test(tagText[i])) {
    i += 1;
  }

  while (i < tagText.length) {
    while (i < tagText.length && /\s/.test(tagText[i])) i += 1;
    if (i >= tagText.length || tagText[i] === '>' || tagText[i] === '/') break;

    const attrStart = i;
    while (i < tagText.length && /[a-zA-Z\u00C0-\u024F0-9_.:-]/.test(tagText[i])) {
      i += 1;
    }
    if (i === attrStart) {
      i += 1;
      continue;
    }
    const name = tagText.slice(attrStart, i);
    while (i < tagText.length && /\s/.test(tagText[i])) i += 1;

    let value = '';
    if (tagText[i] === '=') {
      i += 1;
      while (i < tagText.length && /\s/.test(tagText[i])) i += 1;
      const quote = tagText[i];
      if (quote === '"' || quote === "'") {
        let vEnd = i + 1;
        while (vEnd < tagText.length && tagText[vEnd] !== quote) vEnd += 1;
        value = tagText.slice(i + 1, vEnd);
        i = vEnd < tagText.length ? vEnd + 1 : vEnd;
      } else {
        const vStart = i;
        while (i < tagText.length && !/[\s>]/.test(tagText[i])) i += 1;
        value = tagText.slice(vStart, i);
      }
    }

    attrs.push({
      name,
      normName: normalizeKey(name),
      start: attrStart,
      end: i,
      value,
    });
  }

  return attrs;
}

function upsertTagAttribute(
  openTag: string,
  matchNames: string[],
  preferredName: string,
  value: string | null
): string {
  const attrs = parseOpenTagAttributes(openTag);
  const existing = attrs.find((a) => matchNames.includes(a.normName));

  if (existing) {
    if (value === null) {
      const before = openTag.slice(0, existing.start).replace(/\s+$/, '');
      const after = openTag.slice(existing.end);
      const separator = after.startsWith(' ') || after === '>' || after === '/>' ? '' : ' ';
      return `${before}${separator}${after.replace(/^\s+/, (m) => (before.endsWith('<') ? '' : m ? ' ' : ''))}`;
    }
    const escaped = escapeAttrValue(value);
    return (
      openTag.slice(0, existing.start) +
      `${existing.name}="${escaped}"` +
      openTag.slice(existing.end)
    );
  }

  if (value === null) return openTag;

  const isSelf = /\/\s*>$/.test(openTag);
  const insertPos = isSelf ? openTag.lastIndexOf('/') : openTag.length - 1;
  const before = openTag.slice(0, insertPos).replace(/\s+$/, '');
  const after = openTag.slice(insertPos);
  return `${before} ${preferredName}="${escapeAttrValue(value)}"${isSelf ? ' ' : ''}${after}`;
}

const ATTR_PT_ALIASES: Record<
  'href' | 'target' | 'src' | 'alt' | 'placeholder',
  {pt: string; aliases: string[]}
> = {
  href: {pt: 'destino', aliases: ['href', 'destino', 'endereco']},
  target: {pt: 'alvo', aliases: ['target', 'alvo']},
  src: {pt: 'origem', aliases: ['src', 'origem', 'fonte', 'caminho']},
  alt: {pt: 'alternativo', aliases: ['alt', 'alternativo', 'descricao']},
  placeholder: {
    pt: 'marcador',
    aliases: ['placeholder', 'marcador', 'texto-guia', 'dica-campo'],
  },
};

function sanitizeVisualAttributeValue(
  attrName: 'href' | 'target' | 'src' | 'alt' | 'placeholder',
  value: string | null
): string | null {
  if (value === null) return null;
  if (attrName !== 'href' && attrName !== 'src') {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) return '';
  const compact = trimmed.replace(/[\u0000-\u0020]+/g, '').toLowerCase();

  if (
    compact.startsWith('javascript:') ||
    compact.startsWith('vbscript:') ||
    compact.startsWith('data:text/html') ||
    compact.startsWith('data:application/')
  ) {
    return '#';
  }

  if (attrName === 'src' && compact.startsWith('data:')) {
    const isSafeDataImage = /^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,/i.test(trimmed);
    return isSafeDataImage ? trimmed : '';
  }

  return trimmed;
}

export function updateElementAttributeInHtml(
  html: string,
  path: string,
  attrName: 'href' | 'target' | 'src' | 'alt' | 'placeholder',
  value: string | null,
  portugueseMode = false
): string {
  const elements = parseSourceHtmlElements(html);
  const target = elements.find((item) => item.path === path);
  if (!target) return html;

  const meta = ATTR_PT_ALIASES[attrName];
  const preferredName = portugueseMode ? meta.pt : attrName;
  const safeValue = sanitizeVisualAttributeValue(attrName, value);
  const normalizedValue =
    portugueseMode && attrName === 'target' && safeValue === '_blank' ? '_nova-aba' : safeValue;
  const openTag = html.slice(target.openTagStart, target.openTagEnd);
  const nextOpenTag = upsertTagAttribute(
    openTag,
    meta.aliases,
    preferredName,
    normalizedValue
  );

  return html.slice(0, target.openTagStart) + nextOpenTag + html.slice(target.openTagEnd);
}

export function updateElementRawAttributeInHtml(
  html: string,
  path: string,
  attrName: string,
  value: string | null
): string {
  const cleanName = attrName.trim().toLowerCase();
  if (!cleanName || !/^[a-z][a-z0-9_.:-]*$/i.test(cleanName)) return html;
  if (cleanName.startsWith('on')) return html; // block inline event handler injection
  if (cleanName === 'style' || cleanName === 'data-treks-path') return html;

  const elements = parseSourceHtmlElements(html);
  const target = elements.find((item) => item.path === path);
  if (!target) return html;

  let safeValue = value;
  if (safeValue !== null && (cleanName === 'href' || cleanName === 'src' || cleanName === 'action' || cleanName === 'poster')) {
    const compact = safeValue.trim().replace(/[\u0000-\u0020]+/g, '').toLowerCase();
    if (
      compact.startsWith('javascript:') ||
      compact.startsWith('vbscript:') ||
      compact.startsWith('data:text/html')
    ) {
      safeValue = '#';
    }
  }

  const openTag = html.slice(target.openTagStart, target.openTagEnd);
  const nextOpenTag = upsertTagAttribute(openTag, [cleanName], cleanName, safeValue);
  return html.slice(0, target.openTagStart) + nextOpenTag + html.slice(target.openTagEnd);
}

export function changeElementTagInHtml(
  html: string,
  path: string,
  nextTag: string
): StructuralEditResult {
  if (!path || path === 'body') return {html, selectedPath: path};
  const safeTag = nextTag.trim().toLowerCase();
  if (!/^[a-z][a-z0-9-]*$/.test(safeTag)) return {html, selectedPath: path};

  const elements = parseSourceHtmlElements(html);
  const target = elements.find((el) => el.path === path);
  if (!target || target.isVoid || target.innerStart < 0 || target.innerEnd < target.innerStart) {
    return {html, selectedPath: path};
  }

  const rawOpen = html.slice(target.openTagStart, target.openTagEnd);
  const innerHtml = html.slice(target.innerStart, target.innerEnd);
  const openTagMatch = /^<\s*[a-zA-Z\u00C0-\u024F0-9:-]+/.exec(rawOpen);
  if (!openTagMatch) return {html, selectedPath: path};

  const nextOpen = `<${safeTag}${rawOpen.slice(openTagMatch[0].length)}`;
  const nextHtml =
    html.slice(0, target.openTagStart) +
    nextOpen +
    innerHtml +
    `</${safeTag}>` +
    html.slice(target.closeTagEnd);
  return {html: nextHtml, selectedPath: path};
}

function splitCssDeclarations(declText: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuote: '"' | "'" | null = null;
  let parenDepth = 0;

  for (let i = 0; i < declText.length; i += 1) {
    const ch = declText[i];
    if (inQuote) {
      current += ch;
      if (ch === inQuote && declText[i - 1] !== '\\') inQuote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuote = ch;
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
      current += ch;
      continue;
    }
    if (ch === ';' && parenDepth === 0) {
      if (current.trim()) result.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }

  if (current.trim()) result.push(current.trim());
  return result;
}

function mergeStyleDeclarations(
  existingText: string,
  updates: Record<string, string | null>
): Array<[string, string]> {
  const ordered = new Map<string, string>();

  for (const decl of splitCssDeclarations(existingText)) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim();
    const val = decl.slice(colonIdx + 1).trim();
    if (!prop) continue;
    ordered.set(prop.toLowerCase(), val);
  }

  for (const [rawProp, rawVal] of Object.entries(updates)) {
    const prop = rawProp.trim().toLowerCase();
    if (!prop) continue;
    if (rawVal === null || rawVal.trim() === '') {
      ordered.delete(prop);
    } else {
      ordered.set(prop, rawVal.trim());
    }
  }

  return Array.from(ordered.entries());
}

export function updateElementInlineStyleInHtml(
  html: string,
  path: string,
  updates: Record<string, string | null>,
  portugueseMode = false
): string {
  const elements = parseSourceHtmlElements(html);
  const target = elements.find((item) => item.path === path);
  if (!target) return html;

  const openTag = html.slice(target.openTagStart, target.openTagEnd);
  const attrs = parseOpenTagAttributes(openTag);
  const existingStyleAttr = attrs.find(
    (a) => a.normName === 'style' || a.normName === 'estilo'
  );
  const merged = mergeStyleDeclarations(existingStyleAttr?.value ?? '', updates);

  const nextStyleText =
    merged.length > 0
      ? merged.map(([prop, val]) => `${prop}: ${val}`).join('; ')
      : null;

  const preferredName = portugueseMode ? 'estilo' : 'style';
  const nextOpenTag = upsertTagAttribute(
    openTag,
    ['style', 'estilo'],
    preferredName,
    nextStyleText
  );

  return html.slice(0, target.openTagStart) + nextOpenTag + html.slice(target.openTagEnd);
}

export function updateBodyStyleInCss(
  css: string,
  updates: Record<string, string | null>,
  portugueseMode = false
): string {
  // Find top-level body / corpo { ... } rule ignoring comments/strings
  let i = 0;
  let braceDepth = 0;
  let ruleMatch: {bodyStart: number; bodyEnd: number} | null = null;

  while (i < css.length) {
    const ch = css[i];
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      i += 1;
      while (i < css.length) {
        if (css[i] === q && css[i - 1] !== '\\') {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    if (braceDepth === 0) {
      // Capture selector chunk until '{'
      const openIdx = css.indexOf('{', i);
      if (openIdx === -1) break;
      // Only check if there wasn't a comment or string between i and openIdx
      const segment = css.slice(i, openIdx);
      if (!segment.includes('/*') && !segment.includes('"') && !segment.includes("'")) {
        const cleanSel = segment.replace(/\/\*[\s\S]*?\*\//g, '').trim().toLowerCase();
        if (cleanSel === 'body' || cleanSel === 'corpo') {
          // Find matching closing '}'
          let d = 1;
          let k = openIdx + 1;
          while (k < css.length && d > 0) {
            if (css[k] === '/' && css[k + 1] === '*') {
              const cEnd = css.indexOf('*/', k + 2);
              k = cEnd === -1 ? css.length : cEnd + 2;
              continue;
            }
            if (css[k] === '"' || css[k] === "'") {
              const q = css[k];
              k += 1;
              while (k < css.length) {
                if (css[k] === q && css[k - 1] !== '\\') {
                  k += 1;
                  break;
                }
                k += 1;
              }
              continue;
            }
            if (css[k] === '{') d += 1;
            else if (css[k] === '}') d -= 1;
            k += 1;
          }
          if (d === 0) {
            ruleMatch = {bodyStart: openIdx + 1, bodyEnd: k - 1};
          }
        }
      }
      braceDepth += 1;
      i = openIdx + 1;
      continue;
    }

    if (ch === '{') braceDepth += 1;
    else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
    i += 1;
  }

  if (ruleMatch) {
    const existingBody = css.slice(ruleMatch.bodyStart, ruleMatch.bodyEnd);
    const merged = mergeStyleDeclarations(existingBody, updates);
    const formattedDecls =
      merged.length > 0
        ? `\n${merged.map(([prop, val]) => `  ${prop}: ${val};`).join('\n')}\n`
        : '\n';
    return (
      css.slice(0, ruleMatch.bodyStart) +
      formattedDecls +
      css.slice(ruleMatch.bodyEnd)
    );
  }

  const merged = mergeStyleDeclarations('', updates);
  if (merged.length === 0) return css;

  const selector = portugueseMode ? 'corpo' : 'body';
  const block = `${selector} {\n${merged.map(([prop, val]) => `  ${prop}: ${val};`).join('\n')}\n}`;
  const trimmed = css.trimEnd();
  return trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
}

export type VisualInsertPresetId =
  | 'button-link'
  | 'box'
  | 'card'
  | 'row'
  | 'heading'
  | 'paragraph'
  | 'button'
  | 'link'
  | 'image'
  | 'input'
  | 'badge'
  | 'list'
  | 'divider';

export interface VisualInsertPreset {
  id: VisualInsertPresetId;
  label: string;
  description: string;
  buildSnippet: (portugueseMode: boolean) => string;
}

const DEFAULT_SVG_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" rx="12" fill="#e2e8f0"/><circle cx="96" cy="64" r="22" fill="#94a3b8"/><path d="M32 152l72-64 54 46 42-34 88 52H32z" fill="#64748b"/></svg>'
  );

export const VISUAL_INSERT_PRESETS: VisualInsertPreset[] = [
  {
    id: 'button-link',
    label: 'Botão com link',
    description: 'Abre um site ao clicar',
    buildSnippet: (pt) =>
      pt
        ? `<ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="display: inline-block; padding: 12px 22px; background-color: #2563eb; color: #ffffff; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px; margin: 6px 0;">Abrir link</ligacao>`
        : `<a href="https://exemplo.com" target="_blank" style="display: inline-block; padding: 12px 22px; background-color: #2563eb; color: #ffffff; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px; margin: 6px 0;">Abrir link</a>`,
  },
  {
    id: 'box',
    label: 'Caixa',
    description: 'Bloco com fundo e borda',
    buildSnippet: (pt) =>
      pt
        ? `<caixa estilo="padding: 20px; background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; margin: 10px 0;">Nova caixa</caixa>`
        : `<div style="padding: 20px; background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; margin: 10px 0;">Nova caixa</div>`,
  },
  {
    id: 'card',
    label: 'Cartão pronto',
    description: 'Caixa com título e botão',
    buildSnippet: (pt) =>
      pt
        ? `<caixa estilo="padding: 20px; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 14px; margin: 12px 0;">\n  <titulo3 estilo="margin: 0 0 8px 0; font-size: 18px; color: #0f172a;">Título do cartão</titulo3>\n  <paragrafo estilo="margin: 0 0 14px 0; font-size: 14px; color: #475569;">Escreva uma descrição curta aqui.</paragrafo>\n  <ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Saiba mais</ligacao>\n</caixa>`
        : `<div style="padding: 20px; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 14px; margin: 12px 0;">\n  <h3 style="margin: 0 0 8px 0; font-size: 18px; color: #0f172a;">Título do cartão</h3>\n  <p style="margin: 0 0 14px 0; font-size: 14px; color: #475569;">Escreva uma descrição curta aqui.</p>\n  <a href="https://exemplo.com" target="_blank" style="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Saiba mais</a>\n</div>`,
  },
  {
    id: 'row',
    label: 'Botões lado a lado',
    description: 'Caixa em linha com 2 botões',
    buildSnippet: (pt) =>
      pt
        ? `<caixa estilo="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 12px; background-color: #f8fafc; border-radius: 12px; margin: 10px 0;">\n  <ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Botão 1</ligacao>\n  <ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="display: inline-block; padding: 10px 18px; background-color: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Botão 2</ligacao>\n</caixa>`
        : `<div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 12px; background-color: #f8fafc; border-radius: 12px; margin: 10px 0;">\n  <a href="https://exemplo.com" target="_blank" style="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Botão 1</a>\n  <a href="https://exemplo.com" target="_blank" style="display: inline-block; padding: 10px 18px; background-color: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Botão 2</a>\n</div>`,
  },
  {
    id: 'heading',
    label: 'Título',
    description: 'Texto grande de destaque',
    buildSnippet: (pt) =>
      pt
        ? `<titulo2 estilo="font-size: 24px; font-weight: 700; color: #0f172a; margin: 12px 0 6px 0;">Novo título</titulo2>`
        : `<h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin: 12px 0 6px 0;">Novo título</h2>`,
  },
  {
    id: 'paragraph',
    label: 'Texto',
    description: 'Parágrafo comum',
    buildSnippet: (pt) =>
      pt
        ? `<paragrafo estilo="font-size: 15px; color: #334155; margin: 6px 0;">Escreva seu texto aqui.</paragrafo>`
        : `<p style="font-size: 15px; color: #334155; margin: 6px 0;">Escreva seu texto aqui.</p>`,
  },
  {
    id: 'button',
    label: 'Botão simples',
    description: 'Botão clicável de ação',
    buildSnippet: (pt) =>
      pt
        ? `<botao tipo="botao" estilo="padding: 10px 20px; background-color: #0f172a; color: #ffffff; border: 0px solid transparent; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; margin: 6px 0;">Clique aqui</botao>`
        : `<button type="button" style="padding: 10px 20px; background-color: #0f172a; color: #ffffff; border: 0px solid transparent; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; margin: 6px 0;">Clique aqui</button>`,
  },
  {
    id: 'link',
    label: 'Link de texto',
    description: 'Frase clicável com endereço',
    buildSnippet: (pt) =>
      pt
        ? `<ligacao destino="https://exemplo.com" alvo="_nova-aba" estilo="color: #2563eb; font-weight: 500; text-decoration: underline;">Acessar site</ligacao>`
        : `<a href="https://exemplo.com" target="_blank" style="color: #2563eb; font-weight: 500; text-decoration: underline;">Acessar site</a>`,
  },
  {
    id: 'image',
    label: 'Imagem',
    description: 'Foto ou ilustração',
    buildSnippet: (pt) =>
      pt
        ? `<imagem origem="${DEFAULT_SVG_DATA_URI}" alternativo="Imagem de exemplo" estilo="max-width: 100%; width: 260px; border-radius: 12px; display: block; margin: 10px 0;">`
        : `<img src="${DEFAULT_SVG_DATA_URI}" alt="Imagem de exemplo" style="max-width: 100%; width: 260px; border-radius: 12px; display: block; margin: 10px 0;">`,
  },
  {
    id: 'input',
    label: 'Campo de digitar',
    description: 'Caixa para escrever algo',
    buildSnippet: (pt) =>
      pt
        ? `<campo tipo="texto" marcador="Digite aqui..." estilo="padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; width: 240px; max-width: 100%; display: block; margin: 8px 0;">`
        : `<input type="text" placeholder="Digite aqui..." style="padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; width: 240px; max-width: 100%; display: block; margin: 8px 0;">`,
  },
  {
    id: 'badge',
    label: 'Etiqueta / Selo',
    description: 'Pequeno aviso colorido',
    buildSnippet: (pt) =>
      pt
        ? `<trecho estilo="display: inline-block; padding: 4px 12px; background-color: #dbeafe; color: #1d4ed8; border-radius: 999px; font-size: 12px; font-weight: 600;">Destaque</trecho>`
        : `<span style="display: inline-block; padding: 4px 12px; background-color: #dbeafe; color: #1d4ed8; border-radius: 999px; font-size: 12px; font-weight: 600;">Destaque</span>`,
  },
  {
    id: 'list',
    label: 'Lista',
    description: 'Itens um abaixo do outro',
    buildSnippet: (pt) =>
      pt
        ? `<lista estilo="padding-left: 20px; color: #334155; font-size: 15px; margin: 8px 0;">\n  <item>Primeiro item</item>\n  <item>Segundo item</item>\n</lista>`
        : `<ul style="padding-left: 20px; color: #334155; font-size: 15px; margin: 8px 0;">\n  <li>Primeiro item</li>\n  <li>Segundo item</li>\n</ul>`,
  },
  {
    id: 'divider',
    label: 'Linha divisória',
    description: 'Separa seções da página',
    buildSnippet: (pt) =>
      pt
        ? `<divisor estilo="border: 0px solid transparent; border-top: 1px solid #e2e8f0; margin: 16px 0;">`
        : `<hr style="border: 0px solid transparent; border-top: 1px solid #e2e8f0; margin: 16px 0;">`,
  },
];

function getLineIndentAt(text: string, offset: number): string {
  const lineStart = text.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;
  let indent = '';
  for (let i = lineStart; i < text.length && (text[i] === ' ' || text[i] === '\t'); i += 1) {
    indent += text[i];
  }
  return indent;
}

function indentSnippet(snippet: string, indent: string): string {
  if (!indent) return snippet;
  return snippet
    .split('\n')
    .map((line) => (line ? indent + line : line))
    .join('\n');
}

export interface StructuralEditResult {
  html: string;
  selectedPath: string | null;
}

export function insertElementInHtml(
  html: string,
  targetPath: string,
  mode: 'inside' | 'after',
  snippet: string
): StructuralEditResult {
  const cleanSnippet = snippet.trim();
  if (!cleanSnippet) return {html, selectedPath: targetPath};

  const elements = parseSourceHtmlElements(html);
  const target = targetPath === 'body' ? null : elements.find((el) => el.path === targetPath);

  let insertPos = html.length;
  let nextHtml = html;

  if (!target || (mode === 'inside' && target.isVoid)) {
    if (target && target.isVoid) {
      const indent = getLineIndentAt(html, target.openTagStart);
      insertPos = target.closeTagEnd;
      const insertedBlock = `\n${indentSnippet(cleanSnippet, indent)}`;
      nextHtml = html.slice(0, insertPos) + insertedBlock + html.slice(insertPos);
    } else {
      const closeBodyMatch = /<\/(?:body|corpo)\s*>/i.exec(html);
      if (closeBodyMatch) {
        const bodyCloseIdx = closeBodyMatch.index;
        const indent = getLineIndentAt(html, bodyCloseIdx) + '  ';
        const prefix = bodyCloseIdx > 0 && html[bodyCloseIdx - 1] !== '\n' ? '\n' : '';
        insertPos = bodyCloseIdx;
        nextHtml =
          html.slice(0, bodyCloseIdx) +
          `${prefix}${indentSnippet(cleanSnippet, indent)}\n` +
          html.slice(bodyCloseIdx);
      } else {
        const trimmedEnd = html.trimEnd();
        const separator = trimmedEnd ? '\n' : '';
        insertPos = trimmedEnd.length;
        nextHtml = `${trimmedEnd}${separator}${cleanSnippet}\n`;
      }
    }
  } else if (mode === 'inside' && target.innerEnd >= 0) {
    const baseIndent = getLineIndentAt(html, target.openTagStart);
    const childIndent = `${baseIndent}  `;
    insertPos = target.innerEnd;
    const prefix = insertPos > 0 && html[insertPos - 1] !== '\n' ? '\n' : '';
    const suffix = html.slice(insertPos).startsWith('\n') ? '' : `\n${baseIndent}`;
    nextHtml =
      html.slice(0, insertPos) +
      `${prefix}${indentSnippet(cleanSnippet, childIndent)}${suffix}` +
      html.slice(insertPos);
  } else {
    const indent = getLineIndentAt(html, target.openTagStart);
    insertPos = target.closeTagEnd;
    const insertedBlock = `\n${indentSnippet(cleanSnippet, indent)}`;
    nextHtml = html.slice(0, insertPos) + insertedBlock + html.slice(insertPos);
  }

  const nextElements = parseSourceHtmlElements(nextHtml);
  const insertedEl = nextElements.find(
    (el) => !SKIP_ANNOTATE_TAGS.has(el.canonicalTag) && el.openTagStart >= insertPos
  );
  return {
    html: nextHtml,
    selectedPath: insertedEl?.path ?? null,
  };
}

export function duplicateElementInHtml(html: string, path: string): StructuralEditResult {
  if (!path || path === 'body') return {html, selectedPath: path};
  const elements = parseSourceHtmlElements(html);
  const target = elements.find((el) => el.path === path);
  if (!target || target.closeTagEnd <= target.openTagStart) {
    return {html, selectedPath: path};
  }

  const rawBlock = html.slice(target.openTagStart, target.closeTagEnd);
  const indent = getLineIndentAt(html, target.openTagStart);
  const insertPos = target.closeTagEnd;
  const nextHtml =
    html.slice(0, insertPos) + `\n${indent}${rawBlock}` + html.slice(insertPos);

  const nextElements = parseSourceHtmlElements(nextHtml);
  const duplicated = nextElements.find(
    (el) => !SKIP_ANNOTATE_TAGS.has(el.canonicalTag) && el.openTagStart >= insertPos
  );

  return {
    html: nextHtml,
    selectedPath: duplicated?.path ?? path,
  };
}

export function deleteElementInHtml(html: string, path: string): StructuralEditResult {
  if (!path || path === 'body') return {html, selectedPath: 'body'};
  const elements = parseSourceHtmlElements(html);
  const target = elements.find((el) => el.path === path);
  if (!target) return {html, selectedPath: 'body'};

  const parentPath = target.parentPath;
  const visibleSiblings = elements.filter(
    (el) => el.parentPath === parentPath && !SKIP_ANNOTATE_TAGS.has(el.canonicalTag)
  );
  const sibIndex = visibleSiblings.findIndex((el) => el.path === path);
  const fallbackSibling =
    visibleSiblings[sibIndex + 1] ?? visibleSiblings[sibIndex - 1] ?? null;
  const nextFocusOffset = fallbackSibling
    ? fallbackSibling.openTagStart > target.openTagStart
      ? target.openTagStart
      : fallbackSibling.openTagStart
    : -1;

  // Cleanly remove element and surrounding horizontal spaces on empty line
  let start = target.openTagStart;
  let end = target.closeTagEnd;
  const lineStart = html.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const beforeOnLine = html.slice(lineStart, start);
  const nextNewline = html.indexOf('\n', end);
  const afterOnLine = nextNewline === -1 ? html.slice(end) : html.slice(end, nextNewline);

  if (/^[ \t]*$/.test(beforeOnLine) && /^[ \t]*$/.test(afterOnLine)) {
    start = lineStart;
    if (nextNewline !== -1) {
      end = nextNewline + 1;
    } else if (lineStart > 0) {
      start = lineStart - 1;
    }
  }

  const nextHtml = html.slice(0, start) + html.slice(end);
  if (!fallbackSibling) {
    return {html: nextHtml, selectedPath: parentPath ?? 'body'};
  }

  const nextElements = parseSourceHtmlElements(nextHtml);
  const nextSelected =
    nextElements.find(
      (el) =>
        !SKIP_ANNOTATE_TAGS.has(el.canonicalTag) &&
        el.parentPath === parentPath &&
        el.openTagStart >= nextFocusOffset
    ) ??
    nextElements.find(
      (el) => !SKIP_ANNOTATE_TAGS.has(el.canonicalTag) && el.parentPath === parentPath
    );

  return {
    html: nextHtml,
    selectedPath: nextSelected?.path ?? parentPath ?? 'body',
  };
}

export function moveElementOrderInHtml(
  html: string,
  path: string,
  direction: 'up' | 'down'
): StructuralEditResult {
  if (!path || path === 'body') return {html, selectedPath: path};
  const elements = parseSourceHtmlElements(html);
  const target = elements.find((el) => el.path === path);
  if (!target) return {html, selectedPath: path};

  const siblings = elements.filter(
    (el) =>
      el.parentPath === target.parentPath && !SKIP_ANNOTATE_TAGS.has(el.canonicalTag)
  );
  const idx = siblings.findIndex((el) => el.path === path);
  if (idx === -1) return {html, selectedPath: path};

  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return {html, selectedPath: path};

  const first = direction === 'up' ? siblings[swapIdx] : target;
  const second = direction === 'up' ? target : siblings[swapIdx];

  const firstRaw = html.slice(first.openTagStart, first.closeTagEnd);
  const betweenRaw = html.slice(first.closeTagEnd, second.openTagStart);
  const secondRaw = html.slice(second.openTagStart, second.closeTagEnd);

  const nextHtml =
    html.slice(0, first.openTagStart) +
    secondRaw +
    betweenRaw +
    firstRaw +
    html.slice(second.closeTagEnd);

  const trackedOffset =
    direction === 'up'
      ? first.openTagStart
      : first.openTagStart + secondRaw.length + betweenRaw.length;

  const nextElements = parseSourceHtmlElements(nextHtml);
  const movedEl = nextElements.find(
    (el) =>
      !SKIP_ANNOTATE_TAGS.has(el.canonicalTag) &&
      el.parentPath === target.parentPath &&
      el.openTagStart >= trackedOffset
  );

  return {
    html: nextHtml,
    selectedPath: movedEl?.path ?? siblings[swapIdx].path,
  };
}

export function convertElementLinkTypeInHtml(
  html: string,
  path: string,
  toTag: 'a' | 'button',
  portugueseMode = false
): StructuralEditResult {
  if (!path || path === 'body') return {html, selectedPath: path};
  const elements = parseSourceHtmlElements(html);
  const target = elements.find((el) => el.path === path);
  if (!target || target.isVoid || target.innerStart < 0) {
    return {html, selectedPath: path};
  }

  const rawOpen = html.slice(target.openTagStart, target.openTagEnd);
  const innerHtml = html.slice(target.innerStart, target.innerEnd);
  const newTagName = portugueseMode ? (toTag === 'a' ? 'ligacao' : 'botao') : toTag;

  // Replace tag name at start of opening tag
  const openTagMatch = /^<\s*[a-zA-Z\u00C0-\u024F0-9:-]+/.exec(rawOpen);
  if (!openTagMatch) return {html, selectedPath: path};
  let nextOpen = `<${newTagName}${rawOpen.slice(openTagMatch[0].length)}`;

  if (toTag === 'a') {
    const attrs = parseOpenTagAttributes(nextOpen);
    const hasHref = attrs.some((a) => ['href', 'destino', 'endereco'].includes(a.normName));
    if (!hasHref) {
      nextOpen = upsertTagAttribute(
        nextOpen,
        ['href', 'destino', 'endereco'],
        portugueseMode ? 'destino' : 'href',
        'https://exemplo.com'
      );
      nextOpen = upsertTagAttribute(
        nextOpen,
        ['target', 'alvo'],
        portugueseMode ? 'alvo' : 'target',
        portugueseMode ? '_nova-aba' : '_blank'
      );
    }
    nextOpen = upsertTagAttribute(
      nextOpen,
      ['type', 'tipo'],
      portugueseMode ? 'tipo' : 'type',
      null
    );

    const updatedAttrs = parseOpenTagAttributes(nextOpen);
    const existingStyle = updatedAttrs.find(
      (a) => a.normName === 'style' || a.normName === 'estilo'
    );
    const styleUpdates: Record<string, string | null> = {};
    const existingEntries = new Map(
      mergeStyleDeclarations(existingStyle?.value ?? '', {})
    );
    if (!existingEntries.has('display')) styleUpdates.display = 'inline-block';
    if (!existingEntries.has('text-decoration')) styleUpdates['text-decoration'] = 'none';
    if (Object.keys(styleUpdates).length > 0) {
      const merged = mergeStyleDeclarations(existingStyle?.value ?? '', styleUpdates);
      nextOpen = upsertTagAttribute(
        nextOpen,
        ['style', 'estilo'],
        portugueseMode ? 'estilo' : 'style',
        merged.map(([k, v]) => `${k}: ${v}`).join('; ')
      );
    }
  } else {
    nextOpen = upsertTagAttribute(
      nextOpen,
      ['href', 'destino', 'endereco'],
      portugueseMode ? 'destino' : 'href',
      null
    );
    nextOpen = upsertTagAttribute(
      nextOpen,
      ['target', 'alvo'],
      portugueseMode ? 'alvo' : 'target',
      null
    );
    nextOpen = upsertTagAttribute(
      nextOpen,
      ['type', 'tipo'],
      portugueseMode ? 'tipo' : 'type',
      portugueseMode ? 'botao' : 'button'
    );
  }

  const nextHtml =
    html.slice(0, target.openTagStart) +
    nextOpen +
    innerHtml +
    `</${newTagName}>` +
    html.slice(target.closeTagEnd);

  return {html: nextHtml, selectedPath: path};
}

export function buildVisualEditOverlayScript(
  runId: string,
  initialSelectedPath: string | null = null
): string {
  return `
(function () {
  var RUN_ID = ${JSON.stringify(runId)};
  var INITIAL_PATH = ${JSON.stringify(initialSelectedPath)};
  var paused = false;
  var toolMode = 'move';
  var selectedPath = null;
  var editingEl = null;

  var FRIENDLY = ${JSON.stringify(FRIENDLY_TAG_NAMES)};

  function getFriendly(tag) {
    var lower = (tag || '').toLowerCase();
    return FRIENDLY[lower] || lower;
  }

  function rgbToHex(colorStr) {
    if (!colorStr || colorStr === 'transparent') return '#000000';
    var m = colorStr.match(/rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)/i);
    if (!m) return '#000000';
    var r = Math.min(255, Math.max(0, parseInt(m[1], 10)));
    var g = Math.min(255, Math.max(0, parseInt(m[2], 10)));
    var b = Math.min(255, Math.max(0, parseInt(m[3], 10)));
    return (
      '#' +
      [r, g, b]
        .map(function (n) {
          var h = n.toString(16);
          return h.length === 1 ? '0' + h : h;
        })
        .join('')
    );
  }

  function isTransparentColor(colorStr) {
    if (!colorStr || colorStr === 'transparent') return true;
    var m = colorStr.match(/rgba\\(\\s*\\d+\\s*,\\s*\\d+\\s*,\\s*\\d+\\s*,\\s*([\\d.]+)\\s*\\)/i);
    if (m && parseFloat(m[1]) === 0) return true;
    return false;
  }

  function formatDisplayColor(colorStr, transparentFallback) {
    if (isTransparentColor(colorStr)) return transparentFallback;
    var m = colorStr.match(/rgba\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*([\\d.]+)\\s*\\)/i);
    if (m) {
      var a = parseFloat(m[4]);
      if (a > 0 && a < 1) {
        return 'rgba(' + m[1] + ', ' + m[2] + ', ' + m[3] + ', ' + Number(a.toFixed(2)) + ')';
      }
    }
    return rgbToHex(colorStr);
  }

  function parsePx(val) {
    var num = parseFloat(val);
    return isFinite(num) ? Math.round(num) : 0;
  }

  function normalizeAlign(val) {
    if (val === 'center' || val === 'right' || val === 'justify') return val;
    if (val === 'end') return 'right';
    return 'left';
  }

  function findElementByPath(path) {
    if (path === 'body') return document.body;
    if (!path) return null;
    return document.querySelector('[data-treks-path="' + path.replace(/"/g, '\\"') + '"]');
  }

  function resolveEditableTarget(node) {
    if (!node || node.nodeType !== 1) return document.body;
    if (node.closest && node.closest('[data-treks-internal="true"]')) return null;
    if (node === document.documentElement || node === document.body) return document.body;
    var closest = node.closest ? node.closest('[data-treks-path]') : null;
    return closest || document.body;
  }

  function getPathForEl(el) {
    if (!el || el === document.body || el === document.documentElement) return 'body';
    return el.getAttribute('data-treks-path') || 'body';
  }

  function buildSnapshot(el) {
    if (!el) return null;
    var isBody = el === document.body;
    var path = getPathForEl(el);
    var tag = el.tagName.toLowerCase();
    var cs = window.getComputedStyle(el);

    var breadcrumbs = [{ path: 'body', label: 'Página' }];
    if (!isBody) {
      var chain = [];
      var cur = el;
      while (cur && cur !== document.body) {
        var p = cur.getAttribute('data-treks-path');
        if (p) {
          chain.unshift({ path: p, label: getFriendly(cur.tagName) });
        }
        cur = cur.parentElement;
      }
      breadcrumbs = breadcrumbs.concat(chain);
    }

    var childElems = [];
    for (var i = 0; i < el.children.length; i += 1) {
      var ch = el.children[i];
      if (ch.getAttribute('data-treks-internal') === 'true') continue;
      var cp = ch.getAttribute('data-treks-path');
      if (cp) {
        childElems.push({ path: cp, label: getFriendly(ch.tagName) + ' (' + ch.tagName.toLowerCase() + ')' });
      }
    }

    var voidTags = { AREA:1, BASE:1, BR:1, COL:1, EMBED:1, HR:1, IMG:1, INPUT:1, LINK:1, META:1, SOURCE:1, TRACK:1, WBR:1 };
    var containerTags = { BODY:1, DIV:1, SECTION:1, ARTICLE:1, MAIN:1, HEADER:1, FOOTER:1, NAV:1, ASIDE:1, FORM:1, UL:1, OL:1 };
    var isVoid = Boolean(voidTags[el.tagName]);
    var isContainer = !isVoid && Boolean(containerTags[el.tagName]);
    var hasChildElements = childElems.length > 0;

    var canMoveUp = false;
    var canMoveDown = false;
    if (!isBody && el.parentElement) {
      var siblings = [];
      for (var sIdx = 0; sIdx < el.parentElement.children.length; sIdx += 1) {
        var sib = el.parentElement.children[sIdx];
        if (sib.getAttribute('data-treks-internal') === 'true') continue;
        if (sib.getAttribute('data-treks-path')) {
          siblings.push(sib);
        }
      }
      var myIdx = siblings.indexOf(el);
      canMoveUp = myIdx > 0;
      canMoveDown = myIdx >= 0 && myIdx < siblings.length - 1;
    }

    var inlineProps = [];
    var checkProps = [
      'color', 'background-color', 'background', 'background-image', 'border-color', 'border-style', 'border-width',
      'border-radius', 'font-size', 'font-weight', 'font-family', 'font-style', 'line-height', 'letter-spacing',
      'text-align', 'text-decoration', 'text-transform', 'text-shadow', 'white-space',
      'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
      'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
      'position', 'left', 'top', 'right', 'bottom', 'z-index', 'opacity', 'box-shadow',
      'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
      'box-sizing', 'overflow', 'aspect-ratio', 'display',
      'flex-direction', 'justify-content', 'align-items', 'flex-wrap', 'gap', 'grid-template-columns',
      'cursor', 'object-fit', 'filter', 'backdrop-filter', 'transform', 'transition', 'animation'
    ];
    for (var k = 0; k < checkProps.length; k += 1) {
      if (el.style.getPropertyValue(checkProps[k])) {
        inlineProps.push(checkProps[k]);
      }
    }

    var rawAttrs = {};
    if (!isBody && el.attributes) {
      for (var ai = 0; ai < el.attributes.length; ai += 1) {
        var at = el.attributes[ai];
        if (!at || at.name === 'data-treks-path' || at.name === 'data-treks-selected' || at.name === 'data-treks-visual-editing' || at.name === 'style' || at.name === 'contenteditable') continue;
        rawAttrs[at.name] = at.value;
      }
    }

    var computedPos = cs.position || 'static';
    var offsetX = computedPos === 'static' ? 0 : parsePx(cs.left);
    var offsetY = computedPos === 'static' ? 0 : parsePx(cs.top);
    var parsedOpacity = parseFloat(cs.opacity);
    var opacityPct = isFinite(parsedOpacity) ? Math.min(100, Math.max(0, Math.round(parsedOpacity * 100))) : 100;
    var inlineShadow = (el.style.getPropertyValue('box-shadow') || '').trim();
    var shadowMode = 'none';
    if (inlineShadow && inlineShadow !== 'none') {
      shadowMode = (inlineShadow.indexOf('20px') !== -1 || inlineShadow.indexOf('24px') !== -1 || inlineShadow.indexOf('0.22') !== -1) ? 'strong' : 'soft';
    } else if (cs.boxShadow && cs.boxShadow !== 'none') {
      shadowMode = 'soft';
    }
    var inlineWidth = (el.style.getPropertyValue('width') || '').trim();
    var widthMode = inlineWidth === '100%' ? 'full' : (inlineWidth === '50%' ? 'half' : 'auto');

    return {
      path: path,
      tagName: tag,
      canonicalTag: tag,
      friendlyLabel: getFriendly(tag),
      isBody: isBody,
      isVoid: isVoid,
      isContainer: isContainer,
      hasChildElements: hasChildElements,
      canMoveUp: canMoveUp,
      canMoveDown: canMoveDown,
      childrenSummary: childElems.slice(0, 6),
      breadcrumbs: breadcrumbs,
      text: !isBody && !isVoid && !hasChildElements ? (el.textContent || '') : '',
      id: !isBody ? (el.getAttribute('id') || '') : '',
      className: !isBody ? (el.getAttribute('class') || '') : '',
      rawAttrs: rawAttrs,
      attrs: {
        href: tag === 'a' ? (el.getAttribute('href') || '') : undefined,
        target: tag === 'a' ? (el.getAttribute('target') || '') : undefined,
        src: tag === 'img' ? (el.getAttribute('src') || '') : undefined,
        alt: tag === 'img' ? (el.getAttribute('alt') || '') : undefined,
        placeholder: (tag === 'input' || tag === 'textarea') ? (el.getAttribute('placeholder') || '') : undefined,
      },
      computed: {
        color: rgbToHex(cs.color),
        colorDisplay: formatDisplayColor(cs.color, '#000000'),
        backgroundColor: isTransparentColor(cs.backgroundColor) ? '#ffffff' : rgbToHex(cs.backgroundColor),
        backgroundColorDisplay: formatDisplayColor(cs.backgroundColor, 'transparent'),
        backgroundTransparent: isTransparentColor(cs.backgroundColor),
        borderColor: isTransparentColor(cs.borderTopColor) ? '#cbd5e1' : rgbToHex(cs.borderTopColor),
        borderColorDisplay: (isTransparentColor(cs.borderTopColor) || parsePx(cs.borderTopWidth) === 0)
          ? 'transparent'
          : formatDisplayColor(cs.borderTopColor, 'transparent'),
        borderTransparent: isTransparentColor(cs.borderTopColor) || parsePx(cs.borderTopWidth) === 0,
        fontSize: parsePx(cs.fontSize) || 16,
        fontWeight: String(cs.fontWeight || '400'),
        fontFamily: String(cs.fontFamily || ''),
        fontStyle: String(cs.fontStyle || 'normal'),
        lineHeight: String(cs.lineHeight || ''),
        letterSpacing: String(cs.letterSpacing || ''),
        textAlign: normalizeAlign(cs.textAlign),
        textDecoration: String(cs.textDecorationLine || 'none'),
        textTransform: String(cs.textTransform || 'none'),
        textShadow: String(cs.textShadow || 'none'),
        whiteSpace: String(cs.whiteSpace || 'normal'),
        padding: parsePx(cs.paddingTop),
        paddingTop: parsePx(cs.paddingTop),
        paddingRight: parsePx(cs.paddingRight),
        paddingBottom: parsePx(cs.paddingBottom),
        paddingLeft: parsePx(cs.paddingLeft),
        marginTop: parsePx(cs.marginTop),
        marginRight: parsePx(cs.marginRight),
        marginBottom: parsePx(cs.marginBottom),
        marginLeft: parsePx(cs.marginLeft),
        borderRadius: parsePx(cs.borderTopLeftRadius),
        borderTopLeftRadius: parsePx(cs.borderTopLeftRadius),
        borderTopRightRadius: parsePx(cs.borderTopRightRadius),
        borderBottomRightRadius: parsePx(cs.borderBottomRightRadius),
        borderBottomLeftRadius: parsePx(cs.borderBottomLeftRadius),
        borderWidth: parsePx(cs.borderTopWidth),
        borderStyle: String(cs.borderTopStyle || 'none'),
        position: computedPos,
        offsetX: offsetX,
        offsetY: offsetY,
        right: String(el.style.getPropertyValue('right') || ''),
        bottom: String(el.style.getPropertyValue('bottom') || ''),
        zIndex: String(el.style.getPropertyValue('z-index') || cs.zIndex || 'auto'),
        opacity: opacityPct,
        shadowMode: shadowMode,
        boxShadow: String(el.style.getPropertyValue('box-shadow') || cs.boxShadow || 'none'),
        widthMode: widthMode,
        width: String(el.style.getPropertyValue('width') || ''),
        height: String(el.style.getPropertyValue('height') || ''),
        minWidth: String(el.style.getPropertyValue('min-width') || ''),
        maxWidth: String(el.style.getPropertyValue('max-width') || ''),
        minHeight: String(el.style.getPropertyValue('min-height') || ''),
        maxHeight: String(el.style.getPropertyValue('max-height') || ''),
        boxSizing: String(cs.boxSizing || 'content-box'),
        overflow: String(cs.overflow || 'visible'),
        aspectRatio: String(el.style.getPropertyValue('aspect-ratio') || ''),
        display: String(cs.display || 'block'),
        flexDirection: String(cs.flexDirection || 'row'),
        justifyContent: cs.justifyContent === 'normal' ? 'flex-start' : String(cs.justifyContent || 'flex-start'),
        alignItems: cs.alignItems === 'normal' ? 'stretch' : String(cs.alignItems || 'stretch'),
        flexWrap: String(cs.flexWrap || 'nowrap'),
        gap: String(el.style.getPropertyValue('gap') || cs.gap || ''),
        gridTemplateColumns: String(el.style.getPropertyValue('grid-template-columns') || ''),
        cursor: String(cs.cursor || 'auto'),
        backgroundImage: String(el.style.getPropertyValue('background-image') || el.style.getPropertyValue('background') || ''),
        backgroundSize: String(cs.backgroundSize || 'auto'),
        backgroundPosition: String(cs.backgroundPosition || '0% 0%'),
        backgroundRepeat: String(cs.backgroundRepeat || 'repeat'),
        objectFit: String(cs.objectFit || 'fill'),
        filter: String(el.style.getPropertyValue('filter') || ''),
        backdropFilter: String(el.style.getPropertyValue('backdrop-filter') || ''),
        transform: String(el.style.getPropertyValue('transform') || ''),
        transition: String(el.style.getPropertyValue('transition') || ''),
        animation: String(el.style.getPropertyValue('animation') || ''),
      },
      inlineProps: inlineProps,
    };
  }

  function buildDomTree(rootEl, depth) {
    if (!rootEl || depth > 10) return null;
    var isBody = rootEl === document.body;
    var path = getPathForEl(rootEl);
    var tag = rootEl.tagName.toLowerCase();
    var children = [];
    for (var i = 0; i < rootEl.children.length; i += 1) {
      var ch = rootEl.children[i];
      if (!ch || ch.getAttribute('data-treks-internal') === 'true') continue;
      if (ch.tagName === 'SCRIPT' || ch.tagName === 'STYLE') continue;
      var cp = ch.getAttribute('data-treks-path');
      if (!cp) continue;
      var node = buildDomTree(ch, depth + 1);
      if (node) children.push(node);
    }
    return {
      path: path,
      tagName: tag,
      label: isBody ? 'Página inteira' : getFriendly(tag),
      id: !isBody ? (rootEl.getAttribute('id') || undefined) : undefined,
      className: !isBody ? (rootEl.getAttribute('class') || undefined) : undefined,
      children: children
    };
  }

  function emitDomTree() {
    var tree = buildDomTree(document.body, 0);
    if (!tree) return;
    window.parent.postMessage({
      source: 'traco-visual',
      runId: RUN_ID,
      type: 'dom-tree',
      tree: tree
    }, '*');
  }

  // Create overlay UI inside iframe (non-intrusive fixed boxes)
  var overlayStyle = document.createElement('style');
  overlayStyle.setAttribute('data-treks-internal', 'true');
  overlayStyle.textContent = [
    'html:not(.treks-iframe-cursor)[data-treks-visual-active="true"]:not([data-treks-tool-mode="text"]):not([data-treks-tool-mode="resize"]) [data-treks-path], html:not(.treks-iframe-cursor)[data-treks-visual-active="true"]:not([data-treks-tool-mode="text"]):not([data-treks-tool-mode="resize"]) [data-treks-drag-handle="true"] { cursor: grab !important; }',
    'html:not(.treks-iframe-cursor)[data-treks-visual-active="true"][data-treks-tool-mode="text"] [data-treks-path] { cursor: default !important; }',
    'html:not(.treks-iframe-cursor)[data-treks-visual-active="true"][data-treks-tool-mode="resize"] [data-treks-path] { cursor: crosshair !important; }',
    'html[data-treks-show-outlines="true"] [data-treks-path] { outline: 1px dashed rgba(56, 189, 248, 0.55) !important; outline-offset: -1px !important; }',
    '[data-treks-visual-active="true"] [data-treks-selected="true"] { touch-action: none !important; }',
    '[data-treks-visual-dragging="true"], [data-treks-visual-dragging="true"] * { user-select: none !important; -webkit-user-select: none !important; }',
    'html:not(.treks-iframe-cursor)[data-treks-visual-dragging="true"], html:not(.treks-iframe-cursor)[data-treks-visual-dragging="true"] * { cursor: grabbing !important; }',
    '[data-treks-visual-resizing="true"], [data-treks-visual-resizing="true"] * { user-select: none !important; -webkit-user-select: none !important; }',
    'html:not(.treks-iframe-cursor)[data-treks-resize-dir="e"], html:not(.treks-iframe-cursor)[data-treks-resize-dir="e"] *, html:not(.treks-iframe-cursor)[data-treks-resize-dir="w"], html:not(.treks-iframe-cursor)[data-treks-resize-dir="w"] * { cursor: ew-resize !important; }',
    'html:not(.treks-iframe-cursor)[data-treks-resize-dir="s"], html:not(.treks-iframe-cursor)[data-treks-resize-dir="s"] *, html:not(.treks-iframe-cursor)[data-treks-resize-dir="n"], html:not(.treks-iframe-cursor)[data-treks-resize-dir="n"] * { cursor: ns-resize !important; }',
    'html:not(.treks-iframe-cursor)[data-treks-resize-dir="se"], html:not(.treks-iframe-cursor)[data-treks-resize-dir="se"] * { cursor: nwse-resize !important; }',
    '[data-treks-visual-editing="true"] { outline: 2px solid #0ea5e9 !important; outline-offset: 2px !important; user-select: text !important; -webkit-user-select: text !important; }',
    'html:not(.treks-iframe-cursor) [data-treks-visual-editing="true"] { cursor: text !important; }',
  ].join('\\n');
  document.head.appendChild(overlayStyle);

  var hoverBox = document.createElement('div');
  hoverBox.setAttribute('data-treks-internal', 'true');
  hoverBox.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483645;border:1.5px dashed #38bdf8;border-radius:3px;display:none;box-sizing:border-box;';

  var hoverTag = document.createElement('div');
  hoverTag.setAttribute('data-treks-internal', 'true');
  hoverTag.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483646;background:#0284c7;color:#fff;font:600 10px/1.2 system-ui,sans-serif;padding:2px 6px;border-radius:4px;white-space:nowrap;display:none;box-shadow:0 2px 6px rgba(0,0,0,0.18);';

  var selectBox = document.createElement('div');
  selectBox.setAttribute('data-treks-internal', 'true');
  selectBox.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483644;border:2px solid #2563eb;border-radius:3px;display:none;box-sizing:border-box;box-shadow:0 0 0 1px rgba(255,255,255,0.65);';

  var dragHandle = document.createElement('button');
  dragHandle.type = 'button';
  dragHandle.setAttribute('data-treks-internal', 'true');
  dragHandle.setAttribute('data-treks-drag-handle', 'true');
  dragHandle.setAttribute('aria-label', 'Segure e arraste para mover');
  dragHandle.textContent = ':: Mover';
  dragHandle.style.cssText = 'position:fixed;z-index:2147483647;display:none;align-items:center;gap:4px;background:#2563eb;color:#fff;border:1px solid rgba(255,255,255,0.4);font:600 11px/1 system-ui,sans-serif;padding:4px 8px;border-radius:6px;white-space:nowrap;touch-action:none;box-shadow:0 2px 8px rgba(0,0,0,0.22);user-select:none;-webkit-user-select:none;';

  var dragCoordsTag = document.createElement('div');
  dragCoordsTag.setAttribute('data-treks-internal', 'true');
  dragCoordsTag.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;background:#0f172a;color:#f8fafc;font:600 11px/1.2 ui-monospace,SFMono-Regular,monospace;padding:3px 7px;border-radius:5px;white-space:nowrap;display:none;box-shadow:0 2px 8px rgba(0,0,0,0.25);';

  function makeResizeBar(dir, cursor, label) {
    var bar = document.createElement('div');
    bar.setAttribute('data-treks-internal', 'true');
    bar.setAttribute('data-treks-resize-handle', dir);
    bar.setAttribute('title', label);
    bar.style.cssText = 'position:fixed;z-index:2147483647;display:none;background:#2563eb;border:1.5px solid #fff;border-radius:999px;box-shadow:0 1px 6px rgba(0,0,0,0.28);touch-action:none;box-sizing:border-box;cursor:' + cursor + ';';
    return bar;
  }

  var resizeHandleN = makeResizeBar('n', 'ns-resize', 'Arrastar para ajustar altura');
  var resizeHandleS = makeResizeBar('s', 'ns-resize', 'Arrastar para ajustar altura');
  var resizeHandleE = makeResizeBar('e', 'ew-resize', 'Arrastar para ajustar largura');
  var resizeHandleW = makeResizeBar('w', 'ew-resize', 'Arrastar para ajustar largura');
  var resizeHandleSE = makeResizeBar('se', 'nwse-resize', 'Arrastar para ajustar largura e altura');

  var dragState = null;
  var resizeState = null;
  var suppressNextClickUntil = 0;

  document.documentElement.setAttribute('data-treks-visual-active', 'true');
  document.documentElement.setAttribute('data-treks-tool-mode', toolMode);
  document.body.appendChild(hoverBox);
  document.body.appendChild(hoverTag);
  document.body.appendChild(selectBox);
  document.body.appendChild(dragHandle);
  document.body.appendChild(resizeHandleN);
  document.body.appendChild(resizeHandleS);
  document.body.appendChild(resizeHandleE);
  document.body.appendChild(resizeHandleW);
  document.body.appendChild(resizeHandleSE);
  document.body.appendChild(dragCoordsTag);

  function markSelectedAttr(targetEl) {
    var prevMarked = document.querySelectorAll('[data-treks-selected="true"]');
    for (var i = 0; i < prevMarked.length; i += 1) {
      prevMarked[i].removeAttribute('data-treks-selected');
    }
    if (targetEl && targetEl !== document.body && !paused) {
      targetEl.setAttribute('data-treks-selected', 'true');
    }
  }

  function positionBox(box, el) {
    if (!el || paused) {
      box.style.display = 'none';
      return null;
    }
    var r = el === document.body
      ? { left: 2, top: 2, width: Math.max(0, window.innerWidth - 4), height: Math.max(0, window.innerHeight - 4) }
      : el.getBoundingClientRect();
    if (r.width <= 0 && r.height <= 0) {
      box.style.display = 'none';
      return null;
    }
    box.style.display = 'block';
    box.style.left = r.left + 'px';
    box.style.top = r.top + 'px';
    box.style.width = r.width + 'px';
    box.style.height = r.height + 'px';
    return r;
  }

  function hideResizeHandles() {
    resizeHandleN.style.display = 'none';
    resizeHandleS.style.display = 'none';
    resizeHandleE.style.display = 'none';
    resizeHandleW.style.display = 'none';
    resizeHandleSE.style.display = 'none';
  }

  function positionResizeHandles(rect) {
    if (!rect || rect.width < 4 || rect.height < 4) {
      hideResizeHandles();
      return;
    }
    var hBarW = Math.min(34, Math.max(14, rect.width * 0.4));
    var vBarH = Math.min(34, Math.max(14, rect.height * 0.4));

    resizeHandleN.style.display = 'block';
    resizeHandleN.style.width = hBarW + 'px';
    resizeHandleN.style.height = '7px';
    resizeHandleN.style.left = (rect.left + rect.width / 2 - hBarW / 2) + 'px';
    resizeHandleN.style.top = (rect.top - 3.5) + 'px';

    resizeHandleS.style.display = 'block';
    resizeHandleS.style.width = hBarW + 'px';
    resizeHandleS.style.height = '7px';
    resizeHandleS.style.left = (rect.left + rect.width / 2 - hBarW / 2) + 'px';
    resizeHandleS.style.top = (rect.top + rect.height - 3.5) + 'px';

    resizeHandleE.style.display = 'block';
    resizeHandleE.style.width = '7px';
    resizeHandleE.style.height = vBarH + 'px';
    resizeHandleE.style.left = (rect.left + rect.width - 3.5) + 'px';
    resizeHandleE.style.top = (rect.top + rect.height / 2 - vBarH / 2) + 'px';

    resizeHandleW.style.display = 'block';
    resizeHandleW.style.width = '7px';
    resizeHandleW.style.height = vBarH + 'px';
    resizeHandleW.style.left = (rect.left - 3.5) + 'px';
    resizeHandleW.style.top = (rect.top + rect.height / 2 - vBarH / 2) + 'px';

    resizeHandleSE.style.display = 'block';
    resizeHandleSE.style.width = '12px';
    resizeHandleSE.style.height = '12px';
    resizeHandleSE.style.left = (rect.left + rect.width - 6) + 'px';
    resizeHandleSE.style.top = (rect.top + rect.height - 6) + 'px';
  }

  function refreshBoxes() {
    var sel = selectedPath ? findElementByPath(selectedPath) : null;
    markSelectedAttr(sel);
    if (sel && !editingEl && !paused) {
      var rect = positionBox(selectBox, sel);
      if (rect && sel !== document.body && !dragState && !resizeState) {
        if (toolMode === 'move') {
          dragHandle.style.display = 'inline-flex';
          var handleLeft = Math.max(4, Math.min(window.innerWidth - 76, rect.left));
          var handleTop = rect.top > 28 ? rect.top - 25 : Math.min(window.innerHeight - 28, rect.top + 4);
          dragHandle.style.left = handleLeft + 'px';
          dragHandle.style.top = handleTop + 'px';
          hideResizeHandles();
        } else if (toolMode === 'resize') {
          dragHandle.style.display = 'none';
          positionResizeHandles(rect);
        } else {
          dragHandle.style.display = 'none';
          hideResizeHandles();
        }
      } else {
        dragHandle.style.display = 'none';
        if (resizeState && rect && sel !== document.body) {
          positionResizeHandles(rect);
        } else {
          hideResizeHandles();
        }
      }
    } else {
      selectBox.style.display = 'none';
      dragHandle.style.display = 'none';
      hideResizeHandles();
    }
  }

  function emitSelect(el) {
    var snap = buildSnapshot(el);
    if (!snap) return;
    selectedPath = snap.path;
    hoverBox.style.display = 'none';
    hoverTag.style.display = 'none';
    refreshBoxes();
    window.parent.postMessage({
      source: 'traco-visual',
      runId: RUN_ID,
      type: 'select',
      snapshot: snap
    }, '*');
  }

  function stopInlineEditing() {
    if (!editingEl) return;
    editingEl.removeAttribute('contenteditable');
    editingEl.removeAttribute('data-treks-visual-editing');
    editingEl = null;
    refreshBoxes();
  }

  function startInlineEditing(el, clickX, clickY) {
    if (!el || el === document.body) return;
    var snap = buildSnapshot(el);
    if (!snap || snap.isVoid || snap.hasChildElements) return;
    if (editingEl && editingEl !== el) stopInlineEditing();
    editingEl = el;
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('data-treks-visual-editing', 'true');
    el.focus();
    if (typeof clickX === 'number' && typeof clickY === 'number') {
      try {
        var sel = window.getSelection();
        if (sel) {
          var range = null;
          if (document.caretRangeFromPoint) {
            range = document.caretRangeFromPoint(clickX, clickY);
          } else if (document.caretPositionFromPoint) {
            var pos = document.caretPositionFromPoint(clickX, clickY);
            if (pos && pos.offsetNode) {
              range = document.createRange();
              range.setStart(pos.offsetNode, pos.offset);
              range.collapse(true);
            }
          }
          if (range && el.contains(range.startContainer)) {
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }
      } catch (_) {}
    }
    selectBox.style.display = 'none';
    dragHandle.style.display = 'none';
    hideResizeHandles();
  }

  function updateDragCoords(el, x, y, customText) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    dragCoordsTag.textContent = customText || ('X: ' + x + 'px · Y: ' + y + 'px');
    dragCoordsTag.style.display = 'block';
    dragCoordsTag.style.left = Math.max(4, Math.min(window.innerWidth - 140, r.left)) + 'px';
    dragCoordsTag.style.top = (r.top > 28 ? r.top - 26 : Math.min(window.innerHeight - 28, r.bottom + 6)) + 'px';
  }

  function startDragCandidate(el, clientX, clientY, pointerId, fromHandle) {
    if (paused || editingEl || !el || el === document.body) return;
    var cs = window.getComputedStyle(el);
    var pos = cs.position || 'static';
    var startLeft = 0;
    var startTop = 0;
    if (pos !== 'static') {
      var parsedLeft = parseFloat(cs.left);
      var parsedTop = parseFloat(cs.top);
      startLeft = isFinite(parsedLeft) ? parsedLeft : 0;
      startTop = isFinite(parsedTop) ? parsedTop : 0;
    }
    dragState = {
      el: el,
      path: getPathForEl(el),
      pointerId: pointerId,
      startX: clientX,
      startY: clientY,
      startLeft: startLeft,
      startTop: startTop,
      originalPosition: pos,
      hadInlineRight: Boolean(el.style.getPropertyValue('right')),
      hadInlineBottom: Boolean(el.style.getPropertyValue('bottom')),
      active: Boolean(fromHandle),
      lastLeft: Math.round(startLeft),
      lastTop: Math.round(startTop)
    };
    if (fromHandle) {
      document.documentElement.setAttribute('data-treks-visual-dragging', 'true');
      try { document.documentElement.setPointerCapture(pointerId); } catch (_) {}
      hoverBox.style.display = 'none';
      hoverTag.style.display = 'none';
      dragHandle.style.display = 'none';
      updateDragCoords(el, dragState.lastLeft, dragState.lastTop);
    }
  }

  function startResizeCandidate(el, dir, clientX, clientY, pointerId) {
    if (paused || editingEl || !el || el === document.body) return;
    var rect = el.getBoundingClientRect();
    var cs = window.getComputedStyle(el);
    resizeState = {
      el: el,
      path: getPathForEl(el),
      dir: dir,
      pointerId: pointerId,
      startX: clientX,
      startY: clientY,
      startWidth: Math.max(12, Math.round(rect.width)),
      startHeight: Math.max(12, Math.round(rect.height)),
      lastWidth: Math.max(12, Math.round(rect.width)),
      lastHeight: Math.max(12, Math.round(rect.height)),
      changedWidth: false,
      changedHeight: false,
      originalDisplay: cs.display
    };
    document.documentElement.setAttribute('data-treks-visual-resizing', 'true');
    document.documentElement.setAttribute('data-treks-resize-dir', dir);
    try { document.documentElement.setPointerCapture(pointerId); } catch (_) {}
    hoverBox.style.display = 'none';
    hoverTag.style.display = 'none';
    updateDragCoords(el, 0, 0, resizeState.lastWidth + ' × ' + resizeState.lastHeight + ' px');
  }

  document.addEventListener('dragstart', function (e) {
    if (!paused && !editingEl) {
      e.preventDefault();
    }
  }, true);

  document.addEventListener('pointerdown', function (e) {
    if (paused || editingEl) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    var rHandle = e.target && e.target.closest ? e.target.closest('[data-treks-resize-handle]') : null;
    if (rHandle) {
      var rSel = selectedPath ? findElementByPath(selectedPath) : null;
      var dir = rHandle.getAttribute('data-treks-resize-handle');
      if (rSel && rSel !== document.body && dir) {
        e.preventDefault();
        e.stopPropagation();
        startResizeCandidate(rSel, dir, e.clientX, e.clientY, e.pointerId);
      }
      return;
    }

    if (e.target && e.target.closest && e.target.closest('[data-treks-drag-handle="true"]')) {
      var sel = selectedPath ? findElementByPath(selectedPath) : null;
      if (sel && sel !== document.body) {
        e.preventDefault();
        e.stopPropagation();
        startDragCandidate(sel, e.clientX, e.clientY, e.pointerId, true);
      }
      return;
    }

    if (toolMode !== 'move') return;

    var target = resolveEditableTarget(e.target);
    if (!target || target === document.body) return;

    if (e.pointerType !== 'touch' || getPathForEl(target) === selectedPath) {
      startDragCandidate(target, e.clientX, e.clientY, e.pointerId, false);
    }
  }, true);

  window.addEventListener('pointermove', function (e) {
    if (resizeState && resizeState.pointerId === e.pointerId) {
      e.preventDefault();
      var rdx = e.clientX - resizeState.startX;
      var rdy = e.clientY - resizeState.startY;
      var nextW = resizeState.startWidth;
      var nextH = resizeState.startHeight;
      var dir = resizeState.dir;

      if (dir === 'e' || dir === 'se') {
        nextW = Math.max(16, Math.round(resizeState.startWidth + rdx));
        resizeState.changedWidth = true;
      } else if (dir === 'w') {
        nextW = Math.max(16, Math.round(resizeState.startWidth - rdx));
        resizeState.changedWidth = true;
      }
      if (dir === 's' || dir === 'se') {
        nextH = Math.max(16, Math.round(resizeState.startHeight + rdy));
        resizeState.changedHeight = true;
      } else if (dir === 'n') {
        nextH = Math.max(16, Math.round(resizeState.startHeight - rdy));
        resizeState.changedHeight = true;
      }

      resizeState.lastWidth = nextW;
      resizeState.lastHeight = nextH;
      if (resizeState.originalDisplay === 'inline') {
        resizeState.el.style.setProperty('display', 'inline-block');
      }
      if (resizeState.changedWidth) {
        resizeState.el.style.setProperty('width', nextW + 'px');
      }
      if (resizeState.changedHeight) {
        resizeState.el.style.setProperty('height', nextH + 'px');
      }
      refreshBoxes();
      updateDragCoords(resizeState.el, 0, 0, nextW + ' × ' + nextH + ' px');
      return;
    }

    if (!dragState || dragState.pointerId !== e.pointerId) return;
    var dx = e.clientX - dragState.startX;
    var dy = e.clientY - dragState.startY;
    if (!dragState.active) {
      if (Math.sqrt(dx * dx + dy * dy) < 4) return;
      dragState.active = true;
      document.documentElement.setAttribute('data-treks-visual-dragging', 'true');
      try { document.documentElement.setPointerCapture(e.pointerId); } catch (_) {}
      hoverBox.style.display = 'none';
      hoverTag.style.display = 'none';
      if (selectedPath !== dragState.path) {
        emitSelect(dragState.el);
      }
      dragHandle.style.display = 'none';
    }

    e.preventDefault();
    var nextLeft = Math.round(dragState.startLeft + dx);
    var nextTop = Math.round(dragState.startTop + dy);
    dragState.lastLeft = nextLeft;
    dragState.lastTop = nextTop;

    if (dragState.originalPosition === 'static') {
      dragState.el.style.setProperty('position', 'relative');
    }
    if (dragState.originalPosition === 'absolute' || dragState.originalPosition === 'fixed') {
      if (dragState.hadInlineRight) dragState.el.style.removeProperty('right');
      if (dragState.hadInlineBottom) dragState.el.style.removeProperty('bottom');
    }
    dragState.el.style.setProperty('left', nextLeft + 'px');
    dragState.el.style.setProperty('top', nextTop + 'px');

    positionBox(selectBox, dragState.el);
    updateDragCoords(dragState.el, nextLeft, nextTop);
  }, true);

  function finishResize(e) {
    if (!resizeState || (e && typeof e.pointerId === 'number' && resizeState.pointerId !== e.pointerId)) return;
    var fin = resizeState;
    resizeState = null;
    document.documentElement.removeAttribute('data-treks-visual-resizing');
    document.documentElement.removeAttribute('data-treks-resize-dir');
    try { document.documentElement.releasePointerCapture(fin.pointerId); } catch (_) {}
    dragCoordsTag.style.display = 'none';

    if (fin.changedWidth || fin.changedHeight) {
      suppressNextClickUntil = Date.now() + 260;
      var styles = {};
      if (fin.originalDisplay === 'inline') styles.display = 'inline-block';
      if (fin.changedWidth) styles.width = fin.lastWidth + 'px';
      if (fin.changedHeight) styles.height = fin.lastHeight + 'px';
      refreshBoxes();
      var snap = buildSnapshot(fin.el);
      window.parent.postMessage({
        source: 'traco-visual',
        runId: RUN_ID,
        type: 'style-commit',
        path: fin.path,
        styles: styles,
        snapshot: snap
      }, '*');
    }
  }

  function finishDrag(e) {
    finishResize(e);
    if (!dragState || (e && typeof e.pointerId === 'number' && dragState.pointerId !== e.pointerId)) return;
    var finished = dragState;
    dragState = null;
    document.documentElement.removeAttribute('data-treks-visual-dragging');
    try { document.documentElement.releasePointerCapture(finished.pointerId); } catch (_) {}
    dragCoordsTag.style.display = 'none';

    if (finished.active) {
      suppressNextClickUntil = Date.now() + 280;
      var styles = {
        left: finished.lastLeft + 'px',
        top: finished.lastTop + 'px'
      };
      if (finished.originalPosition === 'static') {
        styles.position = 'relative';
      }
      if (finished.originalPosition === 'absolute' || finished.originalPosition === 'fixed') {
        if (finished.hadInlineRight) styles.right = null;
        if (finished.hadInlineBottom) styles.bottom = null;
      }
      refreshBoxes();
      var snap = buildSnapshot(finished.el);
      window.parent.postMessage({
        source: 'traco-visual',
        runId: RUN_ID,
        type: 'style-commit',
        path: finished.path,
        styles: styles,
        snapshot: snap
      }, '*');
    }
  }

  window.addEventListener('pointerup', finishDrag, true);
  window.addEventListener('pointercancel', finishDrag, true);
  window.addEventListener('blur', function () { finishDrag(null); });

  document.addEventListener('mouseover', function (e) {
    if (paused || editingEl || (dragState && dragState.active) || resizeState) return;
    var target = resolveEditableTarget(e.target);
    if (!target || getPathForEl(target) === selectedPath) {
      hoverBox.style.display = 'none';
      hoverTag.style.display = 'none';
      return;
    }
    positionBox(hoverBox, target);
    var r = target === document.body
      ? { left: 6, top: 6 }
      : target.getBoundingClientRect();
    hoverTag.textContent = getFriendly(target.tagName) + ' (' + target.tagName.toLowerCase() + ')';
    hoverTag.style.display = 'block';
    hoverTag.style.left = Math.max(4, r.left) + 'px';
    hoverTag.style.top = (r.top > 24 ? r.top - 22 : r.top + 4) + 'px';
  }, true);

  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget) {
      hoverBox.style.display = 'none';
      hoverTag.style.display = 'none';
    }
  }, true);

  document.addEventListener('click', function (e) {
    if (paused) return;
    if (Date.now() < suppressNextClickUntil) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }
    if (
      e.target &&
      e.target.closest &&
      (e.target.closest('[data-treks-drag-handle="true"]') ||
        e.target.closest('[data-treks-resize-handle]'))
    ) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }
    if (editingEl && (e.target === editingEl || editingEl.contains(e.target))) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    stopInlineEditing();
    var target = resolveEditableTarget(e.target);
    if (target) {
      emitSelect(target);
      if (toolMode === 'text' && target !== document.body) {
        startInlineEditing(target, e.clientX, e.clientY);
      }
    }
  }, true);

  document.addEventListener('dblclick', function (e) {
    if (paused) return;
    if (
      e.target &&
      e.target.closest &&
      (e.target.closest('[data-treks-drag-handle="true"]') ||
        e.target.closest('[data-treks-resize-handle]'))
    ) {
      e.preventDefault();
      return;
    }
    var target = resolveEditableTarget(e.target);
    if (!target || target === document.body) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    emitSelect(target);
    startInlineEditing(target, e.clientX, e.clientY);
  }, true);

  document.addEventListener('input', function (e) {
    if (!editingEl || e.target !== editingEl) return;
    var path = getPathForEl(editingEl);
    window.parent.postMessage({
      source: 'traco-visual',
      runId: RUN_ID,
      type: 'text-input',
      path: path,
      text: editingEl.textContent || ''
    }, '*');
  }, true);

  document.addEventListener('keydown', function (e) {
    if (editingEl) {
      if (e.key === 'Escape') {
        e.preventDefault();
        var current = editingEl;
        stopInlineEditing();
        emitSelect(current);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        var cur = editingEl;
        stopInlineEditing();
        emitSelect(cur);
      }
      return;
    }

    var target = e.target;
    var tag = target && target.tagName ? target.tagName.toUpperCase() : '';
    var isTypingField =
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      Boolean(target && target.isContentEditable);
    if (isTypingField) return;

    var mod = e.ctrlKey || e.metaKey;
    var key = (e.key || '').toLowerCase();
    var action = '';

    if (e.key === 'Escape') {
      action = 'escape';
    } else if (mod && key === 'z' && !e.shiftKey) {
      action = 'undo';
    } else if ((mod && key === 'z' && e.shiftKey) || (mod && key === 'y')) {
      action = 'redo';
    } else if (!paused) {
      if ((e.key === 'Delete' || e.key === 'Backspace') && !mod && !e.altKey) {
        action = 'delete';
      } else if (mod && !e.altKey && !e.shiftKey && key === 'd') {
        action = 'duplicate';
      } else if (mod && !e.altKey && !e.shiftKey && key === 'e') {
        action = 'inline-edit';
      } else if (e.altKey && !mod && e.key === 'ArrowUp') {
        action = 'move-up';
      } else if (e.altKey && !mod && e.key === 'ArrowDown') {
        action = 'move-down';
      } else if (!mod && !e.altKey && !e.shiftKey && key === 'v') {
        action = 'tool-move';
      } else if (!mod && !e.altKey && !e.shiftKey && key === 'w') {
        action = 'tool-text';
      } else if (!mod && !e.altKey && !e.shiftKey && key === 's') {
        action = 'tool-resize';
      }
    }

    if (!action) return;
    e.preventDefault();
    e.stopPropagation();
    window.parent.postMessage({
      source: 'traco-visual',
      runId: RUN_ID,
      type: 'shortcut',
      action: action
    }, '*');
  }, true);

  document.addEventListener('blur', function (e) {
    if (editingEl && e.target === editingEl) {
      var cur = editingEl;
      stopInlineEditing();
      emitSelect(cur);
    }
  }, true);

  window.addEventListener('scroll', refreshBoxes, true);
  window.addEventListener('resize', refreshBoxes, true);

  window.addEventListener('message', function (event) {
    var msg = event.data;
    if (!msg || typeof msg !== 'object' || msg.source !== 'traco-visual-cmd' || msg.runId !== RUN_ID) {
      return;
    }

    if (msg.type === 'set-paused') {
      paused = Boolean(msg.paused);
      dragState = null;
      resizeState = null;
      document.documentElement.removeAttribute('data-treks-visual-dragging');
      document.documentElement.removeAttribute('data-treks-visual-resizing');
      document.documentElement.removeAttribute('data-treks-resize-dir');
      dragCoordsTag.style.display = 'none';
      if (paused) {
        stopInlineEditing();
        document.documentElement.removeAttribute('data-treks-visual-active');
        markSelectedAttr(null);
        hoverBox.style.display = 'none';
        hoverTag.style.display = 'none';
        selectBox.style.display = 'none';
        dragHandle.style.display = 'none';
        hideResizeHandles();
      } else {
        document.documentElement.setAttribute('data-treks-visual-active', 'true');
        document.documentElement.setAttribute('data-treks-tool-mode', toolMode);
        refreshBoxes();
      }
      return;
    }

    if (msg.type === 'set-tool-mode') {
      var nextMode = msg.mode === 'text' || msg.mode === 'resize' ? msg.mode : 'move';
      toolMode = nextMode;
      dragState = null;
      resizeState = null;
      document.documentElement.removeAttribute('data-treks-visual-dragging');
      document.documentElement.removeAttribute('data-treks-visual-resizing');
      document.documentElement.removeAttribute('data-treks-resize-dir');
      document.documentElement.setAttribute('data-treks-tool-mode', toolMode);
      dragCoordsTag.style.display = 'none';
      if (toolMode !== 'text') stopInlineEditing();
      refreshBoxes();
      return;
    }

    if (msg.type === 'clear-selection') {
      stopInlineEditing();
      selectedPath = null;
      markSelectedAttr(null);
      selectBox.style.display = 'none';
      dragHandle.style.display = 'none';
      hideResizeHandles();
      return;
    }

    if (msg.type === 'select-path') {
      stopInlineEditing();
      var found = findElementByPath(msg.path);
      if (found) emitSelect(found);
      return;
    }

    if (msg.type === 'start-inline-edit') {
      var targetToEdit = findElementByPath(msg.path || selectedPath);
      if (targetToEdit) {
        emitSelect(targetToEdit);
        startInlineEditing(targetToEdit);
      }
      return;
    }

    if (msg.type === 'set-show-outlines') {
      if (msg.show) {
        document.documentElement.setAttribute('data-treks-show-outlines', 'true');
      } else {
        document.documentElement.removeAttribute('data-treks-show-outlines');
      }
      return;
    }

    if (msg.type === 'request-dom-tree') {
      emitDomTree();
      return;
    }

    if (msg.type === 'apply-patch') {
      var el = findElementByPath(msg.path);
      if (!el) return;
      var patch = msg.patch || {};

      if (typeof patch.text === 'string' && el !== document.body && !editingEl) {
        if (el.tagName === 'TEXTAREA') {
          el.value = patch.text;
        } else {
          el.textContent = patch.text;
        }
      }

      if (patch.attr && el !== document.body) {
        if (patch.attr.value === null) {
          el.removeAttribute(patch.attr.name);
        } else {
          el.setAttribute(patch.attr.name, patch.attr.value);
        }
      }

      if (patch.rawAttr && el !== document.body) {
        var rName = String(patch.rawAttr.name || '').trim();
        if (rName && !/^on/i.test(rName) && rName !== 'data-treks-path' && rName !== 'style') {
          if (patch.rawAttr.value === null) {
            el.removeAttribute(rName);
          } else {
            el.setAttribute(rName, patch.rawAttr.value);
          }
          emitDomTree();
        }
      }

      if (patch.styles && typeof patch.styles === 'object') {
        var keys = Object.keys(patch.styles);
        for (var i = 0; i < keys.length; i += 1) {
          var prop = keys[i];
          var val = patch.styles[prop];
          if (val === null || val === '') {
            el.style.removeProperty(prop);
          } else {
            el.style.setProperty(prop, val);
          }
        }
      }

      refreshBoxes();
      var updated = buildSnapshot(el);
      if (updated) {
        window.parent.postMessage({
          source: 'traco-visual',
          runId: RUN_ID,
          type: 'snapshot-updated',
          snapshot: updated
        }, '*');
      }
    }
  });

  window.setTimeout(function () {
    emitDomTree();
    if (INITIAL_PATH) {
      var initialEl = findElementByPath(INITIAL_PATH);
      if (initialEl) emitSelect(initialEl);
    }
  }, 40);
})();
`;
}
