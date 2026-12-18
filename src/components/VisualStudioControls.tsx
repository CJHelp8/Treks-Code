import React, {useEffect, useRef, useState} from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  Link2,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {RgbaColor, parseColorToken} from '../utils/colors';
import {VisualElementSnapshot, VisualStylePatch} from '../utils/visualEdit';
import {
  CSS_ANIMATION_PRESETS,
  CSS_GRADIENT_PRESETS,
  CssVariableEntry,
  parseCssRootVariables,
  writeCssRootVariables,
} from '../utils/visualStudio';
import {ColorPalettePopover} from './ColorPalettePopover';
import {SlidingSegmented} from './SlidingSegmented';

/* -------------------------------------------------------------------------- */
/*  Shared Small Studio Primitives                                            */
/* -------------------------------------------------------------------------- */

export function StudioSection({
  title,
  defaultOpen = true,
  action,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-neutral-200/80 dark:border-neutral-800/80 last:border-b-0">
      <div className="flex items-center justify-between gap-2 py-2.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer group"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-neutral-200 transition-transform duration-150 shrink-0 ${
              open ? '' : '-rotate-90'
            }`}
            aria-hidden="true"
          />
          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            {title}
          </span>
        </button>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {open && <div className="pb-3.5 space-y-3">{children}</div>}
    </div>
  );
}

export function StudioField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
          {label}
        </span>
        {hint && (
          <span className="text-[10px] font-mono tabular-nums text-neutral-400 dark:text-neutral-500">
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export const STUDIO_INPUT_CLASS =
  'w-full h-8 px-2.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 disabled:opacity-50 transition-colors';

export const STUDIO_SELECT_CLASS =
  'w-full h-8 px-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 disabled:opacity-50 cursor-pointer transition-colors';

const SEMANTIC_TAGS = [
  'div',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'nav',
  'aside',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'span',
  'blockquote',
  'button',
  'a',
];

const FONT_OPTIONS = [
  {label: 'Padrão do sistema', value: ''},
  {label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', system-ui, sans-serif"},
  {label: 'DM Sans', value: "'DM Sans', system-ui, sans-serif"},
  {label: 'Georgia (Serif)', value: "Georgia, 'Times New Roman', serif"},
  {label: 'JetBrains Mono', value: "'JetBrains Mono', ui-monospace, monospace"},
  {label: 'Monospace', value: 'ui-monospace, SFMono-Regular, monospace'},
];

function matchesSearch(query: string, ...terms: string[]): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return terms.some((t) => t.toLowerCase().includes(q));
}

function resolveColorObj(val: string, fallback = '#2563eb'): RgbaColor {
  return parseColorToken(val) ?? parseColorToken(fallback) ?? {r: 37, g: 99, b: 235, a: 1};
}

/* -------------------------------------------------------------------------- */
/*  HTML Inspector Tab                                                        */
/* -------------------------------------------------------------------------- */

interface HtmlInspectorTabProps {
  element: VisualElementSnapshot;
  isCodeLocked: boolean;
  searchQuery: string;
  onApplyPatch: (path: string, patch: VisualStylePatch, coalesceKey?: string) => void;
  onChangeTag: (path: string, nextTag: string) => void;
  onStartInlineEdit: (path: string) => void;
  onDuplicate: (path: string) => void;
  onMoveOrder: (path: string, dir: 'up' | 'down') => void;
  onDelete: (path: string) => void;
  onOpenAdd: (mode: 'inside' | 'after') => void;
  onConvertLinkType: (path: string, toTag: 'a' | 'button') => void;
}

export function HtmlInspectorTab({
  element,
  isCodeLocked,
  searchQuery,
  onApplyPatch,
  onChangeTag,
  onStartInlineEdit,
  onDuplicate,
  onMoveOrder,
  onDelete,
  onOpenAdd,
  onConvertLinkType,
}: HtmlInspectorTabProps) {
  const canEditText = !element.isBody && !element.isVoid && !element.hasChildElements;
  const [newClass, setNewClass] = useState('');
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrValue, setNewAttrValue] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const classes = (element.className || '')
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const rawAttrs = element.rawAttrs ?? {};
  const customDataEntries = Object.entries(rawAttrs).filter(([k]) =>
    k.startsWith('data-')
  );

  const emitRawAttr = (name: string, value: string | null, coalesceKey?: string) => {
    if (isCodeLocked) return;
    onApplyPatch(element.path, {rawAttr: {name, value}}, coalesceKey);
  };

  const handleAddClass = () => {
    const clean = newClass.trim().replace(/\s+/g, '-');
    if (!clean || classes.includes(clean)) return;
    emitRawAttr('class', [...classes, clean].join(' '));
    setNewClass('');
  };

  const handleRemoveClass = (cls: string) => {
    const next = classes.filter((c) => c !== cls);
    emitRawAttr('class', next.length > 0 ? next.join(' ') : null);
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onApplyPatch(element.path, {attr: {name: 'src', value: reader.result}});
      }
    };
    reader.readAsDataURL(file);
  };

  if (element.isBody) {
    return (
      <div className="space-y-3 py-2">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-3.5 space-y-2">
          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Página inteira (body)
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Clique em qualquer item na visualização ou na aba Camadas à esquerda para editar tag, texto, classes, links, imagens e atributos.
          </p>
          <button
            type="button"
            disabled={isCodeLocked}
            onClick={() => onOpenAdd('inside')}
            className="w-full h-9 rounded-lg bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-blue-700 dark:hover:bg-sky-400 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Adicionar elemento na página</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="divide-y divide-neutral-200/80 dark:divide-neutral-800/80">
      {matchesSearch(searchQuery, 'conteudo', 'texto', 'tag', 'estrutura') && (
        <StudioSection title="Elemento e conteúdo">
          {!element.isVoid && (
            <StudioField label="Tag semântica">
              <select
                disabled={isCodeLocked}
                value={element.canonicalTag}
                onChange={(e) => onChangeTag(element.path, e.target.value)}
                className={STUDIO_SELECT_CLASS}
              >
                {!SEMANTIC_TAGS.includes(element.canonicalTag) && (
                  <option value={element.canonicalTag}>&lt;{element.canonicalTag}&gt;</option>
                )}
                {SEMANTIC_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    &lt;{tag}&gt;
                  </option>
                ))}
              </select>
            </StudioField>
          )}

          {canEditText && (
            <StudioField label="Texto exibido">
              <textarea
                rows={3}
                disabled={isCodeLocked}
                value={element.text}
                onChange={(e) =>
                  onApplyPatch(element.path, {text: e.target.value}, `text:${element.path}`)
                }
                placeholder="Digite o conteúdo..."
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 resize-y disabled:opacity-50"
              />
              {!isCodeLocked && (
                <button
                  type="button"
                  onClick={() => onStartInlineEdit(element.path)}
                  className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <span>Editar texto direto na tela (duplo clique)</span>
                </button>
              )}
            </StudioField>
          )}

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {element.isContainer && (
              <button
                type="button"
                disabled={isCodeLocked}
                onClick={() => onOpenAdd('inside')}
                className="h-8 px-2 rounded-lg bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 text-[11px] font-semibold flex items-center justify-center gap-1 hover:bg-blue-700 dark:hover:bg-sky-400 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                <span>Inserir dentro</span>
              </button>
            )}
            <button
              type="button"
              disabled={isCodeLocked}
              onClick={() => onOpenAdd('after')}
              className={`h-8 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 ${
                element.isContainer
                  ? 'border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900'
                  : 'col-span-2 bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 hover:bg-blue-700 dark:hover:bg-sky-400'
              }`}
            >
              <Plus className="w-3 h-3" aria-hidden="true" />
              <span>Inserir abaixo</span>
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              disabled={isCodeLocked}
              onClick={() => onDuplicate(element.path)}
              data-tooltip="Duplicar (Ctrl+D)"
              aria-label="Duplicar elemento"
              className="h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isCodeLocked || !element.canMoveUp}
              onClick={() => onMoveOrder(element.path, 'up')}
              data-tooltip="Subir ordem (Alt+↑)"
              aria-label="Subir ordem"
              className="h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isCodeLocked || !element.canMoveDown}
              onClick={() => onMoveOrder(element.path, 'down')}
              data-tooltip="Descer ordem (Alt+↓)"
              aria-label="Descer ordem"
              className="h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isCodeLocked}
              onClick={() => onDelete(element.path)}
              data-tooltip="Excluir (Del)"
              aria-label="Excluir elemento"
              className="h-8 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </StudioSection>
      )}

      {matchesSearch(searchQuery, 'id', 'class', 'classes', 'identificacao') && (
        <StudioSection title="Identificação (ID e Classes)">
          <StudioField label="ID único" hint="#id">
            <input
              type="text"
              disabled={isCodeLocked}
              value={element.id ?? ''}
              onChange={(e) =>
                emitRawAttr('id', e.target.value.trim() || null, `id:${element.path}`)
              }
              placeholder="ex: hero-principal"
              className={`${STUDIO_INPUT_CLASS} font-mono`}
            />
          </StudioField>

          <StudioField label="Classes CSS">
            <div className="flex gap-1.5">
              <input
                type="text"
                disabled={isCodeLocked}
                value={newClass}
                onChange={(e) => setNewClass(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddClass();
                  }
                }}
                placeholder="ex: destaque"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
              <button
                type="button"
                disabled={isCodeLocked || !newClass.trim()}
                onClick={handleAddClass}
                className="h-8 px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer disabled:opacity-40 shrink-0"
              >
                Adicionar
              </button>
            </div>
            {classes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {classes.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    disabled={isCodeLocked}
                    onClick={() => handleRemoveClass(cls)}
                    data-tooltip="Remover classe"
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-300 transition-colors cursor-pointer"
                  >
                    <span>.{cls}</span>
                    <X className="w-2.5 h-2.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </StudioField>
        </StudioSection>
      )}

      {/* Context-specific attributes */}
      {element.canonicalTag === 'a' && (
        <StudioSection title="Link">
          <StudioField label="Endereço (href)">
            <input
              type="text"
              disabled={isCodeLocked}
              value={element.attrs.href ?? ''}
              onChange={(e) =>
                onApplyPatch(element.path, {attr: {name: 'href', value: e.target.value}}, `href:${element.path}`)
              }
              placeholder="https://site.com ou #secao"
              className={STUDIO_INPUT_CLASS}
            />
          </StudioField>
          <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              disabled={isCodeLocked}
              checked={element.attrs.target === '_blank' || element.attrs.target === '_nova-aba'}
              onChange={(e) =>
                onApplyPatch(element.path, {
                  attr: {name: 'target', value: e.target.checked ? '_blank' : null},
                })
              }
              className="accent-blue-600 dark:accent-sky-400"
            />
            <span>Abrir em nova aba</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              disabled={isCodeLocked}
              checked={'download' in rawAttrs}
              onChange={(e) => emitRawAttr('download', e.target.checked ? '' : null)}
              className="accent-blue-600 dark:accent-sky-400"
            />
            <span>Forçar download do arquivo</span>
          </label>
          <button
            type="button"
            disabled={isCodeLocked}
            onClick={() => onConvertLinkType(element.path, 'button')}
            className="w-full h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Converter para botão simples</span>
          </button>
        </StudioSection>
      )}

      {element.canonicalTag === 'button' && (
        <StudioSection title="Botão">
          <StudioField label="Tipo (type)">
            <select
              disabled={isCodeLocked}
              value={rawAttrs.type || 'button'}
              onChange={(e) => emitRawAttr('type', e.target.value)}
              className={STUDIO_SELECT_CLASS}
            >
              <option value="button">Botão comum (button)</option>
              <option value="submit">Enviar formulário (submit)</option>
              <option value="reset">Limpar formulário (reset)</option>
            </select>
          </StudioField>
          <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              disabled={isCodeLocked}
              checked={'disabled' in rawAttrs}
              onChange={(e) => emitRawAttr('disabled', e.target.checked ? '' : null)}
              className="accent-blue-600 dark:accent-sky-400"
            />
            <span>Desabilitado</span>
          </label>
          <button
            type="button"
            disabled={isCodeLocked}
            onClick={() => onConvertLinkType(element.path, 'a')}
            className="w-full h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Transformar em botão com link</span>
          </button>
        </StudioSection>
      )}

      {element.canonicalTag === 'img' && (
        <StudioSection title="Imagem">
          <StudioField label="URL da imagem (src)">
            <input
              type="text"
              disabled={isCodeLocked}
              value={element.attrs.src ?? ''}
              onChange={(e) =>
                onApplyPatch(element.path, {attr: {name: 'src', value: e.target.value}}, `src:${element.path}`)
              }
              placeholder="https://..."
              className={STUDIO_INPUT_CLASS}
            />
          </StudioField>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={isCodeLocked}
            onClick={() => fileRef.current?.click()}
            className="w-full h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Enviar imagem do dispositivo</span>
          </button>
          <StudioField label="Texto alternativo (alt)">
            <input
              type="text"
              disabled={isCodeLocked}
              value={element.attrs.alt ?? ''}
              onChange={(e) =>
                onApplyPatch(element.path, {attr: {name: 'alt', value: e.target.value}}, `alt:${element.path}`)
              }
              placeholder="Descrição da foto"
              className={STUDIO_INPUT_CLASS}
            />
          </StudioField>
          <StudioField label="Ajuste (object-fit)">
            <select
              disabled={isCodeLocked}
              value={element.computed.objectFit || 'cover'}
              onChange={(e) =>
                onApplyPatch(element.path, {styles: {'object-fit': e.target.value}})
              }
              className={STUDIO_SELECT_CLASS}
            >
              <option value="fill">Esticar (fill)</option>
              <option value="cover">Cobrir área (cover)</option>
              <option value="contain">Conter inteira (contain)</option>
            </select>
          </StudioField>
        </StudioSection>
      )}

      {(element.canonicalTag === 'input' || element.canonicalTag === 'textarea') && (
        <StudioSection title="Campo de formulário">
          {element.canonicalTag === 'input' && (
            <StudioField label="Tipo de campo">
              <select
                disabled={isCodeLocked}
                value={rawAttrs.type || 'text'}
                onChange={(e) => emitRawAttr('type', e.target.value)}
                className={STUDIO_SELECT_CLASS}
              >
                {['text', 'email', 'password', 'number', 'tel', 'url', 'search', 'date', 'time', 'color', 'range', 'checkbox', 'radio', 'file'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </StudioField>
          )}
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Nome (name)">
              <input
                type="text"
                disabled={isCodeLocked}
                value={rawAttrs.name ?? ''}
                onChange={(e) => emitRawAttr('name', e.target.value || null, `name:${element.path}`)}
                className={STUDIO_INPUT_CLASS}
              />
            </StudioField>
            <StudioField label="Valor padrão">
              <input
                type="text"
                disabled={isCodeLocked}
                value={rawAttrs.value ?? ''}
                onChange={(e) => emitRawAttr('value', e.target.value || null, `val:${element.path}`)}
                className={STUDIO_INPUT_CLASS}
              />
            </StudioField>
          </div>
          <StudioField label="Placeholder">
            <input
              type="text"
              disabled={isCodeLocked}
              value={element.attrs.placeholder ?? ''}
              onChange={(e) =>
                onApplyPatch(element.path, {attr: {name: 'placeholder', value: e.target.value}}, `ph:${element.path}`)
              }
              className={STUDIO_INPUT_CLASS}
            />
          </StudioField>
          <div className="flex flex-wrap gap-3 pt-1">
            {(['required', 'disabled', 'readonly'] as const).map((flag) => (
              <label key={flag} className="flex items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isCodeLocked}
                  checked={flag in rawAttrs}
                  onChange={(e) => emitRawAttr(flag, e.target.checked ? '' : null)}
                  className="accent-blue-600 dark:accent-sky-400"
                />
                <span>{flag === 'required' ? 'Obrigatório' : flag === 'disabled' ? 'Desabilitado' : 'Só leitura'}</span>
              </label>
            ))}
          </div>
        </StudioSection>
      )}

      {(element.canonicalTag === 'video' || element.canonicalTag === 'audio') && (
        <StudioSection title={element.canonicalTag === 'video' ? 'Vídeo' : 'Áudio'}>
          <StudioField label="URL do arquivo (src)">
            <input
              type="url"
              disabled={isCodeLocked}
              value={rawAttrs.src ?? ''}
              onChange={(e) => emitRawAttr('src', e.target.value || null, `media-src:${element.path}`)}
              placeholder="https://.../arquivo.mp4"
              className={STUDIO_INPUT_CLASS}
            />
          </StudioField>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {(['controls', 'autoplay', 'loop', 'muted'] as const).map((flag) => (
              <label key={flag} className="flex items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isCodeLocked}
                  checked={flag in rawAttrs}
                  onChange={(e) => emitRawAttr(flag, e.target.checked ? '' : null)}
                  className="accent-blue-600 dark:accent-sky-400"
                />
                <span className="capitalize">{flag}</span>
              </label>
            ))}
          </div>
        </StudioSection>
      )}

      {matchesSearch(searchQuery, 'acessibilidade', 'aria', 'title', 'role', 'data', 'atributos') && (
        <StudioSection title="Acessibilidade e atributos data-*" defaultOpen={false}>
          <StudioField label="Dica ao passar o mouse (title)">
            <input
              type="text"
              disabled={isCodeLocked}
              value={rawAttrs.title ?? ''}
              onChange={(e) => emitRawAttr('title', e.target.value || null, `title:${element.path}`)}
              className={STUDIO_INPUT_CLASS}
            />
          </StudioField>
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="ARIA label">
              <input
                type="text"
                disabled={isCodeLocked}
                value={rawAttrs['aria-label'] ?? ''}
                onChange={(e) => emitRawAttr('aria-label', e.target.value || null, `aria:${element.path}`)}
                className={STUDIO_INPUT_CLASS}
              />
            </StudioField>
            <StudioField label="Role">
              <input
                type="text"
                disabled={isCodeLocked}
                value={rawAttrs.role ?? ''}
                onChange={(e) => emitRawAttr('role', e.target.value || null, `role:${element.path}`)}
                placeholder="ex: banner"
                className={STUDIO_INPUT_CLASS}
              />
            </StudioField>
          </div>
          <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              disabled={isCodeLocked}
              checked={'hidden' in rawAttrs}
              onChange={(e) => emitRawAttr('hidden', e.target.checked ? '' : null)}
              className="accent-blue-600 dark:accent-sky-400"
            />
            <span>Oculto (hidden)</span>
          </label>

          <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-900">
            <span className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              Atributos personalizados (data-*)
            </span>
            {customDataEntries.map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] text-neutral-600 dark:text-neutral-400 truncate max-w-[110px]">
                  {k}
                </span>
                <input
                  type="text"
                  disabled={isCodeLocked}
                  value={v}
                  onChange={(e) => emitRawAttr(k, e.target.value, `data:${k}`)}
                  className={`${STUDIO_INPUT_CLASS} flex-1 min-w-0`}
                />
                <button
                  type="button"
                  disabled={isCodeLocked}
                  onClick={() => emitRawAttr(k, null)}
                  className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            ))}
            <div className="flex gap-1.5">
              <input
                type="text"
                disabled={isCodeLocked}
                value={newAttrName}
                onChange={(e) => setNewAttrName(e.target.value)}
                placeholder="ex: data-copiar"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
              <input
                type="text"
                disabled={isCodeLocked}
                value={newAttrValue}
                onChange={(e) => setNewAttrValue(e.target.value)}
                placeholder="valor"
                className={STUDIO_INPUT_CLASS}
              />
              <button
                type="button"
                disabled={isCodeLocked || !newAttrName.trim()}
                onClick={() => {
                  const rawName = newAttrName.trim().toLowerCase();
                  const finalName = rawName.startsWith('data-') ? rawName : `data-${rawName}`;
                  emitRawAttr(finalName, newAttrValue);
                  setNewAttrName('');
                  setNewAttrValue('');
                }}
                className="h-8 px-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </StudioSection>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  CSS Inspector Tab (All Major CSS3 Tools — Zero Code)                      */
/* -------------------------------------------------------------------------- */

interface CssInspectorTabProps {
  element: VisualElementSnapshot;
  cssCode: string;
  isCodeLocked: boolean;
  searchQuery: string;
  onApplyPatch: (path: string, patch: VisualStylePatch, coalesceKey?: string) => void;
  onUpdateCssCode: (nextCss: string, toast?: string) => void;
  onApplyAnimationPreset: (path: string, presetId: string) => void;
  onAddResponsiveRule: (maxWidthPx: number) => void;
}

export function CssInspectorTab({
  element,
  cssCode,
  isCodeLocked,
  searchQuery,
  onApplyPatch,
  onUpdateCssCode,
  onApplyAnimationPreset,
  onAddResponsiveRule,
}: CssInspectorTabProps) {
  const [paletteTarget, setPaletteTarget] = useState<{
    prop: 'color' | 'background-color' | 'border-color' | 'grad-from' | 'grad-to';
    anchorRect: {top: number; left: number; bottom: number; right: number};
  } | null>(null);
  const [gradAngle, setGradAngle] = useState(135);
  const [gradFrom, setGradFrom] = useState('#0ea5e9');
  const [gradTo, setGradTo] = useState('#2563eb');
  const [filterBlur, setFilterBlur] = useState(0);
  const [filterBrightness, setFilterBrightness] = useState(100);
  const [filterContrast, setFilterContrast] = useState(100);
  const [filterGrayscale, setFilterGrayscale] = useState(0);
  const [backdropBlur, setBackdropBlur] = useState(0);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [scale, setScale] = useState(100);
  const [rotate, setRotate] = useState(0);
  const [newVarName, setNewVarName] = useState('');
  const [newVarValue, setNewVarValue] = useState('#2563eb');

  // Re-sync local slider states when selecting a different element or its inline CSS changes
  useEffect(() => {
    const f = element.computed.filter || '';
    const blurM = f.match(/blur\(\s*([\d.]+)px\s*\)/i);
    const brightM = f.match(/brightness\(\s*([\d.]+)%\s*\)/i);
    const contrastM = f.match(/contrast\(\s*([\d.]+)%\s*\)/i);
    const grayM = f.match(/grayscale\(\s*([\d.]+)%\s*\)/i);
    setFilterBlur(blurM ? Number(blurM[1]) : 0);
    setFilterBrightness(brightM ? Number(brightM[1]) : 100);
    setFilterContrast(contrastM ? Number(contrastM[1]) : 100);
    setFilterGrayscale(grayM ? Number(grayM[1]) : 0);

    const bf = element.computed.backdropFilter || '';
    const bfM = bf.match(/blur\(\s*([\d.]+)px\s*\)/i);
    setBackdropBlur(bfM ? Number(bfM[1]) : 0);

    const tr = element.computed.transform || '';
    const trM = tr.match(/translate\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px\s*\)/i);
    const scM = tr.match(/scale\(\s*([\d.]+)\s*\)/i);
    const rotM = tr.match(/rotate\(\s*(-?[\d.]+)deg\s*\)/i);
    setTx(trM ? Number(trM[1]) : 0);
    setTy(trM ? Number(trM[2]) : 0);
    setScale(scM ? Math.round(Number(scM[1]) * 100) : 100);
    setRotate(rotM ? Number(rotM[1]) : 0);

    const bgImg = element.computed.backgroundImage || '';
    const gradM = bgImg.match(/linear-gradient\(\s*([\d.]+)deg\s*,\s*([^,]+)\s*,\s*([^)]+)\)/i);
    if (gradM) {
      setGradAngle(Number(gradM[1]) || 135);
      setGradFrom(gradM[2].trim());
      setGradTo(gradM[3].trim());
    }
  }, [element.path, element.computed.filter, element.computed.backdropFilter, element.computed.transform, element.computed.backgroundImage]);

  const emitStyle = (styles: Record<string, string | null>, coalesceKey?: string) => {
    if (isCodeLocked) return;
    onApplyPatch(element.path, {styles}, coalesceKey);
  };

  const c = element.computed;
  const rootVars: CssVariableEntry[] = parseCssRootVariables(cssCode);

  const openPalette = (
    prop: 'color' | 'background-color' | 'border-color' | 'grad-from' | 'grad-to',
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (isCodeLocked) return;
    const r = e.currentTarget.getBoundingClientRect();
    setPaletteTarget((prev) =>
      prev?.prop === prop
        ? null
        : {prop, anchorRect: {top: r.top, left: r.left, bottom: r.bottom, right: r.right}}
    );
  };

  const applyFilters = (b: number, br: number, co: number, gr: number) => {
    const parts: string[] = [];
    if (b > 0) parts.push(`blur(${b}px)`);
    if (br !== 100) parts.push(`brightness(${br}%)`);
    if (co !== 100) parts.push(`contrast(${co}%)`);
    if (gr > 0) parts.push(`grayscale(${gr}%)`);
    emitStyle({filter: parts.length ? parts.join(' ') : null}, `filter:${element.path}`);
  };

  const resetFilters = () => {
    setFilterBlur(0);
    setFilterBrightness(100);
    setFilterContrast(100);
    setFilterGrayscale(0);
    setBackdropBlur(0);
    emitStyle({filter: null, 'backdrop-filter': null});
  };

  const applyTransform = (x: number, y: number, s: number, rot: number) => {
    const parts: string[] = [];
    if (x !== 0 || y !== 0) parts.push(`translate(${x}px, ${y}px)`);
    if (s !== 100) parts.push(`scale(${(s / 100).toFixed(2)})`);
    if (rot !== 0) parts.push(`rotate(${rot}deg)`);
    emitStyle({transform: parts.length ? parts.join(' ') : null}, `transform:${element.path}`);
  };

  const resetTransform = () => {
    setTx(0);
    setTy(0);
    setScale(100);
    setRotate(0);
    emitStyle({transform: null});
  };

  const handleSaveRootVars = (nextVars: CssVariableEntry[]) => {
    onUpdateCssCode(writeCssRootVariables(cssCode, nextVars));
  };

  return (
    <div className="divide-y divide-neutral-200/80 dark:divide-neutral-800/80">
      {isCodeLocked && (
        <div className="mb-2 flex items-center gap-2 px-2.5 py-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-[11px] text-amber-800 dark:text-amber-200">
          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Projeto trancado. Desbloqueie para editar.</span>
        </div>
      )}

      {/* Layout & Display */}
      {matchesSearch(searchQuery, 'layout', 'display', 'flex', 'grid', 'alinhamento', 'gap') && (
        <StudioSection title="Layout (Display, Flex e Grid)">
          <StudioField label="Display">
            <div className="grid grid-cols-3 gap-1">
              {(['block', 'inline-block', 'flex', 'grid', 'inline-flex', 'none'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={isCodeLocked}
                  onClick={() => emitStyle({display: d})}
                  className={`h-7 px-1.5 text-[11px] font-mono rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
                    c.display === d
                      ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </StudioField>

          {(c.display === 'flex' || c.display === 'inline-flex') && (
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <StudioField label="Direção">
                  <select
                    disabled={isCodeLocked}
                    value={c.flexDirection || 'row'}
                    onChange={(e) => emitStyle({'flex-direction': e.target.value})}
                    className={STUDIO_SELECT_CLASS}
                  >
                    <option value="row">Linha (row)</option>
                    <option value="column">Coluna (column)</option>
                    <option value="row-reverse">Linha inv.</option>
                    <option value="column-reverse">Coluna inv.</option>
                  </select>
                </StudioField>
                <StudioField label="Quebra">
                  <select
                    disabled={isCodeLocked}
                    value={c.flexWrap || 'nowrap'}
                    onChange={(e) => emitStyle({'flex-wrap': e.target.value})}
                    className={STUDIO_SELECT_CLASS}
                  >
                    <option value="nowrap">Sem quebra</option>
                    <option value="wrap">Quebrar (wrap)</option>
                  </select>
                </StudioField>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <StudioField label="Justify">
                  <select
                    disabled={isCodeLocked}
                    value={c.justifyContent || 'flex-start'}
                    onChange={(e) => emitStyle({'justify-content': e.target.value})}
                    className={STUDIO_SELECT_CLASS}
                  >
                    <option value="flex-start">Início</option>
                    <option value="center">Centro</option>
                    <option value="flex-end">Fim</option>
                    <option value="space-between">Espaço entre</option>
                    <option value="space-around">Espaço ao redor</option>
                    <option value="space-evenly">Espaço igual</option>
                  </select>
                </StudioField>
                <StudioField label="Align items">
                  <select
                    disabled={isCodeLocked}
                    value={c.alignItems || 'stretch'}
                    onChange={(e) => emitStyle({'align-items': e.target.value})}
                    className={STUDIO_SELECT_CLASS}
                  >
                    <option value="stretch">Esticar</option>
                    <option value="flex-start">Topo</option>
                    <option value="center">Centro</option>
                    <option value="flex-end">Base</option>
                  </select>
                </StudioField>
              </div>
            </div>
          )}

          {c.display === 'grid' && (() => {
            const colsMatch = (c.gridTemplateColumns || '').match(/repeat\(\s*([1-4])\s*,/);
            const activeCols = colsMatch ? colsMatch[1] : '2';
            return (
              <StudioField label="Colunas da grade">
                <SlidingSegmented<string>
                  role="radiogroup"
                  ariaLabel="Colunas da grade"
                  layout="grid"
                  size="sm"
                  disabled={isCodeLocked}
                  value={activeCols}
                  onChange={(cols) => emitStyle({'grid-template-columns': `repeat(${cols}, 1fr)`})}
                  itemClassName="text-[11px]"
                  items={[
                    {id: '1', label: '1 col'},
                    {id: '2', label: '2 col'},
                    {id: '3', label: '3 col'},
                    {id: '4', label: '4 col'},
                  ]}
                />
              </StudioField>
            );
          })()}

          {(c.display === 'flex' || c.display === 'inline-flex' || c.display === 'grid') && (
            <StudioField label="Espaço entre itens (gap)" hint={c.gap || '0px'}>
              <input
                type="range"
                min={0}
                max={48}
                step={2}
                disabled={isCodeLocked}
                value={parseInt(c.gap || '0', 10) || 0}
                onChange={(e) => emitStyle({gap: `${e.target.value}px`}, `gap:${element.path}`)}
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer"
              />
            </StudioField>
          )}
        </StudioSection>
      )}

      {/* Dimensions */}
      {matchesSearch(searchQuery, 'dimensoes', 'largura', 'altura', 'width', 'height', 'overflow') && (
        <StudioSection title="Dimensões e transbordo" defaultOpen={false}>
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Largura (width)">
              <input
                type="text"
                disabled={isCodeLocked}
                value={c.width ?? ''}
                onChange={(e) => emitStyle({width: e.target.value || null}, `w:${element.path}`)}
                placeholder="auto / 100% / 300px"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
            </StudioField>
            <StudioField label="Altura (height)">
              <input
                type="text"
                disabled={isCodeLocked}
                value={c.height ?? ''}
                onChange={(e) => emitStyle({height: e.target.value || null}, `h:${element.path}`)}
                placeholder="auto / 200px"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
            </StudioField>
            <StudioField label="Largura máx.">
              <input
                type="text"
                disabled={isCodeLocked}
                value={c.maxWidth ?? ''}
                onChange={(e) => emitStyle({'max-width': e.target.value || null}, `maxw:${element.path}`)}
                placeholder="ex: 1200px"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
            </StudioField>
            <StudioField label="Altura mín.">
              <input
                type="text"
                disabled={isCodeLocked}
                value={c.minHeight ?? ''}
                onChange={(e) => emitStyle({'min-height': e.target.value || null}, `minh:${element.path}`)}
                placeholder="ex: 120px"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
            </StudioField>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Overflow">
              <select
                disabled={isCodeLocked}
                value={c.overflow || 'visible'}
                onChange={(e) => emitStyle({overflow: e.target.value})}
                className={STUDIO_SELECT_CLASS}
              >
                <option value="visible">visible</option>
                <option value="hidden">hidden</option>
                <option value="auto">auto</option>
                <option value="scroll">scroll</option>
              </select>
            </StudioField>
            <StudioField label="Proporção">
              <select
                disabled={isCodeLocked}
                value={c.aspectRatio || ''}
                onChange={(e) => emitStyle({'aspect-ratio': e.target.value || null})}
                className={STUDIO_SELECT_CLASS}
              >
                <option value="">Livre</option>
                <option value="1 / 1">1:1 (quadrado)</option>
                <option value="16 / 9">16:9 (vídeo)</option>
                <option value="4 / 3">4:3 (clássico)</option>
              </select>
            </StudioField>
          </div>
        </StudioSection>
      )}

      {/* Spacing Box Model */}
      {matchesSearch(searchQuery, 'espacamento', 'margin', 'padding', 'margem', 'interno') && (
        <StudioSection title="Espaçamento (Margin e Padding)">
          <StudioField label="Margem externa (margin px)">
            <div className="grid grid-cols-4 gap-1.5">
              {[
                {label: 'Topo', prop: 'margin-top', val: c.marginTop ?? 0},
                {label: 'Dir', prop: 'margin-right', val: c.marginRight ?? 0},
                {label: 'Base', prop: 'margin-bottom', val: c.marginBottom ?? 0},
                {label: 'Esq', prop: 'margin-left', val: c.marginLeft ?? 0},
              ].map((s) => (
                <label key={s.prop} className="space-y-0.5 text-center">
                  <span className="block text-[10px] text-neutral-400">{s.label}</span>
                  <input
                    type="number"
                    disabled={isCodeLocked}
                    value={s.val}
                    onChange={(e) => emitStyle({[s.prop]: `${e.target.value}px`}, `${s.prop}:${element.path}`)}
                    className="w-full h-7 px-1 text-center font-mono text-[11px] tabular-nums rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900"
                  />
                </label>
              ))}
            </div>
          </StudioField>
          <StudioField label="Espaço interno (padding px)">
            <div className="grid grid-cols-4 gap-1.5">
              {[
                {label: 'Topo', prop: 'padding-top', val: c.paddingTop ?? 0},
                {label: 'Dir', prop: 'padding-right', val: c.paddingRight ?? 0},
                {label: 'Base', prop: 'padding-bottom', val: c.paddingBottom ?? 0},
                {label: 'Esq', prop: 'padding-left', val: c.paddingLeft ?? 0},
              ].map((s) => (
                <label key={s.prop} className="space-y-0.5 text-center">
                  <span className="block text-[10px] text-neutral-400">{s.label}</span>
                  <input
                    type="number"
                    disabled={isCodeLocked}
                    value={s.val}
                    onChange={(e) => emitStyle({[s.prop]: `${e.target.value}px`}, `${s.prop}:${element.path}`)}
                    className="w-full h-7 px-1 text-center font-mono text-[11px] tabular-nums rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900"
                  />
                </label>
              ))}
            </div>
          </StudioField>
        </StudioSection>
      )}

      {/* Typography */}
      {matchesSearch(searchQuery, 'tipografia', 'fonte', 'texto', 'letra', 'alinhar', 'font') && (
        <StudioSection title="Tipografia">
          <StudioField label="Família da fonte">
            <select
              disabled={isCodeLocked}
              value={c.fontFamily && FONT_OPTIONS.some((o) => o.value === c.fontFamily) ? c.fontFamily : ''}
              onChange={(e) => emitStyle({'font-family': e.target.value || null})}
              className={STUDIO_SELECT_CLASS}
            >
              {FONT_OPTIONS.map((o) => (
                <option key={o.label} value={o.value}>{o.label}</option>
              ))}
            </select>
          </StudioField>
          <StudioField label="Tamanho" hint={`${c.fontSize}px`}>
            <input
              type="range"
              min={10}
              max={96}
              disabled={isCodeLocked}
              value={Math.min(96, Math.max(10, c.fontSize))}
              onChange={(e) => emitStyle({'font-size': `${e.target.value}px`}, `fs:${element.path}`)}
              className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer"
            />
          </StudioField>
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Peso">
              <select
                disabled={isCodeLocked}
                value={String(c.fontWeight || '400')}
                onChange={(e) => emitStyle({'font-weight': e.target.value})}
                className={STUDIO_SELECT_CLASS}
              >
                <option value="300">Leve (300)</option>
                <option value="400">Normal (400)</option>
                <option value="500">Médio (500)</option>
                <option value="600">Semi-negrito (600)</option>
                <option value="700">Negrito (700)</option>
                <option value="800">Extra (800)</option>
              </select>
            </StudioField>
            <StudioField label="Transformação">
              <select
                disabled={isCodeLocked}
                value={c.textTransform || 'none'}
                onChange={(e) => emitStyle({'text-transform': e.target.value})}
                className={STUDIO_SELECT_CLASS}
              >
                <option value="none">Normal</option>
                <option value="uppercase">MAIÚSCULAS</option>
                <option value="lowercase">minúsculas</option>
                <option value="capitalize">Capitalizado</option>
              </select>
            </StudioField>
          </div>
          <div className="flex items-center justify-between gap-2">
            <SlidingSegmented<string>
              role="radiogroup"
              ariaLabel="Alinhamento do texto"
              size="sm"
              disabled={isCodeLocked}
              value={c.textAlign}
              onChange={(val) => emitStyle({'text-align': val})}
              items={[
                {id: 'left', label: <AlignLeft className="w-3.5 h-3.5" aria-hidden="true" />, ariaLabel: 'Alinhar esquerda'},
                {id: 'center', label: <AlignCenter className="w-3.5 h-3.5" aria-hidden="true" />, ariaLabel: 'Alinhar centro'},
                {id: 'right', label: <AlignRight className="w-3.5 h-3.5" aria-hidden="true" />, ariaLabel: 'Alinhar direita'},
                {id: 'justify', label: <AlignJustify className="w-3.5 h-3.5" aria-hidden="true" />, ariaLabel: 'Justificar'},
              ]}
            />
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isCodeLocked}
                onClick={() => emitStyle({'font-style': c.fontStyle === 'italic' ? 'normal' : 'italic'})}
                className={`h-7 px-2 text-xs italic rounded-md border cursor-pointer ${
                  c.fontStyle === 'italic'
                    ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950'
                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
                }`}
              >
                I
              </button>
              <button
                type="button"
                disabled={isCodeLocked}
                onClick={() =>
                  emitStyle({
                    'text-decoration': c.textDecoration?.includes('underline') ? 'none' : 'underline',
                  })
                }
                className={`h-7 px-2 text-xs underline rounded-md border cursor-pointer ${
                  c.textDecoration?.includes('underline')
                    ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950'
                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
                }`}
              >
                U
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Altura linha">
              <input
                type="text"
                disabled={isCodeLocked}
                value={c.lineHeight ?? ''}
                onChange={(e) => emitStyle({'line-height': e.target.value || null}, `lh:${element.path}`)}
                placeholder="1.5"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
            </StudioField>
            <StudioField label="Espaço letras">
              <input
                type="text"
                disabled={isCodeLocked}
                value={c.letterSpacing ?? ''}
                onChange={(e) => emitStyle({'letter-spacing': e.target.value || null}, `ls:${element.path}`)}
                placeholder="0px"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
            </StudioField>
          </div>
        </StudioSection>
      )}

      {/* Colors & Gradients */}
      {matchesSearch(searchQuery, 'cor', 'cores', 'fundo', 'gradiente', 'borda', 'background') && (
        <StudioSection title="Cores e gradientes">
          {[
            {label: 'Cor do texto', prop: 'color' as const, swatch: c.colorDisplay ?? c.color, transparent: false},
            {label: 'Cor de fundo', prop: 'background-color' as const, swatch: c.backgroundColorDisplay ?? c.backgroundColor, transparent: c.backgroundTransparent},
            {label: 'Cor da borda', prop: 'border-color' as const, swatch: c.borderColorDisplay ?? c.borderColor, transparent: Boolean(c.borderTransparent)},
          ].map((row) => (
            <div key={row.prop} className="flex items-center justify-between gap-2">
              <span className="text-xs text-neutral-700 dark:text-neutral-300">{row.label}</span>
              <div className="flex items-center gap-1.5">
                {row.prop !== 'color' && (
                  <button
                    type="button"
                    disabled={isCodeLocked}
                    onClick={() => emitStyle({[row.prop]: 'transparent', ...(row.prop === 'background-color' ? {'background-image': null} : {})})}
                    className="px-2 py-0.5 text-[10px] rounded border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    Limpar
                  </button>
                )}
                <button
                  type="button"
                  disabled={isCodeLocked}
                  onClick={(e) => openPalette(row.prop, e)}
                  style={row.transparent ? {backgroundImage: 'linear-gradient(45deg,#d4d4d4 25%,transparent 25%),linear-gradient(-45deg,#d4d4d4 25%,transparent 25%)', backgroundSize: '8px 8px'} : {backgroundColor: row.swatch}}
                  className="w-7 h-7 rounded-md border border-black/20 dark:border-white/25 cursor-pointer"
                  aria-label={row.label}
                />
              </div>
            </div>
          ))}

          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-900 space-y-2">
            <span className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              Construtor de gradiente linear
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCodeLocked}
                onClick={(e) => openPalette('grad-from', e)}
                style={{backgroundColor: gradFrom}}
                className="w-7 h-7 rounded-md border border-black/20 cursor-pointer shrink-0 disabled:opacity-40"
                data-tooltip="Cor inicial"
              />
              <input
                type="range"
                min={0}
                max={360}
                disabled={isCodeLocked}
                value={gradAngle}
                onChange={(e) => {
                  const a = Number(e.target.value);
                  setGradAngle(a);
                  emitStyle({'background-image': `linear-gradient(${a}deg, ${gradFrom}, ${gradTo})`}, `grad:${element.path}`);
                }}
                className="flex-1 accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
              />
              <button
                type="button"
                disabled={isCodeLocked}
                onClick={(e) => openPalette('grad-to', e)}
                style={{backgroundColor: gradTo}}
                className="w-7 h-7 rounded-md border border-black/20 cursor-pointer shrink-0 disabled:opacity-40"
                data-tooltip="Cor final"
              />
            </div>
            <div className="grid grid-cols-3 gap-1">
              {CSS_GRADIENT_PRESETS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  disabled={isCodeLocked}
                  onClick={() => {
                    setGradAngle(g.angle);
                    setGradFrom(g.from);
                    setGradTo(g.to);
                    emitStyle({'background-image': `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`});
                  }}
                  className="h-6 rounded-md text-[10px] font-medium text-white cursor-pointer border border-black/10 truncate px-1"
                  style={{background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`}}
                >
                  <span className={g.id === 'silver' ? 'text-neutral-800' : 'text-white drop-shadow-xs'}>
                    {g.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </StudioSection>
      )}

      {/* Borders & Corners */}
      {matchesSearch(searchQuery, 'borda', 'canto', 'radius', 'border') && (
        <StudioSection title="Bordas e cantos" defaultOpen={false}>
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Espessura" hint={`${c.borderWidth}px`}>
              <input
                type="range"
                min={0}
                max={12}
                disabled={isCodeLocked}
                value={Math.min(12, Math.max(0, c.borderWidth))}
                onChange={(e) => {
                  const w = Number(e.target.value);
                  emitStyle(
                    w === 0
                      ? {'border-width': '0px', 'border-style': 'none'}
                      : {'border-width': `${w}px`, 'border-style': c.borderStyle === 'none' ? 'solid' : c.borderStyle || 'solid'},
                    `bw:${element.path}`
                  );
                }}
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer"
              />
            </StudioField>
            <StudioField label="Estilo">
              <select
                disabled={isCodeLocked}
                value={c.borderStyle || 'solid'}
                onChange={(e) => emitStyle({'border-style': e.target.value})}
                className={STUDIO_SELECT_CLASS}
              >
                <option value="none">Nenhuma</option>
                <option value="solid">Sólida</option>
                <option value="dashed">Tracejada</option>
                <option value="dotted">Pontilhada</option>
                <option value="double">Dupla</option>
              </select>
            </StudioField>
          </div>
          <StudioField label="Arredondamento (todos)" hint={`${c.borderRadius}px`}>
            <input
              type="range"
              min={0}
              max={64}
              disabled={isCodeLocked}
              value={Math.min(64, Math.max(0, c.borderRadius))}
              onChange={(e) => emitStyle({'border-radius': `${e.target.value}px`}, `br:${element.path}`)}
              className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer"
            />
          </StudioField>
        </StudioSection>
      )}

      {/* Effects, Shadows, Filters */}
      {matchesSearch(searchQuery, 'sombra', 'opacidade', 'filtro', 'blur', 'vidro', 'efeito') && (
        <StudioSection
          title="Sombras, opacidade e filtros"
          defaultOpen={false}
          action={
            <button
              type="button"
              disabled={isCodeLocked}
              onClick={resetFilters}
              data-tooltip="Zerar filtros"
              className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Zerar</span>
            </button>
          }
        >
          <StudioField label="Opacidade" hint={`${c.opacity}%`}>
            <input
              type="range"
              min={0}
              max={100}
              disabled={isCodeLocked}
              value={c.opacity}
              onChange={(e) => emitStyle({opacity: String(Number(e.target.value) / 100)}, `op:${element.path}`)}
              className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </StudioField>
          <SlidingSegmented<'none' | 'soft' | 'strong'>
            role="radiogroup"
            ariaLabel="Sombra"
            layout="grid"
            size="sm"
            disabled={isCodeLocked}
            value={c.shadowMode}
            onChange={(mode) =>
              emitStyle({
                'box-shadow':
                  mode === 'none'
                    ? null
                    : mode === 'soft'
                    ? '0 4px 12px rgba(15,23,42,0.12)'
                    : '0 14px 32px rgba(15,23,42,0.22)',
              })
            }
            itemClassName="text-[11px]"
            items={[
              {id: 'none', label: 'Sem sombra'},
              {id: 'soft', label: 'Suave'},
              {id: 'strong', label: 'Forte'},
            ]}
          />
          <StudioField label="Desfoque (blur)" hint={`${filterBlur}px`}>
            <input
              type="range"
              min={0}
              max={16}
              disabled={isCodeLocked}
              value={filterBlur}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFilterBlur(v);
                applyFilters(v, filterBrightness, filterContrast, filterGrayscale);
              }}
              className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </StudioField>
          <StudioField label="Brilho" hint={`${filterBrightness}%`}>
            <input
              type="range"
              min={40}
              max={160}
              disabled={isCodeLocked}
              value={filterBrightness}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFilterBrightness(v);
                applyFilters(filterBlur, v, filterContrast, filterGrayscale);
              }}
              className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </StudioField>
          <StudioField label="Contraste" hint={`${filterContrast}%`}>
            <input
              type="range"
              min={40}
              max={180}
              disabled={isCodeLocked}
              value={filterContrast}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFilterContrast(v);
                applyFilters(filterBlur, filterBrightness, v, filterGrayscale);
              }}
              className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </StudioField>
          <StudioField label="Escala de cinza" hint={`${filterGrayscale}%`}>
            <input
              type="range"
              min={0}
              max={100}
              disabled={isCodeLocked}
              value={filterGrayscale}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFilterGrayscale(v);
                applyFilters(filterBlur, filterBrightness, filterContrast, v);
              }}
              className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </StudioField>
          <StudioField label="Vidro fosco (backdrop blur)" hint={`${backdropBlur}px`}>
            <input
              type="range"
              min={0}
              max={24}
              disabled={isCodeLocked}
              value={backdropBlur}
              onChange={(e) => {
                const v = Number(e.target.value);
                setBackdropBlur(v);
                emitStyle({'backdrop-filter': v > 0 ? `blur(${v}px)` : null}, `bf:${element.path}`);
              }}
              className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </StudioField>
        </StudioSection>
      )}

      {/* Transform, Position & Animations */}
      {matchesSearch(searchQuery, 'transform', 'posicao', 'animacao', 'cursor', 'girar', 'escala', 'position') && (
        <StudioSection
          title="Posição, transformações e animação"
          defaultOpen={false}
          action={
            <button
              type="button"
              disabled={isCodeLocked}
              onClick={resetTransform}
              data-tooltip="Zerar transformações"
              className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Zerar</span>
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Posição">
              <select
                disabled={isCodeLocked}
                value={c.position || 'static'}
                onChange={(e) => emitStyle({position: e.target.value})}
                className={STUDIO_SELECT_CLASS}
              >
                {['static', 'relative', 'absolute', 'fixed', 'sticky'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </StudioField>
            <StudioField label="Z-Index">
              <input
                type="number"
                disabled={isCodeLocked}
                value={c.zIndex === 'auto' ? '' : c.zIndex ?? ''}
                onChange={(e) => emitStyle({'z-index': e.target.value || null}, `z:${element.path}`)}
                placeholder="auto"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
            </StudioField>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Escala" hint={`${scale}%`}>
              <input
                type="range"
                min={50}
                max={160}
                disabled={isCodeLocked}
                value={scale}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setScale(v);
                  applyTransform(tx, ty, v, rotate);
                }}
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
              />
            </StudioField>
            <StudioField label="Rotação" hint={`${rotate}°`}>
              <input
                type="range"
                min={-180}
                max={180}
                disabled={isCodeLocked}
                value={rotate}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setRotate(v);
                  applyTransform(tx, ty, scale, v);
                }}
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
              />
            </StudioField>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <StudioField label="Mover X" hint={`${tx}px`}>
              <input
                type="range"
                min={-120}
                max={120}
                disabled={isCodeLocked}
                value={tx}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTx(v);
                  applyTransform(v, ty, scale, rotate);
                }}
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
              />
            </StudioField>
            <StudioField label="Mover Y" hint={`${ty}px`}>
              <input
                type="range"
                min={-120}
                max={120}
                disabled={isCodeLocked}
                value={ty}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTy(v);
                  applyTransform(tx, v, scale, rotate);
                }}
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-40"
              />
            </StudioField>
          </div>
          <StudioField label="Animação @keyframes pronta">
            <div className="grid grid-cols-2 gap-1">
              {CSS_ANIMATION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isCodeLocked}
                  onClick={() => onApplyAnimationPreset(element.path, preset.id)}
                  className="h-7 px-2 text-[11px] rounded-md border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-700 dark:text-neutral-300 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </StudioField>
          <StudioField label="Cursor ao passar o mouse">
            <select
              disabled={isCodeLocked}
              value={c.cursor || 'auto'}
              onChange={(e) => emitStyle({cursor: e.target.value})}
              className={STUDIO_SELECT_CLASS}
            >
              {['auto', 'pointer', 'default', 'grab', 'text', 'move', 'crosshair', 'not-allowed'].map((cur) => (
                <option key={cur} value={cur}>{cur}</option>
              ))}
            </select>
          </StudioField>
        </StudioSection>
      )}

      {/* Responsive Media Queries & :root Variables */}
      {matchesSearch(searchQuery, 'variavel', 'variaveis', 'root', 'media', 'responsivo') && (
        <StudioSection title="Responsivo e variáveis CSS (:root)" defaultOpen={false}>
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              Criar regra @media automática
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={isCodeLocked}
                onClick={() => onAddResponsiveRule(768)}
                className="h-8 text-[11px] font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
              >
                Regra Tablet (≤768px)
              </button>
              <button
                type="button"
                disabled={isCodeLocked}
                onClick={() => onAddResponsiveRule(480)}
                className="h-8 text-[11px] font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
              >
                Regra Celular (≤480px)
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-900">
            <span className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              Variáveis globais (:root)
            </span>
            {rootVars.map((v, idx) => (
              <div key={`${v.name}-${idx}`} className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] text-neutral-600 dark:text-neutral-400 truncate max-w-[100px]">
                  {v.name}
                </span>
                <input
                  type="text"
                  disabled={isCodeLocked}
                  value={v.value}
                  onChange={(e) => {
                    const next = [...rootVars];
                    next[idx] = {...v, value: e.target.value};
                    handleSaveRootVars(next);
                  }}
                  className={`${STUDIO_INPUT_CLASS} flex-1 min-w-0 font-mono`}
                />
                <button
                  type="button"
                  disabled={isCodeLocked}
                  onClick={() => handleSaveRootVars(rootVars.filter((_, i) => i !== idx))}
                  className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            ))}
            <div className="flex gap-1.5">
              <input
                type="text"
                disabled={isCodeLocked}
                value={newVarName}
                onChange={(e) => setNewVarName(e.target.value)}
                placeholder="--cor-primaria"
                className={`${STUDIO_INPUT_CLASS} font-mono`}
              />
              <input
                type="text"
                disabled={isCodeLocked}
                value={newVarValue}
                onChange={(e) => setNewVarValue(e.target.value)}
                placeholder="#2563eb"
                className={`${STUDIO_INPUT_CLASS} w-24 shrink-0 font-mono`}
              />
              <button
                type="button"
                disabled={isCodeLocked || !newVarName.trim()}
                onClick={() => {
                  const name = newVarName.trim().startsWith('--')
                    ? newVarName.trim()
                    : `--${newVarName.trim()}`;
                  handleSaveRootVars([...rootVars, {name, value: newVarValue.trim() || '#2563eb'}]);
                  setNewVarName('');
                }}
                className="h-8 px-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </StudioSection>
      )}

      {paletteTarget && !isCodeLocked && (
        <ColorPalettePopover
          key={`${element.path}-${paletteTarget.prop}`}
          initialColor={resolveColorObj(
            paletteTarget.prop === 'color'
              ? c.colorDisplay ?? c.color
              : paletteTarget.prop === 'background-color'
              ? c.backgroundColorDisplay ?? c.backgroundColor
              : paletteTarget.prop === 'border-color'
              ? c.borderColorDisplay ?? c.borderColor
              : paletteTarget.prop === 'grad-from'
              ? gradFrom
              : gradTo
          )}
          anchorRect={paletteTarget.anchorRect}
          onChangeColor={(code) => {
            if (paletteTarget.prop === 'grad-from') {
              setGradFrom(code);
              emitStyle({'background-image': `linear-gradient(${gradAngle}deg, ${code}, ${gradTo})`}, `grad:${element.path}`);
            } else if (paletteTarget.prop === 'grad-to') {
              setGradTo(code);
              emitStyle({'background-image': `linear-gradient(${gradAngle}deg, ${gradFrom}, ${code})`}, `grad:${element.path}`);
            } else if (paletteTarget.prop === 'background-color') {
              emitStyle({'background-color': code, 'background-image': null}, `bg:${element.path}`);
            } else if (paletteTarget.prop === 'border-color') {
              emitStyle(
                {
                  'border-color': code,
                  ...(code !== 'transparent' && c.borderWidth === 0
                    ? {'border-width': '1px', 'border-style': 'solid'}
                    : {}),
                },
                `bc:${element.path}`
              );
            } else {
              emitStyle({color: code}, `c:${element.path}`);
            }
          }}
          onClose={() => setPaletteTarget(null)}
        />
      )}
    </div>
  );
}
