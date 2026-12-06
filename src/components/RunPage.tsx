import {RefObject, useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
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
import {ExportMenuButton} from './ExportMenuButton';
import {VisualCreateSheet} from './VisualCreateSheet';
import {VisualInspectorPanel} from './VisualInspectorPanel';

interface RunPageProps {
  title: string;
  srcDoc: string;
  runCounter: number;
  viewport: ViewportMode;
  consoleEntries: ConsoleEntry[];
  showConsole: boolean;
  iframeRef?: RefObject<HTMLIFrameElement | null>;
  canVisualEdit?: boolean;
  visualEditActive?: boolean;
  isCodeLocked?: boolean;
  selectedVisualElement?: VisualElementSnapshot | null;
  canUndoVisual?: boolean;
  onBackToEditor: () => void;
  onRerun: () => void;
  onExportHtml: () => void;
  onExportZip: () => void;
  onChangeViewport: (viewport: ViewportMode) => void;
  onToggleConsole: () => void;
  onClearConsole: () => void;
  onToggleVisualEdit?: () => void;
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
  {id: 'tablet', label: 'Tablet', tooltip: 'Simular tamanho tablet', Icon: Tablet},
  {id: 'mobile', label: 'Celular', tooltip: 'Simular tamanho celular', Icon: Smartphone},
];

const VIEWPORT_WIDTHS: Record<ViewportMode, string> = {
  full: '100%',
  tablet: '768px',
  mobile: '375px',
};

export function RunPage({
  title,
  srcDoc,
  runCounter,
  viewport,
  consoleEntries,
  showConsole,
  iframeRef,
  canVisualEdit = false,
  visualEditActive = false,
  isCodeLocked = false,
  selectedVisualElement = null,
  canUndoVisual = false,
  onBackToEditor,
  onRerun,
  onExportHtml,
  onExportZip,
  onChangeViewport,
  onToggleConsole,
  onClearConsole,
  onToggleVisualEdit,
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
}: RunPageProps) {
  const runtimeErrors = consoleEntries.filter((entry) => entry.level === 'error');
  const errorCount = runtimeErrors.length;
  const lastRuntimeError = runtimeErrors[runtimeErrors.length - 1];
  const viewportIndicator = useSlidingIndicator<ViewportMode>(viewport);
  const consolePresence = useAnimatedPresence(showConsole, 235);
  const [createSheetState, setCreateSheetState] = useState<{
    open: boolean;
    mode: 'inside' | 'after';
  }>({open: false, mode: 'inside'});
  const splitAreaRef = useRef<HTMLElement>(null);
  const [inspectorWidth, setInspectorWidth] = useState(330);
  const [isDraggingInspector, setIsDraggingInspector] = useState(false);

  useEffect(() => {
    if (!visualEditActive || showConsole) {
      setCreateSheetState((prev) => (prev.open ? {...prev, open: false} : prev));
    }
  }, [visualEditActive, showConsole]);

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
      const maxAllowed = Math.max(270, Math.min(520, rect.width - 280));
      setInspectorWidth(Math.round(Math.min(maxAllowed, Math.max(270, desired))));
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

  const showCreatePanel =
    visualEditActive &&
    createSheetState.open &&
    !showConsole &&
    Boolean(onInsertVisualElement);

  const showInspectorPanel =
    visualEditActive &&
    !createSheetState.open &&
    Boolean(selectedVisualElement) &&
    !showConsole &&
    Boolean(
      onSelectVisualPath &&
        onStartVisualInlineEdit &&
        onApplyVisualPatch &&
        onUndoVisualEdit &&
        onClearVisualSelection
    );

  const hasSideVisualPanel = showCreatePanel || showInspectorPanel;

  const openCreateSheet = (mode: 'inside' | 'after' = 'inside') => {
    setCreateSheetState({open: true, mode});
  };

  return (
    <div className="anim-page-in h-dvh w-screen flex flex-col overflow-hidden bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 transition-colors duration-200">
      <header className="h-14 shrink-0 px-5 lg:px-6 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-center justify-between gap-4 overflow-hidden">
        <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
          <button
            type="button"
            onClick={onBackToEditor}
            data-tooltip="Voltar ao editor (Esc)"
            aria-label="Voltar ao editor"
            className="inline-flex items-center justify-center gap-2 h-9 px-3 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-neutral-900 dark:hover:text-neutral-100 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Voltar ao editor</span>
          </button>

          <h1 className="hidden md:block text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            {title || 'Sem título'}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            ref={viewportIndicator.containerRef}
            className="relative flex items-center p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800"
          >
            {viewportIndicator.hasIndicator && (
              <span
                aria-hidden="true"
                style={viewportIndicator.indicatorStyle}
                className="pointer-events-none absolute top-0 left-0 rounded-md bg-white dark:bg-neutral-800 shadow-xs"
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
                  className={`relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-200 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer ${
                    viewport === option.id
                      ? viewportIndicator.hasIndicator
                        ? 'text-neutral-900 dark:text-neutral-100'
                        : 'bg-white dark:bg-neutral-800 shadow-xs text-neutral-900 dark:text-neutral-100'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">{option.label}</span>
                </button>
              );
            })}
          </div>

          {canVisualEdit && onToggleVisualEdit && (
            <button
              type="button"
              onClick={onToggleVisualEdit}
              aria-pressed={visualEditActive}
              data-tooltip={
                visualEditActive
                  ? 'Concluir edição visual'
                  : 'Editar palavras, cores e estilos sem código'
              }
              className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
                visualEditActive
                  ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 font-semibold'
                  : 'border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              {visualEditActive ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Pronto</span>
                </>
              ) : (
                <>
                  <MousePointerClick className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Editar</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleConsole}
            data-tooltip={showConsole ? 'Ocultar console' : 'Abrir console'}
            aria-label={showConsole ? 'Ocultar console' : 'Abrir console'}
            className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
              showConsole
                ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                : 'border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">Console</span>
            {consoleEntries.length > 0 && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  errorCount > 0 && !showConsole
                    ? 'text-red-600 dark:text-red-400 font-semibold'
                    : ''
                }`}
              >
                {consoleEntries.length}
              </span>
            )}
          </button>

          <ExportMenuButton onExportHtml={onExportHtml} onExportZip={onExportZip} />

          <button
            type="button"
            onClick={onRerun}
            data-tooltip="Reexecutar código"
            aria-label="Reexecutar código"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Reexecutar</span>
          </button>
        </div>
      </header>

      <main
        ref={splitAreaRef}
        className={`flex-1 min-h-0 flex overflow-hidden relative ${
          hasSideVisualPanel ? 'flex-row' : 'flex-col'
        }`}
      >
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden relative">
          {isDraggingInspector && (
            <div className="absolute inset-0 z-30 cursor-col-resize" />
          )}
          {lastRuntimeError && !showConsole && (
            <div
              role="alert"
              className="anim-slide-down px-6 py-2 border-b border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center justify-between gap-3 shrink-0"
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

          <div className="flex-1 min-h-0 flex items-center justify-center overflow-auto">
            <div
              style={{width: VIEWPORT_WIDTHS[viewport]}}
              className={`h-full max-w-full bg-white transition-[width,height,border-radius,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                viewport !== 'full'
                  ? 'my-6 h-[calc(100%-3rem)] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-sm'
                  : ''
              }`}
            >
              <iframe
                ref={iframeRef}
                key={runCounter}
                title={`Execução de ${title || 'projeto'}`}
                sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox"
                srcDoc={srcDoc}
                className="anim-iframe-in w-full h-full border-0 bg-white"
              />
            </div>
          </div>

          {consolePresence.shouldRender && (
            <section
              aria-label="Console de saída"
              className={`${
                consolePresence.state === 'closing'
                  ? 'anim-console-out pointer-events-none'
                  : 'anim-slide-up'
              } h-52 shrink-0 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col`}
            >
              <div className="h-9 shrink-0 px-6 border-b border-neutral-100 dark:border-neutral-900 flex items-center justify-between">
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

              <div className="flex-1 overflow-y-auto px-6 py-2 font-mono text-xs space-y-1">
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
            </section>
          )}
        </div>

        {hasSideVisualPanel && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Redimensionar visualização e painel lateral"
            data-tooltip="Arraste para ajustar o tamanho (2× cliques para restaurar)"
            onPointerDown={() => setIsDraggingInspector(true)}
            onDoubleClick={() => setInspectorWidth(330)}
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
            sideWidth={inspectorWidth}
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
              sideWidth={inspectorWidth}
              onSelectPath={onSelectVisualPath}
              onStartInlineEdit={onStartVisualInlineEdit}
              onApplyPatch={onApplyVisualPatch}
              onUndo={onUndoVisualEdit}
              onClose={onClearVisualSelection}
              onOpenCreate={(mode) => openCreateSheet(mode ?? 'after')}
              onDuplicate={(path) => onDuplicateVisualElement?.(path)}
              onMoveOrder={(path, dir) => onMoveVisualElement?.(path, dir)}
              onDelete={(path) => onDeleteVisualElement?.(path)}
              onConvertLinkType={(path, toTag) => onConvertVisualLinkType?.(path, toTag)}
            />
          )}
      </main>
    </div>
  );
}
