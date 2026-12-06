import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {createPortal} from 'react-dom';
import {Check, GripHorizontal, X} from 'lucide-react';
import {
  ColorFormat,
  PALETTE_SWATCHES,
  ParsedColorMatch,
  RgbaColor,
  formatColorCode,
  hexToRgba,
  hsvToRgb,
  parseColorToken,
  rgbToHsv,
} from '../utils/colors';

interface ColorPalettePopoverProps {
  initialColor: RgbaColor;
  anchorRect: {top: number; left: number; bottom: number; right: number};
  lineColors?: ParsedColorMatch[];
  activeMatchStart?: number;
  onSelectLineColor?: (match: ParsedColorMatch) => void;
  onChangeColor: (colorCode: string, rgba: RgbaColor) => void;
  onClose: () => void;
}

const VIEWPORT_PADDING = 12;
const DEFAULT_WIDTH = 288;

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

function computeAnchoredPosition(
  anchorRect: {top: number; left: number; bottom: number; right: number},
  popoverWidth: number,
  popoverHeight: number
): {top: number; left: number} {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

  const maxLeft = Math.max(VIEWPORT_PADDING, vw - popoverWidth - VIEWPORT_PADDING);
  const maxTop = Math.max(VIEWPORT_PADDING, vh - popoverHeight - VIEWPORT_PADDING);

  let left = anchorRect.left;
  if (left + popoverWidth > vw - VIEWPORT_PADDING) {
    left = anchorRect.right - popoverWidth;
  }
  left = clamp(left, VIEWPORT_PADDING, maxLeft);

  let top = anchorRect.bottom + 8;
  if (top + popoverHeight > vh - VIEWPORT_PADDING) {
    const aboveTop = anchorRect.top - popoverHeight - 8;
    if (aboveTop >= VIEWPORT_PADDING) {
      top = aboveTop;
    } else {
      top = clamp(anchorRect.top - popoverHeight * 0.5, VIEWPORT_PADDING, maxTop);
    }
  }
  top = clamp(top, VIEWPORT_PADDING, maxTop);

  return {top: Math.round(top), left: Math.round(left)};
}

export function ColorPalettePopover({
  initialColor,
  anchorRect,
  lineColors,
  activeMatchStart,
  onSelectLineColor,
  onChangeColor,
  onClose,
}: ColorPalettePopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const svBoxRef = useRef<HTMLDivElement>(null);
  const hasDraggedRef = useRef(false);
  const lastAnchorKeyRef = useRef(
    `${anchorRect.top}:${anchorRect.left}:${anchorRect.bottom}:${anchorRect.right}`
  );
  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originLeft: number;
    originTop: number;
    width: number;
    height: number;
  } | null>(null);

  const initialHsv = useMemo(
    () => rgbToHsv(initialColor.r, initialColor.g, initialColor.b),
    [initialColor.r, initialColor.g, initialColor.b]
  );

  const [hue, setHue] = useState(initialHsv.h);
  const [sat, setSat] = useState(initialHsv.s);
  const [val, setVal] = useState(initialHsv.v);
  const [alpha, setAlpha] = useState(initialColor.a);
  const [format, setFormat] = useState<ColorFormat>('hex');
  const [hexDraft, setHexDraft] = useState(() => formatColorCode(initialColor, 'hex'));
  const [isDragging, setIsDragging] = useState(false);

  const [position, setPosition] = useState<{top: number; left: number}>(() =>
    computeAnchoredPosition(anchorRect, DEFAULT_WIDTH, 450)
  );
  const positionRef = useRef(position);
  positionRef.current = position;

  const anchorKey = `${anchorRect.top}:${anchorRect.left}:${anchorRect.bottom}:${anchorRect.right}`;

  // Sync internal HSV when switching between multiple colors on the same line
  useEffect(() => {
    const nextHsv = rgbToHsv(initialColor.r, initialColor.g, initialColor.b);
    setHue(nextHsv.h);
    setSat(nextHsv.s);
    setVal(nextHsv.v);
    setAlpha(initialColor.a);
    setHexDraft(formatColorCode(initialColor, format));
  }, [activeMatchStart]);

  const clampCurrentPositionToViewport = useCallback(
    (forceAnchorReposition = false) => {
      const el = popoverRef.current;
      if (!el || typeof window === 'undefined') return;
      const rect = el.getBoundingClientRect();
      const width = rect.width || DEFAULT_WIDTH;
      const height = rect.height || 450;

      if (forceAnchorReposition || !hasDraggedRef.current) {
        const anchored = computeAnchoredPosition(anchorRect, width, height);
        setPosition((prev) =>
          prev.top === anchored.top && prev.left === anchored.left ? prev : anchored
        );
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxLeft = Math.max(VIEWPORT_PADDING, vw - width - VIEWPORT_PADDING);
      const maxTop = Math.max(VIEWPORT_PADDING, vh - height - VIEWPORT_PADDING);
      setPosition((prev) => {
        const nextLeft = Math.round(clamp(prev.left, VIEWPORT_PADDING, maxLeft));
        const nextTop = Math.round(clamp(prev.top, VIEWPORT_PADDING, maxTop));
        return prev.left === nextLeft && prev.top === nextTop
          ? prev
          : {left: nextLeft, top: nextTop};
      });
    },
    [anchorRect]
  );

  // Measure real popover dimensions on mount and whenever anchorRect changes
  useLayoutEffect(() => {
    const anchorChanged = lastAnchorKeyRef.current !== anchorKey;
    if (anchorChanged) {
      lastAnchorKeyRef.current = anchorKey;
      hasDraggedRef.current = false;
    }
    clampCurrentPositionToViewport(anchorChanged);
  }, [anchorKey, clampCurrentPositionToViewport, lineColors?.length]);

  // Keep palette strictly inside viewport if content resizes or browser window resizes
  useEffect(() => {
    const el = popoverRef.current;
    const handleResize = () => clampCurrentPositionToViewport(false);
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (!dragSessionRef.current) {
          clampCurrentPositionToViewport(false);
        }
      });
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [clampCurrentPositionToViewport]);

  const currentRgba: RgbaColor = useMemo(() => {
    const {r, g, b} = hsvToRgb(hue, sat, val);
    return {r, g, b, a: alpha};
  }, [hue, sat, val, alpha]);

  const formattedCode = useMemo(
    () => formatColorCode(currentRgba, format),
    [currentRgba, format]
  );

  useEffect(() => {
    setHexDraft(formattedCode);
  }, [formattedCode]);

  // Close on Escape or outside pointerdown
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onClose]);

  // Handle dragging the movable palette across the viewport
  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (event: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      event.preventDefault();

      const dx = event.clientX - session.startX;
      const dy = event.clientY - session.startY;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxLeft = Math.max(VIEWPORT_PADDING, vw - session.width - VIEWPORT_PADDING);
      const maxTop = Math.max(VIEWPORT_PADDING, vh - session.height - VIEWPORT_PADDING);

      setPosition({
        left: Math.round(clamp(session.originLeft + dx, VIEWPORT_PADDING, maxLeft)),
        top: Math.round(clamp(session.originTop + dy, VIEWPORT_PADDING, maxTop)),
      });
    };

    const stopDragging = (event: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      dragSessionRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
    };
  }, [isDragging]);

  const handleHeaderPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button, input, a')) return;
    const el = popoverRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    hasDraggedRef.current = true;
    dragSessionRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originLeft: positionRef.current.left,
      originTop: positionRef.current.top,
      width: rect.width || DEFAULT_WIDTH,
      height: rect.height || 450,
    };
    setIsDragging(true);
  };

  const emitColor = (
    nextH: number,
    nextS: number,
    nextV: number,
    nextA: number,
    nextFmt = format
  ) => {
    const rgb = hsvToRgb(nextH, nextS, nextV);
    const rgba: RgbaColor = {...rgb, a: nextA};
    onChangeColor(formatColorCode(rgba, nextFmt), rgba);
  };

  const handleSvPointer = (clientX: number, clientY: number) => {
    const box = svBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const xRatio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const yRatio = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    const nextS = Math.round(xRatio * 100);
    const nextV = Math.round((1 - yRatio) * 100);
    setSat(nextS);
    setVal(nextV);
    emitColor(hue, nextS, nextV, alpha);
  };

  const handleSwatchClick = (hex: string) => {
    const parsed = hexToRgba(hex);
    if (!parsed) return;
    const hsv = rgbToHsv(parsed.r, parsed.g, parsed.b);
    if (hsv.s > 0) setHue(hsv.h);
    setSat(hsv.s);
    setVal(hsv.v);
    setAlpha(1);
    onChangeColor(formatColorCode(parsed, format), parsed);
  };

  const handleManualInput = (rawValue: string) => {
    setHexDraft(rawValue);
    const trimmed = rawValue.trim();
    const normalized = /^[0-9a-fA-F]{3,4}$|^[0-9a-fA-F]{6}$|^[0-9a-fA-F]{8}$/.test(trimmed)
      ? `#${trimmed}`
      : trimmed;
    const parsed = parseColorToken(normalized);
    if (parsed) {
      const hsv = rgbToHsv(parsed.r, parsed.g, parsed.b);
      if (hsv.s > 0) setHue(hsv.h);
      setSat(hsv.s);
      setVal(hsv.v);
      setAlpha(parsed.a);
      onChangeColor(normalized.startsWith('#') ? normalized.toLowerCase() : normalized, parsed);
    }
  };

  const handleFormatChange = (nextFmt: ColorFormat) => {
    setFormat(nextFmt);
    emitColor(hue, sat, val, alpha, nextFmt);
  };

  const previewRgbaCss =
    currentRgba.a < 1
      ? `rgba(${currentRgba.r}, ${currentRgba.g}, ${currentRgba.b}, ${currentRgba.a})`
      : `rgb(${currentRgba.r}, ${currentRgba.g}, ${currentRgba.b})`;

  const hueBg = `hsl(${hue}, 100%, 50%)`;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const clampedWidth = Math.min(DEFAULT_WIDTH, Math.max(240, vw - VIEWPORT_PADDING * 2));

  const popoverNode = (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Paleta de cores"
      style={{
        top: position.top,
        left: position.left,
        width: clampedWidth,
        maxHeight: 'calc(100dvh - 24px)',
      }}
      className={`anim-dropdown-in origin-top-left fixed z-[70] overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-3.5 text-neutral-900 dark:text-neutral-100 select-none ${
        isDragging ? 'shadow-2xl ring-1 ring-blue-500/40 dark:ring-sky-400/40' : 'shadow-xl'
      }`}
    >
      {/* Draggable header bar */}
      <div
        onPointerDown={handleHeaderPointerDown}
        data-tooltip="Arraste para mover a paleta de cores"
        className={`flex items-center justify-between gap-2 mb-3 pb-2 -mx-1 px-1 rounded-lg border-b border-neutral-100 dark:border-neutral-900 touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-7 h-7 rounded-md border border-neutral-300 dark:border-neutral-700 shrink-0 overflow-hidden"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #e5e5e5 25%, transparent 25%), linear-gradient(-45deg, #e5e5e5 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e5e5 75%), linear-gradient(-45deg, transparent 75%, #e5e5e5 75%)',
              backgroundSize: '8px 8px',
              backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
            }}
          >
            <div className="w-full h-full" style={{backgroundColor: previewRgbaCss}} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold leading-tight">Paleta de cores</p>
              <GripHorizontal
                className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 truncate">
              {formattedCode}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          data-tooltip="Fechar paleta de cores"
          aria-label="Fechar paleta de cores"
          className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-90 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {lineColors && lineColors.length > 1 && onSelectLineColor && (
        <div className="mb-3 pb-2.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0">
            Cores na linha:
          </span>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {lineColors.map((item) => {
              const isSelected = item.start === activeMatchStart;
              return (
                <button
                  key={`${item.start}-${item.raw}`}
                  type="button"
                  onClick={() => onSelectLineColor(item)}
                  aria-label={`Editar cor ${item.raw}`}
                  className={`w-5 h-5 rounded border transition-all duration-150 active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-neutral-900 dark:ring-neutral-100 scale-110 border-white dark:border-neutral-900'
                      : 'border-neutral-300 dark:border-neutral-700 hover:scale-105'
                  }`}
                  style={
                    item.isPending
                      ? {
                          backgroundImage:
                            'linear-gradient(45deg, #d4d4d4 25%, transparent 25%), linear-gradient(-45deg, #d4d4d4 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d4d4d4 75%), linear-gradient(-45deg, transparent 75%, #d4d4d4 75%)',
                          backgroundSize: '6px 6px',
                          backgroundPosition: '0 0, 0 3px, 3px -3px, -3px 0',
                        }
                      : {backgroundColor: item.rgbaCss}
                  }
                />
              );
            })}
          </div>
        </div>
      )}

      {/* 2D Saturation / Brightness picker */}
      <div
        ref={svBoxRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          handleSvPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pointerType === 'touch') {
            handleSvPointer(e.clientX, e.clientY);
          }
        }}
        style={{backgroundColor: hueBg}}
        className="relative h-32 w-full rounded-lg overflow-hidden cursor-crosshair touch-none border border-black/10 dark:border-white/10 mb-3"
      >
        <div
          className="absolute inset-0"
          style={{background: 'linear-gradient(to right, #ffffff, transparent)'}}
        />
        <div
          className="absolute inset-0"
          style={{background: 'linear-gradient(to top, #000000, transparent)'}}
        />
        <div
          style={{
            left: `${sat}%`,
            top: `${100 - val}%`,
            backgroundColor: previewRgbaCss,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm pointer-events-none"
        />
      </div>

      {/* Hue & Alpha sliders */}
      <div className="space-y-2 mb-3">
        <label className="block">
          <span className="sr-only">Matiz</span>
          <input
            type="range"
            min={0}
            max={359}
            value={hue}
            onChange={(e) => {
              const nextHue = Number(e.target.value);
              setHue(nextHue);
              emitColor(nextHue, sat, val, alpha);
            }}
            data-tooltip="Ajustar matiz da cor"
            style={{
              background:
                'linear-gradient(to right, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)',
            }}
            className="w-full h-2.5 rounded-full appearance-none cursor-pointer accent-neutral-900 dark:accent-white"
          />
        </label>

        <label className="flex items-center gap-2">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 w-14 shrink-0">
            Opacidade
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(alpha * 100)}
            onChange={(e) => {
              const nextAlpha = Math.round(Number(e.target.value)) / 100;
              setAlpha(nextAlpha);
              emitColor(hue, sat, val, nextAlpha);
            }}
            data-tooltip="Ajustar opacidade da cor"
            className="flex-1 h-1.5 rounded-full appearance-none bg-neutral-200 dark:bg-neutral-800 cursor-pointer accent-neutral-900 dark:accent-neutral-100"
          />
          <span className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400 w-8 text-right">
            {Math.round(alpha * 100)}%
          </span>
        </label>
      </div>

      {/* Curated Swatches Grid */}
      <div className="grid grid-cols-8 gap-1.5 mb-3">
        {PALETTE_SWATCHES.map((swatchHex) => {
          const isCurrent =
            formatColorCode(currentRgba, 'hex').toLowerCase() === swatchHex.toLowerCase();
          return (
            <button
              key={swatchHex}
              type="button"
              onClick={() => handleSwatchClick(swatchHex)}
              aria-label={`Escolher cor ${swatchHex}`}
              style={{backgroundColor: swatchHex}}
              className={`aspect-square w-full rounded-[4px] border transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-90 cursor-pointer flex items-center justify-center ${
                isCurrent
                  ? 'ring-2 ring-neutral-900 dark:ring-neutral-100 border-white dark:border-neutral-900 scale-105'
                  : 'border-black/15 dark:border-white/15 hover:scale-110'
              }`}
            >
              {isCurrent && (
                <Check
                  className={`anim-pop-in w-3 h-3 ${
                    swatchHex === '#ffffff' ||
                    swatchHex === '#f4f4f5' ||
                    swatchHex === '#fee2e2' ||
                    swatchHex === '#ffedd5' ||
                    swatchHex === '#dcfce7' ||
                    swatchHex === '#e0f2fe' ||
                    swatchHex === '#e0e7ff'
                      ? 'text-neutral-900'
                      : 'text-white'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Format switch + code input */}
      <div className="flex items-center gap-1.5 pt-2.5 border-t border-neutral-100 dark:border-neutral-800">
        <div className="flex items-center p-0.5 rounded-md bg-neutral-100 dark:bg-neutral-900 shrink-0">
          {(['hex', 'rgb', 'hsl'] as ColorFormat[]).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => handleFormatChange(fmt)}
              data-tooltip={`Formato ${fmt.toUpperCase()}`}
              className={`px-1.5 py-1 text-[10px] font-semibold uppercase rounded transition-all duration-150 active:scale-95 cursor-pointer ${
                format === fmt
                  ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={hexDraft}
          onChange={(e) => handleManualInput(e.target.value)}
          data-tooltip="Código da cor"
          aria-label="Código da cor"
          spellCheck={false}
          className="flex-1 min-w-0 px-2 py-1 text-xs font-mono rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
        />
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(popoverNode, document.body);
}
