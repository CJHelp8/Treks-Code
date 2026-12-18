import {RefObject, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Grid2x2,
  Hand,
  Layers,
  Monitor,
  MousePointer2,
  MousePointerClick,
  PanelLeft,
  PanelRight,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Scaling,
  Scan,
  Search,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {ConsoleEntry, ViewportMode} from '../types/snippet';
import {useSlidingIndicator} from '../utils/useSlidingIndicator';
import {
  DomTreeNode,
  VisualElementSnapshot,
  VisualStylePatch,
} from '../utils/visualEdit';
import {
  HtmlPresetCategory,
  STUDIO_HTML_PRESETS,
  StudioLanguageTab,
} from '../utils/visualStudio';
import {SlidingSegmented} from './SlidingSegmented';
import {CssInspectorTab, HtmlInspectorTab} from './VisualStudioControls';
import {
  JsInspectorTab,
  ReactInspectorTab,
  TsInspectorTab,
} from './VisualStudioLanguageTabs';

interface VisualStudioPageProps {
  title: string;
  srcDoc: string;
  runCounter: number;
  viewport: ViewportMode;
  consoleEntries: ConsoleEntry[];
  showConsole: boolean;
  iframeRef?: RefObject<HTMLIFrameElement | null>;
  isCodeLocked: boolean;
  canUndo: boolean;
  canRedo: boolean;
  cssCode: string;
  jsCode: string;
  tsCode: string;
  reactCode: string;
  selectedElement: VisualElementSnapshot | null;
  domTree: DomTreeNode | null;
  onExit: () => void;
  onRerun: () => void;
  onChangeViewport: (viewport: ViewportMode) => void;
  onToggleConsole: () => void;
  onClearConsole: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectPath: (path: string) => void;
  onStartInlineEdit: (path: string) => void;
  onApplyPatch: (path: string, patch: VisualStylePatch, coalesceKey?: string) => void;
  onChangeTag: (path: string, nextTag: string) => void;
  onInsertSnippet: (snippetId: string, targetPath: string, mode: 'inside' | 'after') => void;
  onDuplicate: (path: string) => void;
  onMoveOrder: (path: string, dir: 'up' | 'down') => void;
  onDelete: (path: string) => void;
  onConvertLinkType: (path: string, toTag: 'a' | 'button') => void;
  onUpdateCss: (nextCss: string, toast?: string) => void;
  onUpdateJs: (nextJs: string, toast?: string) => void;
  onUpdateTs: (nextTs: string, toast?: string) => void;
  onUpdateReact: (nextReact: string, toast?: string) => void;
  onApplyAnimationPreset: (path: string, presetId: string) => void;
  onAddResponsiveRule: (maxWidthPx: number) => void;
  onSetInteractMode: (interact: boolean) => void;
  onSetShowOutlines: (show: boolean) => void;
  toolMode: 'move' | 'text' | 'resize';
  onSetToolMode: (mode: 'move' | 'text' | 'resize') => void;
}

const VIEWPORT_WIDTHS: Record<ViewportMode, string> = {
  full: '100%',
  tablet: '768px',
  mobile: '375px',
};

const LANG_TABS: Array<{id: StudioLanguageTab; label: string}> = [
  {id: 'html', label: 'HTML'},
  {id: 'css', label: 'CSS'},
  {id: 'js', label: 'JS'},
  {id: 'ts', label: 'TS'},
  {id: 'react', label: 'React'},
];

const FALLBACK_BODY_ELEMENT: VisualElementSnapshot = {
  path: 'body',
  tagName: 'body',
  canonicalTag: 'body',
  friendlyLabel: 'Página inteira',
  isBody: true,
  isVoid: false,
  isContainer: true,
  hasChildElements: false,
  canMoveUp: false,
  canMoveDown: false,
  childrenSummary: [],
  breadcrumbs: [{path: 'body', label: 'Página'}],
  text: '',
  attrs: {},
  computed: {
    color: '#0f172a',
    backgroundColor: '#ffffff',
    backgroundTransparent: false,
    borderColor: '#e2e8f0',
    fontSize: 16,
    fontWeight: '400',
    textAlign: 'left',
    padding: 0,
    borderRadius: 0,
    borderWidth: 0,
    position: 'static',
    offsetX: 0,
    offsetY: 0,
    opacity: 100,
    shadowMode: 'none',
    widthMode: 'full',
    display: 'block',
  },
  inlineProps: [],
};

function DomTreeRow({
  node,
  depth,
  selectedPath,
  expanded,
  onToggleExpand,
  onSelect,
}: {
  node: DomTreeNode;
  depth: number;
  selectedPath: string | null;
  expanded: Set<string>;
  onToggleExpand: (path: string) => void;
  onSelect: (path: string) => void;
}) {
  const hasChildren = node.children.length > 0;
  const isExpanded = expanded.has(node.path) || depth < 1;
  const isSelected = selectedPath === node.path;

  return (
    <div>
      <button
        type="button"
        onClick={() => onSelect(node.path)}
        style={{paddingLeft: `${8 + depth * 14}px`}}
        className={`w-full flex items-center gap-1.5 pr-2 py-1.5 text-left rounded-md text-xs transition-colors cursor-pointer ${
          isSelected
            ? 'bg-blue-600/12 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300 font-semibold'
            : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
        }`}
      >
        {hasChildren ? (
          <span
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(node.path);
            }}
            className="w-4 h-4 inline-flex items-center justify-center text-neutral-400 hover:text-neutral-800 dark:hover:text-white shrink-0"
          >
            {isExpanded ? (
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3 h-3" aria-hidden="true" />
            )}
          </span>
        ) : (
          <span className="w-4 shrink-0" />
        )}
        <span className="truncate flex-1">{node.label}</span>
        <span className="font-mono text-[10px] text-neutral-400 shrink-0">
          {node.id ? `#${node.id}` : node.tagName}
        </span>
      </button>

      {hasChildren && isExpanded && (
        <div>
          {node.children.map((child) => (
            <DomTreeRow
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedPath={selectedPath}
              expanded={expanded}
              onToggleExpand={onToggleExpand}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function VisualStudioPage({
  title,
  srcDoc,
  runCounter,
  viewport,
  consoleEntries,
  showConsole,
  iframeRef,
  isCodeLocked,
  canUndo,
  canRedo,
  cssCode,
  jsCode,
  tsCode,
  reactCode,
  selectedElement,
  domTree,
  onExit,
  onRerun,
  onChangeViewport,
  onToggleConsole,
  onClearConsole,
  onUndo,
  onRedo,
  onSelectPath,
  onStartInlineEdit,
  onApplyPatch,
  onChangeTag,
  onInsertSnippet,
  onDuplicate,
  onMoveOrder,
  onDelete,
  onConvertLinkType,
  onUpdateCss,
  onUpdateJs,
  onUpdateTs,
  onUpdateReact,
  onApplyAnimationPreset,
  onAddResponsiveRule,
  onSetInteractMode,
  onSetShowOutlines,
  toolMode,
  onSetToolMode,
}: VisualStudioPageProps) {
  const [leftTab, setLeftTab] = useState<'layers' | 'add'>('layers');
  const [langTab, setLangTab] = useState<StudioLanguageTab>('html');
  const [addCategory, setAddCategory] = useState<HtmlPresetCategory>('layout');
  const [insertMode, setInsertMode] = useState<'inside' | 'after'>('inside');
  const [presetSearch, setPresetSearch] = useState('');
  const [inspectorSearch, setInspectorSearch] = useState('');
  const [showGrid, setShowGrid] = useState(false);
  const [showOutlines, setShowOutlines] = useState(false);
  const [interactMode, setInteractMode] = useState(false);
  const [showShortcutsTip, setShowShortcutsTip] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [rightWidth, setRightWidth] = useState(340);
  const [isDraggingRight, setIsDraggingRight] = useState(false);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => new Set(['body']));
  const bodyRef = useRef<HTMLDivElement>(null);

  const langIndicator = useSlidingIndicator<StudioLanguageTab>(
    langTab,
    `${rightOpen}-${rightWidth}`
  );
  const activeElement = selectedElement ?? FALLBACK_BODY_ELEMENT;
  const errorCount = consoleEntries.filter((e) => e.level === 'error').length;

  const filteredPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    return STUDIO_HTML_PRESETS.filter((preset) => {
      if (q) {
        return (
          preset.label.toLowerCase().includes(q) ||
          preset.description.toLowerCase().includes(q)
        );
      }
      return preset.category === addCategory;
    });
  }, [addCategory, presetSearch]);

  useEffect(() => {
    if (!isDraggingRight) return;
    const handleMove = (e: PointerEvent) => {
      const rect = bodyRef.current?.getBoundingClientRect();
      if (!rect) return;
      const next = rect.right - e.clientX;
      setRightWidth(Math.round(Math.min(460, Math.max(290, next))));
    };
    const handleUp = () => setIsDraggingRight(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [isDraggingRight]);

  // Keep interact, outlines & tool mode in sync whenever the iframe reloads
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (interactMode) onSetInteractMode(true);
      if (showOutlines) onSetShowOutlines(true);
      onSetToolMode(toolMode);
    }, 90);
    return () => window.clearTimeout(id);
  }, [runCounter, interactMode, showOutlines, toolMode, onSetInteractMode, onSetShowOutlines, onSetToolMode]);

  // Quick Studio keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isInput =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);
      const isMod = e.metaKey || e.ctrlKey;
      const lowerKey = e.key.toLowerCase();

      if (isMod && lowerKey === 'z' && !isInput) {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if (isMod && lowerKey === 'y' && !isInput) {
        e.preventDefault();
        onRedo();
        return;
      }
      if (e.key === 'Escape') {
        if (showShortcutsTip) {
          setShowShortcutsTip(false);
          return;
        }
        if (!isInput) {
          onExit();
        }
        return;
      }
      if (isInput) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && !isMod && !e.altKey) {
        if (!isCodeLocked && !activeElement.isBody) {
          e.preventDefault();
          onDelete(activeElement.path);
        }
        return;
      }
      if (isMod && lowerKey === 'd') {
        if (!isCodeLocked && !activeElement.isBody) {
          e.preventDefault();
          onDuplicate(activeElement.path);
        }
        return;
      }
      if (isMod && lowerKey === 'e') {
        if (!isCodeLocked && !activeElement.isBody && !activeElement.isVoid && !activeElement.hasChildElements) {
          e.preventDefault();
          onStartInlineEdit(activeElement.path);
        }
        return;
      }
      if (e.altKey && !isMod && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        if (!isCodeLocked && !activeElement.isBody) {
          e.preventDefault();
          if (e.key === 'ArrowUp' && activeElement.canMoveUp) {
            onMoveOrder(activeElement.path, 'up');
          } else if (e.key === 'ArrowDown' && activeElement.canMoveDown) {
            onMoveOrder(activeElement.path, 'down');
          }
        }
        return;
      }
      if (isMod && lowerKey === 'j') {
        e.preventDefault();
        onToggleConsole();
        return;
      }
      if (isMod && lowerKey === 'b') {
        e.preventDefault();
        setLeftOpen((v) => !v);
        return;
      }
      if (e.altKey && !isMod && lowerKey === 't') {
        e.preventDefault();
        setInteractMode((prev) => {
          const next = !prev;
          onSetInteractMode(next);
          return next;
        });
        return;
      }
      if (!isMod && !e.altKey && !e.shiftKey && lowerKey === 'v') {
        e.preventDefault();
        if (interactMode) {
          setInteractMode(false);
          onSetInteractMode(false);
        }
        onSetToolMode('move');
        return;
      }
      if (!isMod && !e.altKey && !e.shiftKey && lowerKey === 'w') {
        e.preventDefault();
        if (interactMode) {
          setInteractMode(false);
          onSetInteractMode(false);
        }
        onSetToolMode('text');
        return;
      }
      if (!isMod && !e.altKey && !e.shiftKey && lowerKey === 's') {
        e.preventDefault();
        if (interactMode) {
          setInteractMode(false);
          onSetInteractMode(false);
        }
        onSetToolMode('resize');
        return;
      }
      if (e.altKey && !isMod && ['1', '2', '3', '4', '5'].includes(e.key)) {
        e.preventDefault();
        const tabs: StudioLanguageTab[] = ['html', 'css', 'js', 'ts', 'react'];
        const nextTab = tabs[Number(e.key) - 1];
        if (nextTab) {
          setLangTab(nextTab);
          setRightOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    activeElement,
    interactMode,
    isCodeLocked,
    onDelete,
    onDuplicate,
    onExit,
    onMoveOrder,
    onRedo,
    onSetInteractMode,
    onSetToolMode,
    onStartInlineEdit,
    onToggleConsole,
    onUndo,
    showShortcutsTip,
  ]);

  const toggleExpand = (path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleOpenAdd = (mode: 'inside' | 'after') => {
    setInsertMode(mode);
    setLeftTab('add');
    setLeftOpen(true);
  };

  const targetInsertPath = activeElement.isBody ? 'body' : activeElement.path;
  const effectiveInsertMode: 'inside' | 'after' =
    targetInsertPath === 'body'
      ? 'inside'
      : insertMode === 'inside' && activeElement.isContainer
      ? 'inside'
      : 'after';

  return (
    <div className="anim-page-in h-dvh w-screen flex flex-col overflow-hidden bg-neutral-100 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
      {/* Studio Top Bar — Clean 3-zone single row */}
      <header className="h-13 shrink-0 px-3 sm:px-4 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-center justify-between gap-3">
        {/* Left: Back + Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            data-tooltip="Voltar ao editor de código (Esc)"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Voltar</span>
          </button>
          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate max-w-[140px] sm:max-w-[200px]">
            {title || 'Estúdio Visual'}
          </span>
          <span className="hidden md:inline text-xs text-neutral-400">·</span>
          <span className="hidden md:inline text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
            Edição sem código
          </span>
        </div>

        {/* Center: Tool Mode (V/W/S) + Viewport + Canvas Helpers */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <SlidingSegmented<'move' | 'text' | 'resize'>
            role="radiogroup"
            ariaLabel="Ferramenta do cursor"
            size="sm"
            value={toolMode}
            onChange={(next) => {
              if (interactMode) {
                setInteractMode(false);
                onSetInteractMode(false);
              }
              onSetToolMode(next);
            }}
            items={[
              {
                id: 'move',
                tooltip: 'Mover / Arrastar elementos (V)',
                ariaLabel: 'Mover / Arrastar elementos (V)',
                label: (
                  <>
                    <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">Mover</span>
                    <kbd className="hidden xl:inline text-[9px] font-mono opacity-65">V</kbd>
                  </>
                ),
              },
              {
                id: 'text',
                tooltip: 'Setinha / Editar texto direto ao clicar (W)',
                ariaLabel: 'Setinha / Editar texto direto ao clicar (W)',
                label: (
                  <>
                    <MousePointer2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">Texto</span>
                    <kbd className="hidden xl:inline text-[9px] font-mono opacity-65">W</kbd>
                  </>
                ),
              },
              {
                id: 'resize',
                tooltip: 'Tamanho / Barrinha de redimensionar (S)',
                ariaLabel: 'Tamanho / Barrinha de redimensionar (S)',
                label: (
                  <>
                    <Scaling className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">Tamanho</span>
                    <kbd className="hidden xl:inline text-[9px] font-mono opacity-65">S</kbd>
                  </>
                ),
              },
            ]}
          />

          <div className="hidden lg:block">
            <SlidingSegmented<ViewportMode>
              role="radiogroup"
              ariaLabel="Tamanho da visualização"
              size="sm"
              value={viewport}
              onChange={onChangeViewport}
              items={[
                {
                  id: 'full',
                  label: (
                    <>
                      <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Livre</span>
                    </>
                  ),
                },
                {
                  id: 'tablet',
                  label: (
                    <>
                      <Tablet className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tablet</span>
                    </>
                  ),
                },
                {
                  id: 'mobile',
                  label: (
                    <>
                      <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Celular</span>
                    </>
                  ),
                },
              ]}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            data-tooltip="Mostrar grade de fundo"
            className={`hidden md:inline-flex items-center gap-1 h-8 px-2 text-xs rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              showGrid
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-sky-500 dark:bg-sky-950/40 dark:text-sky-300'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !showOutlines;
              setShowOutlines(next);
              onSetShowOutlines(next);
            }}
            data-tooltip="Mostrar contornos dos blocos"
            className={`hidden md:inline-flex items-center gap-1 h-8 px-2 text-xs rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              showOutlines
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-sky-500 dark:bg-sky-950/40 dark:text-sky-300'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            <Scan className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !interactMode;
              setInteractMode(next);
              onSetInteractMode(next);
            }}
            data-tooltip={interactMode ? 'Voltar a selecionar (Alt+T)' : 'Testar cliques, JS e React (Alt+T)'}
            className={`inline-flex items-center gap-1.5 h-8 px-2 sm:px-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              interactMode
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            {interactMode ? (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <MousePointerClick className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{interactMode ? 'Testando' : 'Selecionar'}</span>
          </button>
        </div>

        {/* Right: Undo, Redo, Console, Done */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            data-tooltip="Alternar painel esquerdo"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
          >
            <PanelLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!canUndo || isCodeLocked}
            onClick={onUndo}
            data-tooltip="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!canRedo || isCodeLocked}
            onClick={onRedo}
            data-tooltip="Refazer (Ctrl+Shift+Z)"
            aria-label="Refazer"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleConsole}
            data-tooltip="Abrir console"
            className={`h-8 px-2 inline-flex items-center gap-1 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
              showConsole
                ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            {consoleEntries.length > 0 && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  errorCount > 0 && !showConsole ? 'text-red-500 font-semibold' : ''
                }`}
              >
                {consoleEntries.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onRerun}
            data-tooltip="Recarregar página"
            className="h-8 w-8 hidden sm:inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            data-tooltip="Alternar inspetor"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
          >
            <PanelRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 hover:bg-blue-700 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Concluir</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Studio Body */}
      <div ref={bodyRef} className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Left Sidebar: Camadas & Biblioteca HTML */}
        {leftOpen && (
          <aside className="w-[250px] sm:w-[260px] shrink-0 h-full border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col overflow-hidden z-20 absolute md:static inset-y-0 left-0 shadow-xl md:shadow-none">
            <div className="shrink-0 p-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-1">
              <SlidingSegmented<'layers' | 'add'>
                ariaLabel="Painel esquerdo"
                layout="grid"
                size="sm"
                value={leftTab}
                onChange={setLeftTab}
                recalcKey={leftOpen}
                containerClassName="flex-1"
                items={[
                  {
                    id: 'layers',
                    label: (
                      <>
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Camadas</span>
                      </>
                    ),
                  },
                  {
                    id: 'add',
                    label: (
                      <>
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Adicionar</span>
                      </>
                    ),
                  },
                ]}
              />
              <button
                type="button"
                onClick={() => setLeftOpen(false)}
                className="md:hidden h-8 w-8 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-2.5">
              {leftTab === 'layers' ? (
                <div className="space-y-2">
                  {domTree ? (
                    <DomTreeRow
                      node={domTree}
                      depth={0}
                      selectedPath={activeElement.path}
                      expanded={expandedPaths}
                      onToggleExpand={toggleExpand}
                      onSelect={(path) => onSelectPath(path)}
                    />
                  ) : (
                    <div className="py-8 px-3 text-center space-y-2">
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Nenhum elemento ainda.
                      </p>
                      <button
                        type="button"
                        onClick={() => setLeftTab('add')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white dark:bg-sky-500 dark:text-neutral-950 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Adicionar primeiro bloco</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="text"
                      value={presetSearch}
                      onChange={(e) => setPresetSearch(e.target.value)}
                      placeholder="Buscar elemento..."
                      className="w-full h-8 pl-8 pr-2.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400"
                    />
                  </div>

                  {!activeElement.isBody && activeElement.isContainer && (
                    <SlidingSegmented<'inside' | 'after'>
                      role="radiogroup"
                      ariaLabel="Posição de inserção"
                      layout="grid"
                      size="xs"
                      value={effectiveInsertMode}
                      onChange={setInsertMode}
                      recalcKey={`${leftOpen}-${leftTab}-${activeElement.path}`}
                      items={[
                        {id: 'inside', label: 'Dentro do item'},
                        {id: 'after', label: 'Abaixo do item'},
                      ]}
                    />
                  )}

                  {!presetSearch.trim() && (
                    <SlidingSegmented<HtmlPresetCategory>
                      ariaLabel="Categorias de elementos"
                      layout="grid"
                      size="sm"
                      value={addCategory}
                      onChange={setAddCategory}
                      recalcKey={`${leftOpen}-${leftTab}`}
                      itemClassName="text-[11px]"
                      items={[
                        {id: 'layout', label: 'Layout'},
                        {id: 'content', label: 'Conteúdo'},
                        {id: 'interactive', label: 'Ações'},
                      ]}
                    />
                  )}

                  <div className="space-y-1.5">
                    {filteredPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={isCodeLocked}
                        onClick={() =>
                          onInsertSnippet(preset.id, targetInsertPath, effectiveInsertMode)
                        }
                        className="w-full p-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 hover:border-blue-400 dark:hover:border-sky-500 hover:bg-blue-50/50 dark:hover:bg-sky-950/25 text-left transition-colors cursor-pointer disabled:opacity-40"
                      >
                        <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                          {preset.label}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                          {preset.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Center Canvas */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden relative bg-neutral-100 dark:bg-neutral-900/70">
          {isDraggingRight && <div className="absolute inset-0 z-30 cursor-col-resize" />}

          <div
            className="flex-1 min-h-0 flex items-center justify-center overflow-auto p-3 sm:p-5"
            style={
              showGrid
                ? {
                    backgroundImage:
                      'radial-gradient(circle, rgba(148,163,184,0.35) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }
                : undefined
            }
          >
            <div
              style={{width: VIEWPORT_WIDTHS[viewport]}}
              className="h-full max-w-full bg-white rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <iframe
                ref={iframeRef}
                key={runCounter}
                data-treks-preview-iframe="true"
                title={`Estúdio visual — ${title || 'projeto'}`}
                sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox"
                srcDoc={srcDoc}
                className="w-full h-full border-0 bg-white"
              />
            </div>
          </div>

          {/* Breadcrumb navigation strip */}
          <div className="h-8 shrink-0 px-3 border-t border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-950/90 flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
              {activeElement.breadcrumbs.map((crumb, idx) => (
                <div key={crumb.path} className="flex items-center gap-1 shrink-0">
                  {idx > 0 && <span className="text-neutral-300 dark:text-neutral-700">/</span>}
                  <button
                    type="button"
                    onClick={() => onSelectPath(crumb.path)}
                    className={`px-1.5 py-0.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer whitespace-nowrap ${
                      idx === activeElement.breadcrumbs.length - 1
                        ? 'font-semibold text-neutral-900 dark:text-white'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {crumb.label}
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowShortcutsTip((v) => !v)}
                  className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium rounded border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  Atalhos
                </button>
                {showShortcutsTip && (
                  <div className="treks-glass-popover anim-dropdown-in absolute right-0 bottom-7 z-40 w-60 rounded-xl border p-3 text-[11px] space-y-1.5 shadow-lg">
                    <div className="flex items-center justify-between font-semibold text-neutral-900 dark:text-white pb-1 border-b border-neutral-200/70 dark:border-neutral-800">
                      <span>Atalhos do Estúdio</span>
                      <button
                        type="button"
                        onClick={() => setShowShortcutsTip(false)}
                        className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                    {[
                      ['V', 'Ferramenta Mover (mão)'],
                      ['W', 'Setinha / editar texto'],
                      ['S', 'Barrinha de tamanho'],
                      ['Del / Backspace', 'Excluir item'],
                      ['Ctrl + D', 'Duplicar item'],
                      ['Alt + ↑ / ↓', 'Subir / descer ordem'],
                      ['Ctrl + E', 'Editar texto na tela'],
                      ['Ctrl + Z / Y', 'Desfazer / Refazer'],
                      ['Alt + 1..5', 'Trocar aba (HTML..React)'],
                      ['Alt + T', 'Testar / Selecionar'],
                      ['Ctrl + J', 'Abrir console'],
                      ['Ctrl + B', 'Painel esquerdo'],
                      ['Esc', 'Sair do estúdio'],
                    ].map(([k, desc]) => (
                      <div key={k} className="flex items-center justify-between gap-2">
                        <span className="text-neutral-500 dark:text-neutral-400">{desc}</span>
                        <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 shrink-0">
                          {k}
                        </kbd>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <span className="font-mono text-[10px] text-neutral-400 shrink-0 hidden sm:inline">
                &lt;{activeElement.canonicalTag}&gt;
              </span>
            </div>
          </div>

          {/* Collapsible Console */}
          {showConsole && (
            <div className="h-44 shrink-0 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col">
              <div className="h-8 px-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-600 dark:text-neutral-400">
                  Console ao vivo
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClearConsole}
                    className="inline-flex items-center gap-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Limpar</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleConsole}
                    className="p-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-2 font-mono text-xs space-y-1">
                {consoleEntries.length === 0 ? (
                  <p className="text-neutral-400 py-2">Sem mensagens registradas.</p>
                ) : (
                  consoleEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className={`py-0.5 ${
                        entry.level === 'error'
                          ? 'text-red-600 dark:text-red-400'
                          : entry.level === 'warn'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      <span className="text-neutral-400 mr-2 tabular-nums">{entry.timestamp}</span>
                      {entry.message}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>

        {/* Resize Handle for Right Inspector */}
        {rightOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            onPointerDown={() => setIsDraggingRight(true)}
            className="hidden md:flex w-1 shrink-0 cursor-col-resize bg-neutral-200/70 dark:bg-neutral-800 hover:bg-blue-400 dark:hover:bg-sky-500 transition-colors"
          />
        )}

        {/* Right Inspector: All 5 Languages (HTML · CSS · JS · TS · React) */}
        {rightOpen && (
          <aside
            style={{width: `${rightWidth}px`}}
            className="shrink-0 h-full border-l border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col overflow-hidden z-20 absolute md:static inset-y-0 right-0 max-w-[92vw] shadow-xl md:shadow-none"
          >
            {/* Header showing selected item */}
            <div className="shrink-0 px-3.5 pt-3 pb-2.5 border-b border-neutral-200 dark:border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    {activeElement.friendlyLabel}
                  </div>
                  <div className="text-[11px] font-mono text-neutral-400 truncate">
                    {activeElement.isBody
                      ? 'body'
                      : `${activeElement.canonicalTag}${activeElement.id ? `#${activeElement.id}` : ''}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRightOpen(false)}
                  className="md:hidden h-7 w-7 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* 5-Language Tabs */}
              <div
                ref={langIndicator.containerRef}
                role="tablist"
                aria-label="Ferramentas por linguagem"
                className="treks-shuttle-track relative grid grid-cols-5 gap-0.5 p-0.5 rounded-lg border border-black/[0.06] dark:border-white/[0.08]"
              >
                {langIndicator.hasIndicator && (
                  <span
                    aria-hidden="true"
                    style={langIndicator.indicatorStyle}
                    className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-md"
                  />
                )}
                {LANG_TABS.map((t) => (
                  <button
                    key={t.id}
                    ref={langIndicator.registerItem(t.id)}
                    type="button"
                    role="tab"
                    aria-selected={langTab === t.id}
                    onClick={() => setLangTab(t.id)}
                    className={`treks-no-neon treks-shuttle-item relative z-10 h-7 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                      langTab === t.id
                        ? langIndicator.hasIndicator
                          ? 'text-neutral-950 dark:text-white'
                          : 'treks-shuttle-thumb text-neutral-950 dark:text-white'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(langTab === 'html' || langTab === 'css') && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    value={inspectorSearch}
                    onChange={(e) => setInspectorSearch(e.target.value)}
                    placeholder={`Filtrar ferramentas ${langTab.toUpperCase()}...`}
                    className="w-full h-7 pl-8 pr-2 text-[11px] rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400"
                  />
                </div>
              )}
            </div>

            {/* Active Language Inspector Content */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-2">
              {langTab === 'html' && (
                <HtmlInspectorTab
                  element={activeElement}
                  isCodeLocked={isCodeLocked}
                  searchQuery={inspectorSearch}
                  onApplyPatch={onApplyPatch}
                  onChangeTag={onChangeTag}
                  onStartInlineEdit={onStartInlineEdit}
                  onDuplicate={onDuplicate}
                  onMoveOrder={onMoveOrder}
                  onDelete={onDelete}
                  onOpenAdd={handleOpenAdd}
                  onConvertLinkType={onConvertLinkType}
                />
              )}

              {langTab === 'css' && (
                <CssInspectorTab
                  element={activeElement}
                  cssCode={cssCode}
                  isCodeLocked={isCodeLocked}
                  searchQuery={inspectorSearch}
                  onApplyPatch={onApplyPatch}
                  onUpdateCssCode={onUpdateCss}
                  onApplyAnimationPreset={onApplyAnimationPreset}
                  onAddResponsiveRule={onAddResponsiveRule}
                />
              )}

              {langTab === 'js' && (
                <JsInspectorTab
                  jsCode={jsCode}
                  selectedElement={activeElement}
                  isCodeLocked={isCodeLocked}
                  onUpdateJs={onUpdateJs}
                />
              )}

              {langTab === 'ts' && (
                <TsInspectorTab
                  tsCode={tsCode}
                  selectedElement={activeElement}
                  isCodeLocked={isCodeLocked}
                  onUpdateTs={onUpdateTs}
                />
              )}

              {langTab === 'react' && (
                <ReactInspectorTab
                  reactCode={reactCode}
                  isCodeLocked={isCodeLocked}
                  onUpdateReact={onUpdateReact}
                />
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
