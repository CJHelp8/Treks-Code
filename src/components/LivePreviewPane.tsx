import {RefObject, useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  Maximize2,
  Monitor,
  MousePointerClick,
  RotateCcw,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {ConsoleEntry, ViewportMode} from '../types/snippet';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';
import {useSlidingIndicator} from '../utils/useSlidingIndicator';
import {
  VisualElementSnapshot,
  VisualInsertPresetId,
  VisualStylePatch,
} from '../utils/visualEdit';
import {VisualCreateSheet} from './VisualCreateSheet';
import {VisualInspectorPanel} from './VisualInspectorPanel';

interface LivePreviewPaneProps {
  title: string;
  srcDoc: string;
  runCounter: number;
  viewport: ViewportMode;
  consoleEntries: ConsoleEntry[];
  showConsole: boolean;
  iframeRef?: RefObject<HTMLIFrameElement | null>;
  isFocusMode?: boolean;
  visualEditActive?: boolean;
  isCodeLocked?: boolean;
  selectedVisualElement?: VisualElementSnapshot | null;
  canUndoVisual?: boolean;
  onRerun: () => void;
  onExpandFullPage: () => void;
  onCloseSplitPreview?: () => void;
  onChangeViewport: (viewport: ViewportMode) => void;
  onToggleConsole: () => void;
  onClearConsole: () => void;
  onToggleSplitVisualEdit?: () => void;
  onSelectVisualPath?: (path: string) => void;
  onStartVisualInlineEdit?: (path: string) => void;
  onApplyVisualPatch?: (path: string, patch: VisualStylePatch, coalesceKey?: string) => void;
  onUndoVisualEdit?: () => void;
  onClearVisualSelection?: () => void;
  onInsertVisualElement?: (
    presetId: VisualInsertPresetId,
    targetPath: string,
    mode: 'inside' | 'after'
  ) => void;
  onDuplicateVisualElement?: (path: string) => void;
  onMoveVisualElement?: (path: string, direction: 'up' | 'down') => void;
  onDeleteVisualElement?: (path: string) => void;
  onConvertVisualLinkType?: (path: string, toTag: 'a' | 'button') => void;
}

const VIEWPORT_OPTIONS: {
  id: ViewportMode;
  label: string;
  tooltip: string;
  Icon: typeof Monitor;
}[] = [
  {id: 'full', label: 'Livre', tooltip: 'Visualização livre', Icon: Monitor},
  {id: 'tablet', label: 'Tablet', tooltip: 'Tamanho tablet', Icon: Tablet},
  {id: 'mobile', label: 'Celular', tooltip: 'Tamanho celular', Icon: Smartphone},
];

const VIEWPORT_WIDTHS: Record<ViewportMode, string> = {
  full: '100%',
  tablet: '768px',
  mobile: '375px',
};

export function LivePreviewPane({
  title,
  srcDoc,
  runCounter,
  viewport,
  consoleEntries,
  showConsole,
  iframeRef,
  isFocusMode = false,
  visualEditActive = false,
  isCodeLocked = false,
  selectedVisualElement = null,
  canUndoVisual = false,
  onRerun,
  onExpandFullPage,
  onCloseSplitPreview,
  onChangeViewport,
  onToggleConsole,
  onClearConsole,
  onToggleSplitVisualEdit,
  onSelectVisualPath,
  onStartVisualInlineEdit,
  onApplyVisualPatch,
  onUndoVisualEdit,
  onClearVisualSelection,
  onInsertVisualElement,
  onDuplicateVisualElement,
  onMoveVisualElement,
  onDeleteVisualElement,
  onConvertVisualLinkType,
}: LivePreviewPaneProps) {
  const runtimeErrors = consoleEntries.filter((entry) => entry.level === 'error');
  const errorCount = runtimeErrors.length;
  const lastRuntimeError = runtimeErrors[runtimeErrors.length - 1];
  const viewportIndicator = useSlidingIndicator<ViewportMode>(viewport);
  const consolePresence = useAnimatedPresence(showConsole && !isFocusMode, 235);
  const [createSheetState, setCreateSheetState] = useState<{
    open: boolean;
    mode: 'inside' | 'after';
  }>({open: false, mode: 'inside'});
  const splitAreaRef = useRef<HTMLDivElement>(null);
  const [inspectorWidth, setInspectorWidth] = useState(310);
  const [isDraggingInspector, setIsDraggingInspector] = useState(false);
  const [containerWidth, setContainerWidth] = useState(720);

  useEffect(() => {
    const el = splitAreaRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    setContainerWidth(el.clientWidth);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isDraggingInspector) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handlePointerMove = (event: PointerEvent) => {
      const el = splitAreaRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const desired = rect.right - event.clientX;
      const maxAllowed = Math.max(260, Math.min(480, rect.width - 220));
      setInspectorWidth(Math.round(Math.min(maxAllowed, Math.max(260, desired))));
    };

    const handlePointerUp = () => {
      setIsDraggingInspector(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDraggingInspector]);

  useEffect(() => {
    if (!visualEditActive || (showConsole && !isFocusMode)) {
      setCreateSheetState((prev) => (prev.open ? {...prev, open: false} : prev));
    }
  }, [isFocusMode, showConsole, visualEditActive]);

  const activeSplitEdit = !isFocusMode && visualEditActive && !showConsole;

  const showCreatePanel =
    activeSplitEdit &&
    createSheetState.open &&
    Boolean(onInsertVisualElement);

  const showInspectorPanel =
    activeSplitEdit &&
    !createSheetState.open &&
    Boolean(selectedVisualElement) &&
    Boolean(
      onSelectVisualPath &&
        onStartVisualInlineEdit &&
        onApplyVisualPatch &&
        onUndoVisualEdit &&
        onClearVisualSelection
    );

  const hasSideVisualPanel = (showCreatePanel || showInspectorPanel) && containerWidth >= 420;
  const effectiveSideWidth = Math.max(
    260,
    Math.min(inspectorWidth, Math.max(260, containerWidth - 200))
  );

  const activeViewport: ViewportMode = isFocusMode ? 'full' : viewport;

  return (
    <section
      aria-label="Visualização em tempo real"
      className="@container flex flex-col h-full min-h-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900"
    >
      <div className="min-h-11 shrink-0 px-4 py-1.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 min-w-0 max-w-full overflow-hidden">
        <div className="flex items-center gap-2 min-w-0">
          {isFocusMode ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-1 -ml-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap shrink-0">
              <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span>Visualização</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onCloseSplitPreview}
              data-tooltip="Fechar aba de visualização"
              aria-label="Fechar visualização"
              className="inline-flex items-center gap-1.5 px-2 py-1 -ml-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100 rounded-md hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span>Visualização</span>
            </button>
          )}
        </div>

        {isFocusMode ? (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={onRerun}
              data-tooltip="Reiniciar visualização"
              aria-label="Reiniciar visualização"
              className="p-1.5 text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 rounded-md hover:bg-blue-50 dark:hover:bg-sky-950/50 transition-all duration-150 active:scale-[0.93] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-full min-w-0">
            <div
              ref={viewportIndicator.containerRef}
              className="relative flex items-center p-0.5 rounded-md bg-neutral-200/60 dark:bg-neutral-800/80"
            >
                {viewportIndicator.hasIndicator && (
                  <span
                    aria-hidden="true"
                    style={viewportIndicator.indicatorStyle}
                    className="pointer-events-none absolute top-0 left-0 rounded bg-white dark:bg-neutral-950 shadow-xs"
                  />
                )}
                {VIEWPORT_OPTIONS.map((option) => {
                  const Icon = option.Icon;
                  return (
                    <button
                      key={option.id}
                      ref={viewportIndicator.registerItem(option.id)}
                      type="button"
                      onClick={() => onChangeViewport(option.id)}
                      data-tooltip={option.tooltip}
                      aria-label={option.label}
                      className={`relative z-10 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors duration-200 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer ${
                        viewport === option.id
                          ? viewportIndicator.hasIndicator
                            ? 'text-neutral-900 dark:text-neutral-100'
                            : 'bg-white dark:bg-neutral-950 shadow-xs text-neutral-900 dark:text-neutral-100'
                          : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      <Icon className="w-3 h-3" aria-hidden="true" />
                      <span className="hidden @[640px]:inline">{option.label}</span>
                    </button>
                  );
                })}
            </div>

            {onToggleSplitVisualEdit && (
              <button
                type="button"
                onClick={onToggleSplitVisualEdit}
                aria-pressed={visualEditActive}
                data-tooltip={
                  visualEditActive
                    ? 'Concluir edição visual'
                    : 'Editar palavras, cores e estilos sem código'
                }
                aria-label={visualEditActive ? 'Concluir edição' : 'Editar visualização'}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
                  visualEditActive
                    ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 font-semibold'
                    : 'border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {visualEditActive ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden @[420px]:inline">Pronto</span>
                  </>
                ) : (
                  <>
                    <MousePointerClick className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden @[420px]:inline">Editar</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleConsole}
              data-tooltip={showConsole ? 'Ocultar console' : 'Abrir console'}
              aria-label={showConsole ? 'Ocultar console' : 'Abrir console'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
                showConsole
                  ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden @[520px]:inline">Console</span>
              {consoleEntries.length > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    errorCount > 0 && !showConsole ? 'text-red-600 dark:text-red-400 font-semibold' : ''
                  }`}
                >
                  {consoleEntries.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onRerun}
              data-tooltip="Reiniciar execução"
              aria-label="Reiniciar execução"
              className="p-1.5 text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 rounded-md hover:bg-blue-50 dark:hover:bg-sky-950/50 transition-all duration-150 active:scale-[0.93] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onExpandFullPage}
              data-tooltip="Abrir em página inteira"
              aria-label="Abrir em página inteira"
              className="p-1.5 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-all duration-150 active:scale-[0.93] cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {!isFocusMode && lastRuntimeError && !showConsole && (
        <div
          role="alert"
          className="anim-slide-down px-4 py-2 border-b border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate font-mono">{lastRuntimeError.message}</span>
          </div>
          <button
            type="button"
            onClick={onToggleConsole}
            data-tooltip="Abrir saída do console"
            className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ver console
          </button>
        </div>
      )}

      <div
        ref={splitAreaRef}
        className={`flex-1 min-h-0 flex overflow-hidden relative ${
          hasSideVisualPanel ? 'flex-row' : 'flex-col'
        }`}
      >
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden relative">
          {isDraggingInspector && (
            <div className="absolute inset-0 z-30 cursor-col-resize" />
          )}
          <div className="flex-1 min-h-0 flex items-center justify-center overflow-auto">
            <div
              style={{width: VIEWPORT_WIDTHS[activeViewport]}}
              className={`h-full max-w-full bg-white transition-[width,height,border-radius,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                activeViewport !== 'full'
                  ? 'my-4 h-[calc(100%-2rem)] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs'
                  : ''
              }`}
            >
              <iframe
                ref={iframeRef}
                key={runCounter}
                title={`Pré-visualização de ${title || 'projeto'}`}
                sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox"
                srcDoc={srcDoc}
                className="anim-iframe-in w-full h-full border-0 bg-white"
              />
            </div>
          </div>

          {consolePresence.shouldRender && (
            <div
              className={`${
                consolePresence.state === 'closing'
                  ? 'anim-console-out pointer-events-none'
                  : 'anim-slide-up'
              } h-44 shrink-0 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col`}
            >
              <div className="h-9 shrink-0 px-4 border-b border-neutral-100 dark:border-neutral-900 flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Saída do console
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClearConsole}
                    disabled={consoleEntries.length === 0}
                    data-tooltip="Limpar saída do console"
                    className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.96] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Limpar</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleConsole}
                    data-tooltip="Fechar console"
                    aria-label="Fechar console"
                    className="p-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-90 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-2 font-mono text-xs space-y-1">
                {consoleEntries.length === 0 ? (
                  <p className="text-neutral-400 dark:text-neutral-600 py-3">
                    Nenhuma mensagem registrada. Use console.log() no JavaScript para inspecionar valores.
                  </p>
                ) : (
                  consoleEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className={`flex items-start gap-3 py-1 border-b border-neutral-100 dark:border-neutral-900 last:border-0 ${
                        entry.level === 'error'
                          ? 'text-red-600 dark:text-red-400'
                          : entry.level === 'warn'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      <span className="text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums shrink-0">
                        {entry.timestamp}
                      </span>
                      <span className="uppercase text-[10px] font-semibold tracking-wider shrink-0 mt-0.5 text-neutral-400">
                        {entry.level}
                      </span>
                      <pre className="whitespace-pre-wrap break-words flex-1 m-0">
                        {entry.message}
                      </pre>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {hasSideVisualPanel && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Redimensionar visualização e painel lateral"
            data-tooltip="Arraste para ajustar o tamanho (2× cliques para restaurar)"
            onPointerDown={() => setIsDraggingInspector(true)}
            onDoubleClick={() => setInspectorWidth(310)}
            className={`group relative w-1 shrink-0 cursor-col-resize touch-none flex items-center justify-center transition-colors select-none before:content-[''] before:absolute before:inset-y-0 before:-inset-x-1 ${
              isDraggingInspector
                ? 'bg-neutral-300 dark:bg-neutral-700'
                : 'bg-neutral-200/70 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700'
            }`}
          >
            <span
              aria-hidden="true"
              className="w-0.5 h-6 rounded-full bg-neutral-400/70 dark:bg-neutral-500/70 group-hover:bg-neutral-700 dark:group-hover:bg-neutral-200 transition-colors"
            />
          </div>
        )}

        {showCreatePanel && onInsertVisualElement && (
          <VisualCreateSheet
            selectedElement={selectedVisualElement}
            initialMode={createSheetState.mode}
            isCodeLocked={isCodeLocked}
            sideLayout={hasSideVisualPanel}
            sideWidth={effectiveSideWidth}
            onInsert={(presetId, targetPath, mode) => {
              onInsertVisualElement(presetId, targetPath, mode);
              setCreateSheetState({open: false, mode: 'inside'});
            }}
            onClose={() => setCreateSheetState({open: false, mode: 'inside'})}
          />
        )}

        {showInspectorPanel &&
          selectedVisualElement &&
          onSelectVisualPath &&
          onStartVisualInlineEdit &&
          onApplyVisualPatch &&
          onUndoVisualEdit &&
          onClearVisualSelection && (
            <VisualInspectorPanel
              element={selectedVisualElement}
              isCodeLocked={isCodeLocked}
              canUndo={canUndoVisual}
              sideLayout={hasSideVisualPanel}
              sideWidth={effectiveSideWidth}
              onSelectPath={onSelectVisualPath}
              onStartInlineEdit={onStartVisualInlineEdit}
              onApplyPatch={onApplyVisualPatch}
              onUndo={onUndoVisualEdit}
              onClose={onClearVisualSelection}
              onOpenCreate={(mode) =>
                setCreateSheetState({open: true, mode: mode ?? 'after'})
              }
              onDuplicate={(path) => onDuplicateVisualElement?.(path)}
              onMoveOrder={(path, dir) => onMoveVisualElement?.(path, dir)}
              onDelete={(path) => onDeleteVisualElement?.(path)}
              onConvertLinkType={(path, toTag) => onConvertVisualLinkType?.(path, toTag)}
            />
          )}
      </div>
    </section>
  );
}
