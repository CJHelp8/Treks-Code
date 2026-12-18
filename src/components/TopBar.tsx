import {useEffect, useRef, useState} from 'react';
import {
  ArrowLeftRight,
  Code2,
  GripHorizontal,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  RippleButton,
  RippleButtonRipples,
} from '@animate-ui/react/primitives/buttons/ripple';
import {ExportMenuButton} from './ExportMenuButton';
import {MagneticButton, MagneticCluster} from './MagneticButtons';
import {SlidingSegmented} from './SlidingSegmented';

export interface WorkspaceDimensions {
  topBarHeight: number;
  toolbarHeight: number;
  previewSide: 'left' | 'right';
}

export const DEFAULT_WORKSPACE_DIMENSIONS: WorkspaceDimensions = {
  topBarHeight: 56,
  toolbarHeight: 48,
  previewSide: 'right',
};

interface TopBarProps {
  runShortcutLabel?: string;
  exportShortcutLabel?: string;
  canExport?: boolean;
  dimensions: WorkspaceDimensions;
  splitPercent: number;
  onChangeDimensions: (patch: Partial<WorkspaceDimensions>) => void;
  onChangeSplitPercent: (value: number) => void;
  onResetDimensions: () => void;
  onOpenTerms: () => void;
  onExportHtml: () => void;
  onExportZip: () => void;
  onRun: () => void;
}

export function TopBar({
  runShortcutLabel = 'Ctrl + Enter',
  exportShortcutLabel,
  canExport = true,
  dimensions,
  splitPercent,
  onChangeDimensions,
  onChangeSplitPercent,
  onResetDimensions,
  onOpenTerms,
  onExportHtml,
  onExportZip,
  onRun,
}: TopBarProps) {
  const [isDimsOpen, setIsDimsOpen] = useState(false);
  const [isDraggingHeight, setIsDraggingHeight] = useState(false);
  const dragStartRef = useRef<{y: number; startH: number} | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const height = Math.min(84, Math.max(38, Math.round(dimensions.topBarHeight)));
  const isCompact = height <= 46;
  const isLarge = height >= 66;
  const iconBoxSize = Math.round(Math.min(34, Math.max(22, height * 0.5)));
  const brandFontSize = Math.round(Math.min(22, Math.max(13, height * 0.32)));

  useEffect(() => {
    if (!isDraggingHeight) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';

    const handleMove = (e: PointerEvent) => {
      const start = dragStartRef.current;
      if (!start) return;
      const next = Math.min(84, Math.max(38, Math.round(start.startH + (e.clientY - start.y))));
      onChangeDimensions({topBarHeight: next});
    };
    const handleUp = () => {
      dragStartRef.current = null;
      setIsDraggingHeight(false);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [isDraggingHeight, onChangeDimensions]);

  useEffect(() => {
    if (!isDimsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsDimsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDimsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isDimsOpen]);

  const startHeightDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    dragStartRef.current = {y: e.clientY, startH: height};
    setIsDraggingHeight(true);
  };

  return (
    <header
      style={{height: `${height}px`}}
      className="relative shrink-0 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-4 lg:px-6 flex items-center justify-between gap-3 transition-colors duration-200 select-none z-30"
    >
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <MagneticButton
          onClick={onOpenTerms}
          showGlassSheen={false}
          magneticScale={1.03}
          magneticLift={1.5}
          aria-label="Treks Code — Termos de uso, segurança e privacidade"
          data-tooltip="Termos e segurança"
          style={{fontSize: `${brandFontSize}px`}}
          className="inline-flex items-center gap-2 font-bold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 rounded-md"
        >
          <span
            style={{width: `${iconBoxSize}px`, height: `${iconBoxSize}px`}}
            className="rounded-lg bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 inline-flex items-center justify-center shrink-0 transition-[width,height] duration-100"
          >
            <Code2
              style={{
                width: `${Math.round(iconBoxSize * 0.57)}px`,
                height: `${Math.round(iconBoxSize * 0.57)}px`,
              }}
              aria-hidden="true"
            />
          </span>
          <span>Treks Code</span>
        </MagneticButton>

        {/* Corner grip near Treks Code to drag height up/down */}
        <button
          type="button"
          onPointerDown={startHeightDrag}
          onDoubleClick={() => onChangeDimensions({topBarHeight: DEFAULT_WORKSPACE_DIMENSIONS.topBarHeight})}
          data-tooltip="Arraste para diminuir ou aumentar o topo (duplo clique restaura)"
          aria-label="Arrastar para ajustar altura do topo"
          className={`hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-md cursor-ns-resize touch-none transition-colors ${
            isDraggingHeight
              ? 'bg-blue-50 text-blue-600 dark:bg-sky-950/60 dark:text-sky-300'
              : 'text-neutral-300 dark:text-neutral-700 hover:text-neutral-600 dark:hover:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
          }`}
        >
          <GripHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <MagneticCluster
        className="flex items-center gap-2 shrink-0 overflow-visible"
        distance={90}
        maxScale={1.06}
        lift={2}
      >
        {/* Editable workspace dimensions popover */}
        <div ref={popoverRef} className="relative">
          <MagneticButton
            onClick={() => setIsDimsOpen((prev) => !prev)}
            showGlassSheen={false}
            magneticScale={1.04}
            magneticLift={1.5}
            aria-label="Ajustar dimensões da tela"
            aria-expanded={isDimsOpen}
            data-tooltip="Ajustar dimensões da tela"
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              isCompact ? 'h-7' : isLarge ? 'h-9' : 'h-8'
            } ${
              isDimsOpen
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-sky-400 dark:bg-sky-950/40 dark:text-sky-300'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Dimensões</span>
          </MagneticButton>

          {isDimsOpen && (
            <div className="treks-glass-popover anim-dropdown-in absolute right-0 top-full mt-2 z-50 w-72 rounded-xl border p-3.5 shadow-xl space-y-3.5 text-xs">
              <div className="flex items-center justify-between border-b border-neutral-200/70 dark:border-neutral-800 pb-2">
                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                  Dimensões do editor
                </span>
                <button
                  type="button"
                  onClick={() => setIsDimsOpen(false)}
                  aria-label="Fechar dimensões"
                  className="p-0.5 rounded text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    Topo (Treks Code)
                  </span>
                  <span className="font-mono text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {height}px
                  </span>
                </div>
                <input
                  type="range"
                  min={38}
                  max={84}
                  value={height}
                  onChange={(e) => onChangeDimensions({topBarHeight: Number(e.target.value)})}
                  className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    Barra de ações
                  </span>
                  <span className="font-mono text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {dimensions.toolbarHeight}px
                  </span>
                </div>
                <input
                  type="range"
                  min={36}
                  max={68}
                  value={dimensions.toolbarHeight}
                  onChange={(e) => onChangeDimensions({toolbarHeight: Number(e.target.value)})}
                  className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    Tamanho do código / tela
                  </span>
                  <span className="font-mono text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {Math.round(splitPercent)}% / {Math.round(100 - splitPercent)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={80}
                  value={Math.round(splitPercent)}
                  onChange={(e) => onChangeSplitPercent(Number(e.target.value))}
                  className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer"
                />
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-400">
                  <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                  <span>Lado da visualização</span>
                </div>
                <SlidingSegmented<'left' | 'right'>
                  role="radiogroup"
                  ariaLabel="Lado da visualização"
                  layout="grid"
                  size="sm"
                  value={dimensions.previewSide}
                  onChange={(previewSide) => onChangeDimensions({previewSide})}
                  items={[
                    {id: 'left', label: 'Esquerda'},
                    {id: 'right', label: 'Direita'},
                  ]}
                />
              </div>

              <button
                type="button"
                onClick={() => onResetDimensions()}
                className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Restaurar padrão</span>
              </button>
            </div>
          )}
        </div>

        {canExport && (
          <ExportMenuButton
            exportShortcutLabel={exportShortcutLabel}
            onExportHtml={onExportHtml}
            onExportZip={onExportZip}
          />
        )}

        <RippleButton
          type="button"
          hoverScale={1.03}
          tapScale={0.96}
          onClick={onRun}
          data-tooltip={`Executar (${runShortcutLabel})`}
          aria-label={`Executar (${runShortcutLabel})`}
          className={`treks-mag-sheen inline-flex items-center justify-center gap-2 px-4 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600 dark:focus-visible:ring-sky-400 ${
            isCompact ? 'h-7' : isLarge ? 'h-10' : 'h-9'
          }`}
        >
          <RippleButtonRipples color="rgba(255, 255, 255, 0.34)" />
          <Play className="relative z-10 w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
          <span className="relative z-10">Executar</span>
        </RippleButton>
      </MagneticCluster>

      {/* Subtle full-width bottom resize edge for the header */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Redimensionar altura da barra superior"
        onPointerDown={startHeightDrag}
        onDoubleClick={() => onChangeDimensions({topBarHeight: DEFAULT_WORKSPACE_DIMENSIONS.topBarHeight})}
        className={`absolute inset-x-0 -bottom-1 h-2 z-40 cursor-row-resize touch-none group flex items-center justify-center ${
          isDraggingHeight ? '' : ''
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-0.5 rounded-full transition-all duration-150 ${
            isDraggingHeight
              ? 'w-24 bg-blue-500 dark:bg-sky-400'
              : 'w-12 bg-transparent group-hover:bg-blue-400/80 dark:group-hover:bg-sky-400/80'
          }`}
        />
      </div>

      {isDraggingHeight && (
        <span className="treks-glass-popover pointer-events-none fixed top-2 left-1/2 -translate-x-1/2 z-[100] px-2.5 py-0.5 rounded-lg border text-[11px] font-mono font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums shadow">
          Topo {height}px
        </span>
      )}
    </header>
  );
}
