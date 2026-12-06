import {useEffect, useState} from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import {RgbaColor, parseColorToken} from '../utils/colors';
import {VisualElementSnapshot, VisualStylePatch} from '../utils/visualEdit';
import {ColorPalettePopover} from './ColorPalettePopover';

interface VisualInspectorPanelProps {
  element: VisualElementSnapshot;
  isCodeLocked: boolean;
  canUndo: boolean;
  sideLayout?: boolean;
  sideWidth?: number;
  onSelectPath: (path: string) => void;
  onStartInlineEdit: (path: string) => void;
  onApplyPatch: (path: string, patch: VisualStylePatch, coalesceKey?: string) => void;
  onUndo: () => void;
  onClose: () => void;
  onOpenCreate: (mode?: 'inside' | 'after') => void;
  onDuplicate: (path: string) => void;
  onMoveOrder: (path: string, direction: 'up' | 'down') => void;
  onDelete: (path: string) => void;
  onConvertLinkType: (path: string, toTag: 'a' | 'button') => void;
}

type InspectorTab = 'text' | 'colors' | 'style' | 'more';

type ColorPropId = 'color' | 'background-color' | 'border-color';

const SHADOW_PRESETS: Record<'none' | 'soft' | 'strong', string | null> = {
  none: null,
  soft: '0 4px 12px rgba(15, 23, 42, 0.12)',
  strong: '0 10px 24px rgba(15, 23, 42, 0.22)',
};

function resolvePaletteInitialColor(
  displayValue: string,
  pickerValue: string,
  isTransparent: boolean
): RgbaColor {
  if (!isTransparent) {
    const fromDisplay = parseColorToken(displayValue);
    if (fromDisplay) return fromDisplay;
    const fromPicker = parseColorToken(pickerValue);
    if (fromPicker) return fromPicker;
  }
  return {r: 255, g: 255, b: 255, a: 1};
}

interface ColorControlRowProps {
  label: string;
  swatchColor: string;
  isTransparent?: boolean;
  allowTransparent?: boolean;
  transparentLabel?: string;
  isCustomized: boolean;
  isPaletteOpen: boolean;
  disabled: boolean;
  onOpenPalette: (anchorRect: {
    top: number;
    left: number;
    bottom: number;
    right: number;
  }) => void;
  onSelectTransparent?: () => void;
  onReset?: () => void;
}

function ColorControlRow({
  label,
  swatchColor,
  isTransparent = false,
  allowTransparent = false,
  transparentLabel = 'Transparente',
  isCustomized,
  isPaletteOpen,
  disabled,
  onOpenPalette,
  onSelectTransparent,
  onReset,
}: ColorControlRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 py-2.5 border-b border-neutral-100 dark:border-neutral-900 last:border-b-0 last:pb-0">
      <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate">
        {label}
      </span>

      <div className="flex items-center gap-2 shrink-0">
        {allowTransparent && onSelectTransparent && (
          <button
            type="button"
            disabled={disabled}
            onClick={onSelectTransparent}
            className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap ${
              isTransparent
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            {transparentLabel}
          </button>
        )}

        {isCustomized && onReset && (
          <button
            type="button"
            disabled={disabled}
            onClick={onReset}
            data-tooltip={`Restaurar ${label.toLowerCase()}`}
            aria-label={`Restaurar ${label.toLowerCase()}`}
            className="inline-flex items-center justify-center w-8 h-8 sm:w-7 sm:h-7 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-3 sm:h-3" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            onOpenPalette({
              top: rect.top,
              left: rect.left,
              bottom: rect.bottom,
              right: rect.right,
            });
          }}
          data-tooltip={`Abrir paleta: ${label.toLowerCase()}`}
          aria-label={`Abrir paleta de cores para ${label.toLowerCase()}`}
          aria-expanded={isPaletteOpen}
          style={
            isTransparent
              ? {
                  backgroundImage:
                    'linear-gradient(45deg, #d4d4d4 25%, transparent 25%), linear-gradient(-45deg, #d4d4d4 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d4d4d4 75%), linear-gradient(-45deg, transparent 75%, #d4d4d4 75%)',
                  backgroundSize: '8px 8px',
                  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
                }
              : {backgroundColor: swatchColor}
          }
          className={`w-9 h-9 sm:w-8 sm:h-8 rounded-lg border border-black/20 dark:border-white/25 cursor-pointer shrink-0 transition-transform active:scale-95 hover:scale-105 disabled:opacity-50 ${
            isPaletteOpen
              ? 'ring-2 ring-blue-600 ring-offset-2 dark:ring-sky-400 dark:ring-offset-neutral-950'
              : ''
          }`}
        />
      </div>
    </div>
  );
}

export function VisualInspectorPanel({
  element,
  isCodeLocked,
  canUndo,
  sideLayout = false,
  sideWidth = 320,
  onSelectPath,
  onStartInlineEdit,
  onApplyPatch,
  onUndo,
  onClose,
  onOpenCreate,
  onDuplicate,
  onMoveOrder,
  onDelete,
  onConvertLinkType,
}: VisualInspectorPanelProps) {
  const canEditText = !element.isBody && !element.isVoid && !element.hasChildElements;
  const hasInlineProp = (prop: string) => element.inlineProps.includes(prop);

  const [activeTab, setActiveTab] = useState<InspectorTab>(() =>
    element.isBody ? 'colors' : 'text'
  );
  const [activePalette, setActivePalette] = useState<{
    prop: ColorPropId;
    anchorRect: {top: number; left: number; bottom: number; right: number};
  } | null>(null);

  useEffect(() => {
    if (element.isBody && activeTab === 'text') {
      setActiveTab('colors');
    }
  }, [element.path, element.isBody, activeTab]);

  useEffect(() => {
    setActivePalette(null);
  }, [element.path, activeTab, isCodeLocked]);

  const emitStyle = (styles: Record<string, string | null>, coalesceKey?: string) => {
    if (isCodeLocked) return;
    onApplyPatch(element.path, {styles}, coalesceKey);
  };

  const handleTogglePalette = (
    prop: ColorPropId,
    anchorRect: {top: number; left: number; bottom: number; right: number}
  ) => {
    setActivePalette((prev) =>
      prev && prev.prop === prop ? null : {prop, anchorRect}
    );
  };

  const weightCategory = (() => {
    const num = parseInt(element.computed.fontWeight, 10);
    if (element.computed.fontWeight === 'bold' || num >= 650) return '700';
    if (num >= 500) return '500';
    return '400';
  })();

  const opensNewTab =
    element.attrs.target === '_blank' || element.attrs.target === '_nova-aba';

  const tabs: Array<{id: InspectorTab; label: string; Icon: typeof Type}> = [
    {id: 'text', label: element.isBody ? 'Fonte' : 'Texto', Icon: Type},
    {id: 'colors', label: 'Cores', Icon: Palette},
    {id: 'style', label: 'Estilo', Icon: SlidersHorizontal},
    {id: 'more', label: 'Criar', Icon: Plus},
  ];

  const paletteInitialColor: RgbaColor | null = activePalette
    ? activePalette.prop === 'color'
      ? resolvePaletteInitialColor(
          element.computed.colorDisplay ?? element.computed.color,
          element.computed.color,
          false
        )
      : activePalette.prop === 'background-color'
      ? resolvePaletteInitialColor(
          element.computed.backgroundColorDisplay ?? element.computed.backgroundColor,
          element.computed.backgroundColor,
          element.computed.backgroundTransparent
        )
      : resolvePaletteInitialColor(
          element.computed.borderColorDisplay ?? element.computed.borderColor,
          element.computed.borderColor,
          element.computed.borderTransparent ?? false
        )
    : null;

  return (
    <div
      aria-label="Editor visual de propriedades"
      style={sideLayout ? {width: `${sideWidth}px`} : undefined}
      className={`anim-content-in shrink-0 border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col overflow-hidden ${
        sideLayout
          ? 'h-full border-l'
          : 'h-[46dvh] min-h-[265px] max-h-[340px] w-full border-t'
      }`}
    >
      <div className="@container flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Clean Inspector Header Bar */}
      <div className="h-11 sm:h-10 shrink-0 px-3 sm:px-3.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/60 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
          {element.friendlyLabel || 'Editar'}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={isCodeLocked}
            onClick={() => onOpenCreate(element.isContainer ? 'inside' : 'after')}
            data-tooltip="Adicionar caixa, botão ou texto"
            className="inline-flex items-center gap-1 h-8 sm:h-7 px-2 @[320px]:px-2.5 text-[11px] font-semibold rounded-md bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 hover:bg-blue-700 dark:hover:bg-sky-400 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3 h-3" aria-hidden="true" />
            <span>Criar</span>
          </button>

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || isCodeLocked}
            data-tooltip="Desfazer última alteração visual"
            aria-label="Desfazer última alteração visual"
            className="inline-flex items-center gap-1 h-8 sm:h-7 px-2 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" aria-hidden="true" />
            <span className="hidden @[340px]:inline">Desfazer</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de edição"
            data-tooltip="Fechar painel"
            className="h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Category Tab Switcher */}
      <div className="shrink-0 px-3 sm:px-3.5 py-2 border-b border-neutral-100 dark:border-neutral-900 bg-white dark:bg-neutral-950">
        <div
          role="tablist"
          aria-label="Categorias do editor visual"
          className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800"
        >
          {tabs.map(({id, label, Icon}) => {
            const isSelected = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center justify-center gap-1 @[320px]:gap-1.5 h-9 sm:h-7 px-1 text-[11px] @[320px]:text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-100 font-semibold shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 font-medium'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-3.5 py-3 space-y-3.5">
        {isCodeLocked && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Projeto trancado. Abra o cadeado para editar pela visualização.</span>
          </div>
        )}

        {activeTab === 'text' && (
          <div role="tabpanel" className="space-y-3.5">
            {canEditText && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="visual-edit-text"
                    className="text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                  >
                    Texto exibido
                  </label>
                  {!isCodeLocked && (
                    <button
                      type="button"
                      onClick={() => onStartInlineEdit(element.path)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 sm:py-0.5 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>Digitar na tela</span>
                    </button>
                  )}
                </div>
                <textarea
                  id="visual-edit-text"
                  rows={2}
                  disabled={isCodeLocked}
                  value={element.text}
                  onChange={(e) =>
                    onApplyPatch(
                      element.path,
                      {text: e.target.value},
                      `text:${element.path}`
                    )
                  }
                  placeholder="Digite o texto aqui..."
                  className="w-full px-3 py-2 text-[13px] sm:text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 resize-none disabled:opacity-50"
                />
              </div>
            )}

            {element.canonicalTag === 'a' && (
              <div className="space-y-2 p-2.5 rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="visual-edit-href"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                  >
                    <Link2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                    <span>Link para onde vai</span>
                  </label>

                  {element.computed.display === 'inline' && !isCodeLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        emitStyle({
                          display: 'inline-block',
                          padding: '10px 20px',
                          'background-color': '#2563eb',
                          color: '#ffffff',
                          'border-radius': '10px',
                          'text-decoration': 'none',
                          'font-weight': '600',
                        })
                      }
                      className="px-2 py-1 text-[11px] font-medium rounded-md border border-blue-200 dark:border-sky-800 bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 cursor-pointer"
                    >
                      Deixar com cara de botão
                    </button>
                  )}
                </div>

                <input
                  id="visual-edit-href"
                  type="url"
                  disabled={isCodeLocked}
                  value={element.attrs.href ?? ''}
                  onChange={(e) =>
                    onApplyPatch(
                      element.path,
                      {attr: {name: 'href', value: e.target.value}},
                      `href:${element.path}`
                    )
                  }
                  placeholder="https://site.com ou #secao"
                  className="w-full h-9 px-3 text-[13px] sm:text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 disabled:opacity-50"
                />

                <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    disabled={isCodeLocked}
                    checked={opensNewTab}
                    onChange={(e) =>
                      onApplyPatch(element.path, {
                        attr: {
                          name: 'target',
                          value: e.target.checked ? '_blank' : null,
                        },
                      })
                    }
                    className="w-4 h-4 rounded accent-blue-600 dark:accent-sky-400 cursor-pointer"
                  />
                  <span>Abrir link em uma nova aba</span>
                </label>
              </div>
            )}

            {element.canonicalTag === 'button' && !isCodeLocked && (
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                    Quer abrir um site ao clicar?
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Transforma este botão em um botão com link.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onConvertLinkType(element.path, 'a')}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 hover:bg-blue-700 dark:hover:bg-sky-400 shrink-0 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Por link</span>
                </button>
              </div>
            )}

            {element.hasChildElements && element.childrenSummary.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Itens dentro deste bloco
                  </p>
                  {element.isContainer && !isCodeLocked && (
                    <button
                      type="button"
                      onClick={() => onOpenCreate('inside')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-sky-950/50 rounded-md cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>Colocar aqui</span>
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {element.childrenSummary.map((child) => (
                    <button
                      key={child.path}
                      type="button"
                      onClick={() => onSelectPath(child.path)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                    >
                      {child.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {element.canonicalTag === 'img' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="visual-edit-src"
                    className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                  >
                    Link da imagem
                  </label>
                  <input
                    id="visual-edit-src"
                    type="text"
                    disabled={isCodeLocked}
                    value={element.attrs.src ?? ''}
                    onChange={(e) =>
                      onApplyPatch(
                        element.path,
                        {attr: {name: 'src', value: e.target.value}},
                        `src:${element.path}`
                      )
                    }
                    placeholder="https://..."
                    className="w-full h-9 px-3 text-[13px] sm:text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 disabled:opacity-50"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="visual-edit-alt"
                    className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                  >
                    Descrição da imagem
                  </label>
                  <input
                    id="visual-edit-alt"
                    type="text"
                    disabled={isCodeLocked}
                    value={element.attrs.alt ?? ''}
                    onChange={(e) =>
                      onApplyPatch(
                        element.path,
                        {attr: {name: 'alt', value: e.target.value}},
                        `alt:${element.path}`
                      )
                    }
                    placeholder="O que aparece na foto"
                    className="w-full h-9 px-3 text-[13px] sm:text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 disabled:opacity-50"
                  />
                </div>
              </div>
            )}

            {(element.canonicalTag === 'input' || element.canonicalTag === 'textarea') && (
              <div className="space-y-1">
                <label
                  htmlFor="visual-edit-placeholder"
                  className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Dica dentro do campo
                </label>
                <input
                  id="visual-edit-placeholder"
                  type="text"
                  disabled={isCodeLocked}
                  value={element.attrs.placeholder ?? ''}
                  onChange={(e) =>
                    onApplyPatch(
                      element.path,
                      {attr: {name: 'placeholder', value: e.target.value}},
                      `placeholder:${element.path}`
                    )
                  }
                  placeholder="Ex: Digite seu nome..."
                  className="w-full h-9 px-3 text-[13px] sm:text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 disabled:opacity-50"
                />
              </div>
            )}

            {/* Font size */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="visual-font-size"
                  className="text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Tamanho da letra
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs tabular-nums text-neutral-800 dark:text-neutral-200">
                    {element.computed.fontSize}px
                  </span>
                  {hasInlineProp('font-size') && (
                    <button
                      type="button"
                      onClick={() => emitStyle({'font-size': null})}
                      data-tooltip="Restaurar tamanho padrão"
                      className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <input
                id="visual-font-size"
                type="range"
                min={10}
                max={80}
                step={1}
                disabled={isCodeLocked}
                value={Math.min(80, Math.max(10, element.computed.fontSize))}
                onChange={(e) =>
                  emitStyle({'font-size': `${e.target.value}px`}, `font-size:${element.path}`)
                }
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-50"
              />
            </div>

            {/* Weight & Align */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                {[
                  {value: '400', label: 'Normal'},
                  {value: '500', label: 'Médio'},
                  {value: '700', label: 'Negrito'},
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isCodeLocked}
                    onClick={() => emitStyle({'font-weight': opt.value})}
                    className={`px-2.5 py-1.5 sm:py-1 text-xs rounded-md transition-colors cursor-pointer disabled:opacity-50 ${
                      weightCategory === opt.value
                        ? 'bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-semibold shadow-xs'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                {[
                  {value: 'left', label: 'Esquerda', Icon: AlignLeft},
                  {value: 'center', label: 'Centro', Icon: AlignCenter},
                  {value: 'right', label: 'Direita', Icon: AlignRight},
                  {value: 'justify', label: 'Justificado', Icon: AlignJustify},
                ].map(({value, label, Icon}) => (
                  <button
                    key={value}
                    type="button"
                    disabled={isCodeLocked}
                    aria-label={`Alinhar ${label.toLowerCase()}`}
                    data-tooltip={`Alinhar: ${label}`}
                    onClick={() => emitStyle({'text-align': value})}
                    className={`p-2 sm:p-1.5 rounded-md transition-colors cursor-pointer disabled:opacity-50 ${
                      element.computed.textAlign === value
                        ? 'bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 shadow-xs'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'colors' && (
          <div role="tabpanel" className="space-y-1">
            <ColorControlRow
              label="Cor do texto"
              swatchColor={element.computed.colorDisplay ?? element.computed.color}
              isCustomized={hasInlineProp('color')}
              isPaletteOpen={activePalette?.prop === 'color'}
              disabled={isCodeLocked}
              onOpenPalette={(rect) => handleTogglePalette('color', rect)}
              onReset={() => emitStyle({color: null})}
            />

            <ColorControlRow
              label="Cor de fundo"
              swatchColor={
                element.computed.backgroundColorDisplay ?? element.computed.backgroundColor
              }
              isTransparent={element.computed.backgroundTransparent}
              allowTransparent
              transparentLabel="Sem fundo"
              isCustomized={hasInlineProp('background-color')}
              isPaletteOpen={activePalette?.prop === 'background-color'}
              disabled={isCodeLocked}
              onOpenPalette={(rect) => handleTogglePalette('background-color', rect)}
              onSelectTransparent={() => emitStyle({'background-color': 'transparent'})}
              onReset={() => emitStyle({'background-color': null})}
            />

            <ColorControlRow
              label="Cor da borda"
              swatchColor={
                element.computed.borderColorDisplay ?? element.computed.borderColor
              }
              isTransparent={element.computed.borderTransparent ?? false}
              allowTransparent
              transparentLabel="Sem borda"
              isCustomized={hasInlineProp('border-color')}
              isPaletteOpen={activePalette?.prop === 'border-color'}
              disabled={isCodeLocked}
              onOpenPalette={(rect) => handleTogglePalette('border-color', rect)}
              onSelectTransparent={() => emitStyle({'border-color': 'transparent'})}
              onReset={() => emitStyle({'border-color': null})}
            />
          </div>
        )}

        {activeTab === 'style' && (
          <div role="tabpanel" className="space-y-3.5">
            {!element.isBody && (
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Largura
                </span>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                  {[
                    {id: 'auto' as const, label: 'Automática', value: null},
                    {id: 'half' as const, label: 'Metade', value: '50%'},
                    {id: 'full' as const, label: 'Largura toda', value: '100%'},
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isCodeLocked}
                      onClick={() =>
                        emitStyle({
                          width: opt.value,
                          ...(opt.value ? {'box-sizing': 'border-box'} : {}),
                        })
                      }
                      className={`h-8 sm:h-7 px-2 text-xs rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                        element.computed.widthMode === opt.id
                          ? 'bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-semibold shadow-xs'
                          : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-700 dark:text-neutral-300 font-semibold">
                  Espaço interno
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono tabular-nums text-neutral-800 dark:text-neutral-200">
                    {element.computed.padding}px
                  </span>
                  {hasInlineProp('padding') && (
                    <button
                      type="button"
                      onClick={() => emitStyle({padding: null})}
                      className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={64}
                step={2}
                disabled={isCodeLocked}
                aria-label="Espaço interno"
                value={Math.min(64, Math.max(0, element.computed.padding))}
                onChange={(e) =>
                  emitStyle({padding: `${e.target.value}px`}, `padding:${element.path}`)
                }
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-50"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-700 dark:text-neutral-300 font-semibold">
                  Cantos arredondados
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono tabular-nums text-neutral-800 dark:text-neutral-200">
                    {element.computed.borderRadius}px
                  </span>
                  {hasInlineProp('border-radius') && (
                    <button
                      type="button"
                      onClick={() => emitStyle({'border-radius': null})}
                      className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={48}
                step={2}
                disabled={isCodeLocked}
                aria-label="Cantos arredondados"
                value={Math.min(48, Math.max(0, element.computed.borderRadius))}
                onChange={(e) =>
                  emitStyle(
                    {'border-radius': `${e.target.value}px`},
                    `radius:${element.path}`
                  )
                }
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-50"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-700 dark:text-neutral-300 font-semibold">
                  Espessura da borda
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono tabular-nums text-neutral-800 dark:text-neutral-200">
                    {element.computed.borderWidth}px
                  </span>
                  {hasInlineProp('border-width') && (
                    <button
                      type="button"
                      onClick={() =>
                        emitStyle({'border-width': null, 'border-style': null})
                      }
                      className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                disabled={isCodeLocked}
                aria-label="Espessura da borda"
                value={Math.min(8, Math.max(0, element.computed.borderWidth))}
                onChange={(e) => {
                  const w = parseInt(e.target.value, 10);
                  emitStyle(
                    w === 0
                      ? {'border-width': '0px', 'border-style': null}
                      : {'border-width': `${w}px`, 'border-style': 'solid'},
                    `border-width:${element.path}`
                  );
                }}
                className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-50"
              />
            </div>

            {!element.isBody && (
              <>
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Sombra
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    {[
                      {id: 'none' as const, label: 'Sem sombra'},
                      {id: 'soft' as const, label: 'Suave'},
                      {id: 'strong' as const, label: 'Forte'},
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isCodeLocked}
                        onClick={() => emitStyle({'box-shadow': SHADOW_PRESETS[opt.id]})}
                        className={`h-8 sm:h-7 px-2 text-xs rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                          element.computed.shadowMode === opt.id
                            ? 'bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-semibold shadow-xs'
                            : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-700 dark:text-neutral-300 font-semibold">
                      Visibilidade
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono tabular-nums text-neutral-800 dark:text-neutral-200">
                        {element.computed.opacity}%
                      </span>
                      {hasInlineProp('opacity') && (
                        <button
                          type="button"
                          onClick={() => emitStyle({opacity: null})}
                          className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    disabled={isCodeLocked}
                    aria-label="Visibilidade"
                    value={Math.min(100, Math.max(15, element.computed.opacity))}
                    onChange={(e) =>
                      emitStyle(
                        {opacity: String(Number(e.target.value) / 100)},
                        `opacity:${element.path}`
                      )
                    }
                    className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer disabled:opacity-50"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      Posição na tela
                    </span>
                    {(hasInlineProp('left') ||
                      hasInlineProp('top') ||
                      hasInlineProp('position')) && (
                      <button
                        type="button"
                        disabled={isCodeLocked}
                        onClick={() =>
                          emitStyle({
                            left: null,
                            top: null,
                            ...(element.computed.position === 'relative'
                              ? {position: null}
                              : {}),
                          })
                        }
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Restaurar</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 h-9 sm:h-8 px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900">
                      <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                        X
                      </span>
                      <input
                        type="number"
                        disabled={isCodeLocked}
                        value={element.computed.offsetX}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (Number.isNaN(val)) return;
                          emitStyle(
                            {
                              ...(element.computed.position === 'static'
                                ? {position: 'relative'}
                                : {}),
                              left: `${val}px`,
                            },
                            `pos-x:${element.path}`
                          );
                        }}
                        aria-label="Posição horizontal em pixels"
                        className="w-full min-w-0 bg-transparent font-mono text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                      />
                      <span className="text-[10px] text-neutral-400">px</span>
                    </label>

                    <label className="flex items-center gap-2 h-9 sm:h-8 px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900">
                      <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                        Y
                      </span>
                      <input
                        type="number"
                        disabled={isCodeLocked}
                        value={element.computed.offsetY}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (Number.isNaN(val)) return;
                          emitStyle(
                            {
                              ...(element.computed.position === 'static'
                                ? {position: 'relative'}
                                : {}),
                              top: `${val}px`,
                            },
                            `pos-y:${element.path}`
                          );
                        }}
                        aria-label="Posição vertical em pixels"
                        className="w-full min-w-0 bg-transparent font-mono text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                      />
                      <span className="text-[10px] text-neutral-400">px</span>
                    </label>
                  </div>

                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Dica: segure e arraste o item direto na página para mover.
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'more' && (
          <div role="tabpanel" className="space-y-2.5">
            {element.isBody ? (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={isCodeLocked}
                  onClick={() => onOpenCreate('inside')}
                  className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-blue-700 dark:hover:bg-sky-400 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar caixa, botão ou texto na página</span>
                </button>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 text-center">
                  Toque em qualquer item da página para alterar textos, links, cores ou mover.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 @[330px]:grid-cols-2 gap-2">
                  {element.isContainer && (
                    <button
                      type="button"
                      disabled={isCodeLocked}
                      onClick={() => onOpenCreate('inside')}
                      className="h-10 px-3 rounded-xl bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-blue-700 dark:hover:bg-sky-400 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Colocar item dentro</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isCodeLocked}
                    onClick={() => onOpenCreate('after')}
                    className={`h-10 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                      element.isContainer
                        ? 'border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                        : 'bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 hover:bg-blue-700 dark:hover:bg-sky-400'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Adicionar item abaixo</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 @[320px]:gap-2">
                  <button
                    type="button"
                    disabled={isCodeLocked}
                    onClick={() => onDuplicate(element.path)}
                    className="h-10 px-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-[11px] @[320px]:text-xs font-medium flex items-center justify-center gap-1 @[320px]:gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Duplicar</span>
                  </button>

                  <button
                    type="button"
                    disabled={isCodeLocked || !element.canMoveUp}
                    onClick={() => onMoveOrder(element.path, 'up')}
                    className="h-10 px-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-[11px] @[320px]:text-xs font-medium flex items-center justify-center gap-1 @[320px]:gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Subir</span>
                  </button>

                  <button
                    type="button"
                    disabled={isCodeLocked || !element.canMoveDown}
                    onClick={() => onMoveOrder(element.path, 'down')}
                    className="h-10 px-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-[11px] @[320px]:text-xs font-medium flex items-center justify-center gap-1 @[320px]:gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Descer</span>
                  </button>
                </div>

                {(element.canonicalTag === 'button' || element.canonicalTag === 'a') && (
                  <button
                    type="button"
                    disabled={isCodeLocked}
                    onClick={() =>
                      onConvertLinkType(
                        element.path,
                        element.canonicalTag === 'button' ? 'a' : 'button'
                      )
                    }
                    className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {element.canonicalTag === 'button'
                        ? 'Transformar em botão com link'
                        : 'Transformar em botão simples (sem link)'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isCodeLocked}
                  onClick={() => onDelete(element.path)}
                  className="w-full h-10 px-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100/80 dark:hover:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Excluir da página</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
      </div>

      {activePalette && paletteInitialColor && !isCodeLocked && (
        <ColorPalettePopover
          key={`${element.path}-${activePalette.prop}`}
          initialColor={paletteInitialColor}
          anchorRect={activePalette.anchorRect}
          onChangeColor={(colorCode) => {
            if (activePalette.prop === 'color') {
              emitStyle({color: colorCode}, `color:${element.path}`);
            } else if (activePalette.prop === 'background-color') {
              emitStyle({'background-color': colorCode}, `bg:${element.path}`);
            } else {
              emitStyle(
                {
                  'border-color': colorCode,
                  ...(colorCode !== 'transparent' && element.computed.borderWidth === 0
                    ? {'border-width': '1px', 'border-style': 'solid'}
                    : colorCode !== 'transparent'
                    ? {'border-style': 'solid'}
                    : {}),
                },
                `border-color:${element.path}`
              );
            }
          }}
          onClose={() => setActivePalette(null)}
        />
      )}
    </div>
  );
}
