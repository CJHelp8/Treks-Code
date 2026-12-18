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
import {
  RippleButton,
  RippleButtonRipples,
} from '@animate-ui/react/primitives/buttons/ripple';
import {ExportMenuButton} from './ExportMenuButton';
import {MagneticButton, MagneticCluster} from './MagneticButtons';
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
  canExport?: boolean;
  canViewConsole?: boolean;
  selectedVisualElement?: VisualElementSnapshot | null;
  canUndoVisual?: boolean;
  runShortcutLabel?: string;
  exportShortcutLabel?: string;
  consoleShortcutLabel?: string;
  visualEditShortcutLabel?: string;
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
  dismissedRuntimeErrorId?: string | null;
  onDismissRuntimeError?: () => void;
}

const VIEWPORT_OPTIONS: {
  id: ViewportMode;
  label: string;
  tooltip: string;
  Icon: typeof Monitor;
}[] = [
  {id: 'full', label: 'Livre', tooltip: 'Tela livre', Icon: Monitor},
  {id: 'tablet', label: 'Tablet', tooltip: 'Tablet', Icon: Tablet},
  {id: 'mobile', label: 'Celular', tooltip: 'Celular', Icon: Smartphone},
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
  canExport = true,
  canViewConsole = true,
  selectedVisualElement = null,
  canUndoVisual = false,
  runShortcutLabel,
  exportShortcutLabel,
  consoleShortcutLabel,
  visualEditShortcutLabel,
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
  dismissedRuntimeErrorId,
  onDismissRuntimeError,
}: RunPageProps) {
  const runtimeErrors = consoleEntries.filter((entry) => entry.level === 'error');
  const errorCount = runtimeErrors.length;
  const lastRuntimeError = runtimeErrors[runtimeErrors.length - 1];
  const [localDismissedErrorId, setLocalDismissedErrorId] = useState<string | null>(null);
  const effectiveDismissedErrorId = dismissedRuntimeErrorId ?? localDismissedErrorId;
  const showRuntimeErrorBanner =
    Boolean(lastRuntimeError) &&
    !showConsole &&
    lastRuntimeError?.id !== effectiveDismissedErrorId;
  const viewportIndicator = useSlidingIndicator<ViewportMode>(viewport);
  const [viewportAnim, setViewportAnim] = useState<{
    kind: 'next' | 'prev';
    parity: 0 | 1;
  } | null>(null);
  const prevViewportRef = useRef<ViewportMode>(viewport);
  const consolePresence = useAnimatedPresence(showConsole && canViewConsole, 235);
  const [createSheetState, setCreateSheetState] = useState<{
    open: boolean;
    mode: 'inside' | 'after';
  }>({open: false, mode: 'inside'});
  const splitAreaRef = useRef<HTMLElement>(null);
  const [inspectorWidth, setInspectorWidth] = useState(330);
  const [isDraggingInspector, setIsDraggingInspector] = useState(false);

  useEffect(() => {
    const prev = prevViewportRef.current;
    if (prev !== viewport) {
      const order: ViewportMode[] = ['full', 'tablet', 'mobile'];
      const kind =
        order.indexOf(viewport) >= order.indexOf(prev) ? 'next' : 'prev';
      setViewportAnim((curr) => ({kind, parity: curr?.parity === 1 ? 0 : 1}));
      prevViewportRef.current = viewport;
    }
  }, [viewport]);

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
    document.documentElement.setAttribute('data-treks-cursor-lock', 'col-resize');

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
      document.documentElement.removeAttribute('data-treks-cursor-lock');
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
      <header className="h-14 shrink-0 px-4 sm:px-5 lg:px-6 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-center justify-between gap-3 sm:gap-4 overflow-visible">
        <div className="flex items-center gap-3 min-w-0 flex-1 overflow-visible">
          <RippleButton
            type="button"
            hoverScale={1.04}
            tapScale={0.96}
            onClick={onBackToEditor}
            data-tooltip="Sair da tela cheia (Esc)"
            aria-label="Sair da tela cheia e voltar ao editor"
            className="relative overflow-hidden inline-flex items-center justify-center gap-2 h-9 px-3.5 text-xs font-semibold rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 ring-2 ring-neutral-900/12 dark:ring-white/20 shadow-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-sky-400"
          >
            <RippleButtonRipples color="rgba(148, 163, 184, 0.34)" />
            <ArrowLeft className="relative z-10 w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="relative z-10 sm:hidden">Sair</span>
            <span className="relative z-10 hidden sm:inline">Sair da tela cheia</span>
            <kbd className="relative z-10 hidden md:inline-flex items-center px-1.5 py-0.5 rounded-md bg-white/15 dark:bg-black/12 text-[10px] font-mono font-semibold tracking-tight">
              Esc
            </kbd>
          </RippleButton>

          <h1 className="hidden md:block text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            {title || 'Sem título'}
          </h1>
        </div>

        <MagneticCluster
          distance={92}
          maxScale={1.06}
          lift={2}
          className="flex items-center gap-2 shrink-0 overflow-visible"
        >
          <div
            ref={viewportIndicator.containerRef}
            className="treks-shuttle-track relative flex items-center p-0.5 rounded-xl border border-black/[0.06] dark:border-white/[0.08]"
          >
            {viewportIndicator.hasIndicator && (
              <span
                aria-hidden="true"
                style={viewportIndicator.indicatorStyle}
                className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-lg"
              />
            )}
            {VIEWPORT_OPTIONS.map((option) => {
              const Icon = option.Icon;
              const isSelected = viewport === option.id;
              return (
                <MagneticButton
                  key={option.id}
                  ref={viewportIndicator.registerItem(option.id)}
                  showGlassSheen={false}
                  magneticScale={1.05}
                  magneticLift={1.5}
                  data-shuttle-active={isSelected ? 'true' : undefined}
                  onClick={() => onChangeViewport(option.id)}
                  data-tooltip={option.tooltip}
                  aria-label={option.label}
                  className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? viewportIndicator.hasIndicator
                        ? 'text-neutral-950 dark:text-white'
                        : 'treks-shuttle-thumb text-neutral-950 dark:text-white'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">{option.label}</span>
                </MagneticButton>
              );
            })}
          </div>

          {canVisualEdit && onToggleVisualEdit && (
            <MagneticButton
              onClick={onToggleVisualEdit}
              activeIndicator={visualEditActive}
              aria-pressed={visualEditActive}
              data-tooltip={
                `${visualEditActive ? 'Concluir edição' : 'Editar visualização'}${
                  visualEditShortcutLabel ? ` (${visualEditShortcutLabel})` : ''
                }`
              }
              className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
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
            </MagneticButton>
          )}

          {canViewConsole && (
            <MagneticButton
              onClick={onToggleConsole}
              activeIndicator={showConsole}
              data-tooltip={consoleShortcutLabel ? `Console (${consoleShortcutLabel})` : 'Console'}
              aria-label={showConsole ? 'Ocultar console' : 'Abrir console'}
              className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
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
            </MagneticButton>
          )}

          {canExport && (
            <ExportMenuButton
              exportShortcutLabel={exportShortcutLabel}
              onExportHtml={onExportHtml}
              onExportZip={onExportZip}
            />
          )}

          <RippleButton
            type="button"
            hoverScale={1.04}
            tapScale={0.96}
            onClick={onRerun}
            data-tooltip={runShortcutLabel ? `Reexecutar (${runShortcutLabel})` : 'Reexecutar'}
            aria-label="Reexecutar código"
            className="relative overflow-hidden inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RippleButtonRipples color="rgba(255, 255, 255, 0.34)" />
            <RotateCcw className="relative z-10 w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="relative z-10">Reexecutar</span>
          </RippleButton>
        </MagneticCluster>
      </header>

      <main
        ref={splitAreaRef}
        className={`flex-1 min-h-0 flex overflow-hidden relative ${
          hasSideVisualPanel ? 'flex-row' : 'flex-col'
        }`}
      >
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden relative">
          {isDraggingInspector && (
            <div
              data-treks-cursor="col-resize"
              className="absolute inset-0 z-30 cursor-col-resize"
            />
          )}
          {canViewConsole && showRuntimeErrorBanner && lastRuntimeError && (
            <div
              role="alert"
              className="anim-slide-down px-6 py-2 border-b border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center justify-between gap-3 shrink-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate font-mono">{lastRuntimeError.message}</span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onToggleConsole}
                  data-tooltip={consoleShortcutLabel ? `Console (${consoleShortcutLabel})` : 'Console'}
                  className="font-semibold underline whitespace-nowrap cursor-pointer"
                >
                  Ver console
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalDismissedErrorId(lastRuntimeError.id);
                    onDismissRuntimeError?.();
                  }}
                  data-tooltip="Fechar barra de erro"
                  aria-label="Fechar barra de erro"
                  className="p-1 -mr-1 rounded-md text-red-600/80 dark:text-red-300/80 hover:text-red-900 dark:hover:text-red-100 hover:bg-red-200/60 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto">
            {viewportAnim && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 treks-liquid-wave ${
                  viewportAnim.kind === 'next'
                    ? viewportAnim.parity === 0
                      ? 'anim-water-sweep-next-a'
                      : 'anim-water-sweep-next-b'
                    : viewportAnim.parity === 0
                    ? 'anim-water-sweep-prev-a'
                    : 'anim-water-sweep-prev-b'
                }`}
              />
            )}
            <div
              style={{width: VIEWPORT_WIDTHS[viewport]}}
              className={`h-full max-w-full bg-white transition-[width,height,border-radius,margin] duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                viewport !== 'full'
                  ? 'my-6 h-[calc(100%-3rem)] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-sm'
                  : ''
              }`}
            >
              <iframe
                ref={iframeRef}
                key={runCounter}
                data-treks-preview-iframe="true"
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
              } treks-glass-surface h-52 shrink-0 border-t flex flex-col`}
            >
              <div className="treks-glass-subtle h-9 shrink-0 px-6 border-b flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Saída do console
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClearConsole}
                    disabled={consoleEntries.length === 0}
                    data-tooltip="Limpar console"
                    className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.96] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Limpar</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleConsole}
                    data-tooltip="Fechar"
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
            data-treks-cursor="col-resize"
            data-tooltip="Redimensionar"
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
