import {useState} from 'react';
import {
  Box,
  Columns2,
  ExternalLink,
  Heading2,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  List,
  Minus,
  MousePointerClick,
  Plus,
  Tag,
  TextCursorInput,
  Type,
  X,
} from 'lucide-react';
import {
  VISUAL_INSERT_PRESETS,
  VisualElementSnapshot,
  VisualInsertPresetId,
} from '../utils/visualEdit';
import {useSlidingIndicator} from '../utils/useSlidingIndicator';

interface VisualCreateSheetProps {
  selectedElement: VisualElementSnapshot | null;
  initialMode?: 'inside' | 'after';
  isCodeLocked: boolean;
  sideLayout?: boolean;
  sideWidth?: number;
  onInsert: (
    presetId: VisualInsertPresetId,
    targetPath: string,
    mode: 'inside' | 'after'
  ) => void;
  onClose: () => void;
}

const PRESET_ICONS: Record<VisualInsertPresetId, typeof Box> = {
  'button-link': ExternalLink,
  box: Box,
  card: LayoutTemplate,
  row: Columns2,
  heading: Heading2,
  paragraph: Type,
  button: MousePointerClick,
  link: Link2,
  image: ImageIcon,
  input: TextCursorInput,
  badge: Tag,
  list: List,
  divider: Minus,
};

export function VisualCreateSheet({
  selectedElement,
  initialMode = 'inside',
  isCodeLocked,
  sideLayout = false,
  sideWidth = 320,
  onInsert,
  onClose,
}: VisualCreateSheetProps) {
  const canInsertInsideSelected = Boolean(
    selectedElement && !selectedElement.isBody && selectedElement.isContainer
  );
  const canInsertAfterSelected = Boolean(selectedElement && !selectedElement.isBody);

  const [insertMode, setInsertMode] = useState<'inside' | 'after'>(() =>
    canInsertInsideSelected ? initialMode : 'after'
  );

  const effectiveTargetPath =
    selectedElement && !selectedElement.isBody ? selectedElement.path : 'body';
  const effectiveMode: 'inside' | 'after' =
    effectiveTargetPath === 'body'
      ? 'inside'
      : insertMode === 'inside' && canInsertInsideSelected
      ? 'inside'
      : 'after';
  const modeIndicator = useSlidingIndicator<'inside' | 'after'>(effectiveMode);

  const headingLabel =
    effectiveTargetPath === 'body'
      ? 'Adicionar na página'
      : effectiveMode === 'inside'
      ? `Colocar dentro de ${selectedElement?.friendlyLabel ?? 'bloco'}`
      : `Colocar abaixo de ${selectedElement?.friendlyLabel ?? 'item'}`;

  return (
    <div
      aria-label="Adicionar elementos na página"
      style={sideLayout ? {width: `${sideWidth}px`} : undefined}
      className={`anim-content-in treks-glass-surface shrink-0 flex flex-col overflow-hidden ${
        sideLayout
          ? 'h-full border-l'
          : 'h-[46dvh] min-h-[275px] max-h-[350px] w-full border-t'
      }`}
    >
      <div className="@container flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Sheet Header */}
        <div className="treks-glass-subtle min-h-11 shrink-0 px-3.5 py-2 border-b flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-md bg-blue-600/10 dark:bg-sky-500/15 text-blue-600 dark:text-sky-400 inline-flex items-center justify-center shrink-0">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
              {headingLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar opções de adicionar"
            className="h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Placement choice when a non-body container is selected */}
        {canInsertInsideSelected && canInsertAfterSelected && (
          <div className="shrink-0 px-3.5 py-2 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 shrink-0">
              Onde colocar:
            </span>
            <div
              ref={modeIndicator.containerRef}
              role="radiogroup"
              aria-label="Onde colocar elemento"
              className="treks-shuttle-track relative grid grid-cols-2 gap-1 p-1 rounded-lg border border-black/[0.06] dark:border-white/[0.08] flex-1 max-w-xs"
            >
              {modeIndicator.hasIndicator && (
                <span
                  aria-hidden="true"
                  style={modeIndicator.indicatorStyle}
                  className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-md"
                />
              )}
              <button
                ref={modeIndicator.registerItem('inside')}
                type="button"
                role="radio"
                aria-checked={effectiveMode === 'inside'}
                onClick={() => setInsertMode('inside')}
                className={`treks-no-neon treks-shuttle-item relative z-10 h-7 px-2 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap border ${
                  effectiveMode === 'inside'
                    ? modeIndicator.hasIndicator
                      ? 'border-transparent text-neutral-950 dark:text-white'
                      : 'treks-shuttle-thumb text-neutral-950 dark:text-white border-black/[0.08] dark:border-white/15'
                    : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                Dentro
              </button>
              <button
                ref={modeIndicator.registerItem('after')}
                type="button"
                role="radio"
                aria-checked={effectiveMode === 'after'}
                onClick={() => setInsertMode('after')}
                className={`treks-no-neon treks-shuttle-item relative z-10 h-7 px-2 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap border ${
                  effectiveMode === 'after'
                    ? modeIndicator.hasIndicator
                      ? 'border-transparent text-neutral-950 dark:text-white'
                      : 'treks-shuttle-thumb text-neutral-950 dark:text-white border-black/[0.08] dark:border-white/15'
                    : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                Abaixo
              </button>
            </div>
          </div>
        )}

        {/* Preset Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3">
          <div className="grid grid-cols-1 @[310px]:grid-cols-2 @[520px]:grid-cols-3 gap-2">
            {VISUAL_INSERT_PRESETS.map((preset) => {
              const Icon = PRESET_ICONS[preset.id];
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isCodeLocked}
                  onClick={() =>
                    onInsert(preset.id, effectiveTargetPath, effectiveMode)
                  }
                  className="flex items-start gap-2.5 p-2.5 min-h-[54px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/60 hover:bg-blue-50/70 dark:hover:bg-sky-950/35 hover:border-blue-300 dark:hover:border-sky-800 text-left transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50"
                >
                  <span className="w-8 h-8 rounded-lg bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 text-blue-600 dark:text-sky-400 inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-tight">
                      {preset.label}
                    </span>
                    <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug mt-0.5 line-clamp-2">
                      {preset.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
