import React, {useCallback, useEffect, useId, useMemo, useRef, useState} from 'react';
import {
  AnimatePresence,
  MotionValue,
  SpringOptions,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  LanguageTab,
  ScottCursorSettings,
  UserCursorEffect,
  UserCursorSettings,
} from '../types/snippet';

export const USER_CURSOR_COLOR_PRESETS = [
  {label: 'Azul Treks', hex: '#2563eb'},
  {label: 'Violeta', hex: '#7c3aed'},
  {label: 'Esmeralda', hex: '#059669'},
  {label: 'Rosa', hex: '#e11d48'},
  {label: 'Âmbar', hex: '#d97706'},
  {label: 'Ciano', hex: '#0891b2'},
  {label: 'Grafite', hex: '#171717'},
] as const;

export const USER_CURSOR_NAME_PRESETS = ['Você', 'Dev', 'Designer', 'Treks'] as const;

export const SCOTT_CURSOR_NAME_PRESETS = [
  'Scott',
  'Agente Scott',
  'Treks AI',
  'Dev AI',
] as const;

export const USER_CURSOR_MOTION_PRESETS = [
  {
    id: 'natural',
    label: 'Natural',
    speed: 62,
    smoothing: 48,
    tiltStrength: 10,
    pressScale: 0.86,
  },
  {
    id: 'smooth',
    label: 'Ultra suave',
    speed: 38,
    smoothing: 84,
    tiltStrength: 14,
    pressScale: 0.88,
  },
  {
    id: 'snappy',
    label: 'Rápido',
    speed: 95,
    smoothing: 14,
    tiltStrength: 5,
    pressScale: 0.92,
  },
  {
    id: 'bouncy',
    label: 'Elástico',
    speed: 78,
    smoothing: 26,
    tiltStrength: 18,
    pressScale: 0.76,
  },
] as const;

export const USER_CURSOR_EFFECT_OPTIONS: Array<{
  id: UserCursorEffect;
  label: string;
  description: string;
}> = [
  {id: 'none', label: 'Limpo', description: 'Sem efeitos extras'},
  {id: 'tilt', label: 'Balanço', description: 'Inclina etiqueta ao mover'},
  {id: 'trail', label: 'Rastro', description: 'Silhueta fluida atrás'},
  {id: 'magnetic-glow', label: 'Halo e clique', description: 'Brilho suave + onda'},
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function computeCursorSprings(
  speed: number,
  smoothing: number,
  reduceMotion: boolean
): {
  arrow: SpringOptions;
  label: SpringOptions;
  trail1: SpringOptions;
  trail2: SpringOptions;
  trail3: SpringOptions;
} {
  if (reduceMotion) {
    const instant: SpringOptions = {stiffness: 2000, damping: 140, mass: 0.2};
    return {
      arrow: instant,
      label: instant,
      trail1: instant,
      trail2: instant,
      trail3: instant,
    };
  }

  const speedNorm = clamp(speed, 0, 100) / 100;
  const smoothNorm = clamp(smoothing, 0, 100) / 100;

  const stiffness = 110 + speedNorm * 820;
  const mass = 0.22 + smoothNorm * 1.15;
  const dampingRatio = 0.76 + smoothNorm * 0.64;
  const damping = 2 * Math.sqrt(stiffness * mass) * dampingRatio;

  const arrow: SpringOptions = {stiffness, damping, mass};
  const label: SpringOptions = {
    stiffness: Math.max(65, stiffness * 0.56),
    damping: Math.max(12, damping * 0.74),
    mass: mass * 1.18,
  };
  const trail1: SpringOptions = {
    stiffness: Math.max(70, stiffness * 0.64),
    damping: Math.max(14, damping * 0.88),
    mass: mass * 1.12,
  };
  const trail2: SpringOptions = {
    stiffness: Math.max(50, stiffness * 0.44),
    damping: Math.max(12, damping * 0.8),
    mass: mass * 1.28,
  };
  const trail3: SpringOptions = {
    stiffness: Math.max(36, stiffness * 0.3),
    damping: Math.max(10, damping * 0.72),
    mass: mass * 1.45,
  };

  return {arrow, label, trail1, trail2, trail3};
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if ([r, g, b].some(Number.isNaN)) return null;
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return null;
    return [r, g, b];
  }
  return null;
}

function hexToRgba(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return `rgba(37, 99, 235, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function shiftHexColor(hex: string, amount: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const [r, g, b] = rgb.map((ch) =>
    amount >= 0
      ? clampByte(ch + (255 - ch) * (amount / 100))
      : clampByte(ch * (1 + amount / 100))
  );
  return `rgb(${r}, ${g}, ${b})`;
}

export function getCursorTextColor(hex: string): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return '#ffffff';
  const [r, g, b] = rgb;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.64 ? '#0a0a0a' : '#ffffff';
}

export function resolveCursorLabel(
  settings: UserCursorSettings,
  profileName: string
): string {
  if (settings.nameMode === 'hidden') return '';
  if (settings.nameMode === 'profile') {
    const trimmedProfile = profileName.trim();
    if (trimmedProfile) return trimmedProfile.slice(0, 24);
  }
  const trimmedCustom = settings.customName.trim();
  return (trimmedCustom || 'Você').slice(0, 24);
}

function useIsCoarsePointer(): boolean {
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(pointer: coarse)');
    const sync = () => setIsTouchDevice(Boolean(mql.matches));
    sync();
    if (mql.addEventListener) {
      mql.addEventListener('change', sync);
      return () => mql.removeEventListener('change', sync);
    }
    const legacy = mql as MediaQueryList & {
      addListener?: (l: (e: MediaQueryListEvent) => void) => void;
      removeListener?: (l: (e: MediaQueryListEvent) => void) => void;
    };
    legacy.addListener?.(sync);
    return () => legacy.removeListener?.(sync);
  }, []);

  return isTouchDevice;
}

export type CursorVariant =
  | 'default'
  | 'col-resize'
  | 'grab'
  | 'grabbing'
  | 'text';

function normalizeCursorVariant(raw: unknown): CursorVariant {
  if (
    raw === 'col-resize' ||
    raw === 'grab' ||
    raw === 'grabbing' ||
    raw === 'text'
  ) {
    return raw;
  }
  return 'default';
}

function getCursorPalette(color: string) {
  const isLightFill = getCursorTextColor(color) === '#0a0a0a';
  return {
    isLightFill,
    outlineColor: isLightFill
      ? 'rgba(15, 23, 42, 0.74)'
      : 'rgba(255, 255, 255, 0.96)',
    topStop: shiftHexColor(color, isLightFill ? 8 : 22),
    bottomStop: shiftHexColor(color, isLightFill ? -12 : -22),
    sheenStroke: isLightFill
      ? 'rgba(255, 255, 255, 0.58)'
      : 'rgba(255, 255, 255, 0.34)',
  };
}

const CURSOR_DROP_SHADOW =
  'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.22)) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.14))';

function CursorArrowSvg({
  color,
  size,
  ghost = false,
}: {
  color: string;
  size: number;
  ghost?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `treks-cursor-grad-${uid}`;
  const palette = getCursorPalette(color);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        display: 'block',
        overflow: 'visible',
        transform: 'translate(-2px, -2px)',
        filter: ghost ? undefined : CURSOR_DROP_SHADOW,
      }}
    >
      {!ghost && (
        <defs>
          <linearGradient id={gradId} x1="3" y1="2" x2="22" y2="23" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.topStop} />
            <stop offset="100%" stopColor={palette.bottomStop} />
          </linearGradient>
        </defs>
      )}

      {/* Main sculpted studio pointer */}
      <path
        d="M2.8 2.2 C3.9 9.5 5.6 16.8 7.5 23.2 Q8.0 24.4 9.0 23.4 C10.6 21.0 11.8 18.2 13.4 16.8 C16.0 15.5 19.2 14.9 22.6 14.4 Q23.7 14.2 22.8 13.4 C16.8 9.2 10.2 5.4 3.6 2.1 Q2.7 1.7 2.8 2.2 Z"
        fill={ghost ? color : `url(#${gradId})`}
        stroke={ghost ? 'none' : palette.outlineColor}
        strokeWidth={ghost ? 0 : 1.55}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {!ghost && (
        <path
          d="M4.6 4.1 C5.6 9.2 6.8 14.6 8.1 19.6 M4.6 4.1 C9.8 6.8 14.8 9.7 19.6 12.9"
          stroke={palette.sheenStroke}
          strokeWidth={0.95}
          strokeLinecap="round"
          opacity={0.9}
        />
      )}
    </svg>
  );
}

function CursorColResizeSvg({
  color,
  size,
  ghost = false,
}: {
  color: string;
  size: number;
  ghost?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `treks-cursor-resize-${uid}`;
  const palette = getCursorPalette(color);
  const visualSize = Math.round(size * 1.06);

  return (
    <svg
      width={visualSize}
      height={visualSize}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        display: 'block',
        overflow: 'visible',
        transform: 'translate(-50%, -50%)',
        filter: ghost ? undefined : CURSOR_DROP_SHADOW,
      }}
    >
      {!ghost && (
        <defs>
          <linearGradient id={gradId} x1="4" y1="5" x2="24" y2="23" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.topStop} />
            <stop offset="100%" stopColor={palette.bottomStop} />
          </linearGradient>
        </defs>
      )}

      {/* Sculpted horizontal split resize handle */}
      <path
        d="M2.1 14 L8.1 8.8 V12.1 H12.2 V5.6 C12.2 4.6 13.0 3.9 14.0 3.9 C15.0 3.9 15.8 4.6 15.8 5.6 V12.1 H19.9 V8.8 L25.9 14 L19.9 19.2 V15.9 H15.8 V22.4 C15.8 23.4 15.0 24.1 14.0 24.1 C13.0 24.1 12.2 23.4 12.2 22.4 V15.9 H8.1 V19.2 Z"
        fill={ghost ? color : `url(#${gradId})`}
        stroke={ghost ? 'none' : palette.outlineColor}
        strokeWidth={ghost ? 0 : 1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {!ghost && (
        <path
          d="M14 6.1 V21.9 M5.6 14 H10.2 M17.8 14 H22.4"
          stroke={palette.sheenStroke}
          strokeWidth={0.95}
          strokeLinecap="round"
          opacity={0.9}
        />
      )}
    </svg>
  );
}

function CursorGrabHandSvg({
  color,
  size,
  ghost = false,
}: {
  color: string;
  size: number;
  ghost?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `treks-cursor-grab-${uid}`;
  const palette = getCursorPalette(color);
  const visualSize = Math.round(size * 1.08);

  return (
    <svg
      width={visualSize}
      height={visualSize}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        display: 'block',
        overflow: 'visible',
        transform: 'translate(-50%, -48%)',
        filter: ghost ? undefined : CURSOR_DROP_SHADOW,
      }}
    >
      {!ghost && (
        <defs>
          <linearGradient id={gradId} x1="6" y1="4" x2="21" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.topStop} />
            <stop offset="100%" stopColor={palette.bottomStop} />
          </linearGradient>
        </defs>
      )}

      {/* Sculpted studio open hand (grab) */}
      <path
        d="M8.8 13.7 C8.5 11.4 8.5 8.1 8.6 6.2 C8.7 5.2 9.4 4.6 10.2 4.6 C11.0 4.6 11.6 5.2 11.7 6.2 L11.8 11.1 L12.0 4.5 C12.0 3.5 12.7 2.9 13.5 2.9 C14.3 2.9 15.0 3.5 15.0 4.5 L15.1 11.0 L15.4 5.3 C15.4 4.3 16.1 3.7 16.9 3.7 C17.7 3.7 18.4 4.3 18.4 5.3 L18.3 11.7 L18.9 7.8 C19.0 6.9 19.7 6.3 20.5 6.4 C21.3 6.5 21.8 7.2 21.8 8.1 L21.4 15.6 C21.2 19.5 19.3 22.9 16.4 24.0 C14.6 24.6 12.4 24.5 10.6 23.6 C8.7 22.5 7.4 20.3 6.2 17.7 L4.6 14.3 C4.2 13.5 4.4 12.6 5.1 12.1 C5.8 11.6 6.7 11.8 7.3 12.5 L8.8 14.3 Z"
        fill={ghost ? color : `url(#${gradId})`}
        stroke={ghost ? 'none' : palette.outlineColor}
        strokeWidth={ghost ? 0 : 1.48}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {!ghost && (
        <path
          d="M11.8 11.1 V14.2 M15.1 11.0 V14.1 M18.3 11.7 V14.4 M10.6 19.5 C12.6 20.7 15.4 20.8 17.8 19.5"
          stroke={palette.sheenStroke}
          strokeWidth={0.95}
          strokeLinecap="round"
          opacity={0.9}
        />
      )}
    </svg>
  );
}

function CursorGrabbingHandSvg({
  color,
  size,
  ghost = false,
}: {
  color: string;
  size: number;
  ghost?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `treks-cursor-grabbing-${uid}`;
  const palette = getCursorPalette(color);
  const visualSize = Math.round(size * 1.04);

  return (
    <svg
      width={visualSize}
      height={visualSize}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        display: 'block',
        overflow: 'visible',
        transform: 'translate(-50%, -50%)',
        filter: ghost ? undefined : CURSOR_DROP_SHADOW,
      }}
    >
      {!ghost && (
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="21" y2="23" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.topStop} />
            <stop offset="100%" stopColor={palette.bottomStop} />
          </linearGradient>
        </defs>
      )}

      {/* Sculpted studio closed gripping hand (grabbing) */}
      <path
        d="M8.7 13.4 C8.4 11.6 8.5 9.8 9.2 8.7 C9.8 7.8 11.1 7.8 11.8 8.6 C12.1 7.6 13.4 7.4 14.3 8.1 C14.8 7.5 16.0 7.5 16.8 8.2 C17.5 7.9 18.8 8.2 19.5 9.0 C20.4 9.2 21.4 10.1 21.4 11.6 L21.1 16.1 C20.8 19.6 18.9 22.3 16.1 23.2 C14.4 23.8 12.2 23.6 10.5 22.6 C8.8 21.5 7.6 19.7 6.5 17.5 L5.5 15.2 C5.1 14.3 5.4 13.3 6.2 12.9 C6.9 12.5 7.8 12.8 8.4 13.6 Z"
        fill={ghost ? color : `url(#${gradId})`}
        stroke={ghost ? 'none' : palette.outlineColor}
        strokeWidth={ghost ? 0 : 1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {!ghost && (
        <path
          d="M11.8 9.3 C11.9 10.8 11.9 12.2 11.8 13.2 M14.5 8.8 C14.6 10.4 14.6 11.9 14.5 13.0 M17.3 9.0 C17.4 10.6 17.3 12.0 17.2 13.1 M10.6 18.4 C12.6 19.6 15.5 19.7 17.7 18.5"
          stroke={palette.sheenStroke}
          strokeWidth={0.95}
          strokeLinecap="round"
          opacity={0.92}
        />
      )}
    </svg>
  );
}

function CursorTextBeamSvg({
  color,
  size,
  ghost = false,
}: {
  color: string;
  size: number;
  ghost?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `treks-cursor-text-${uid}`;
  const palette = getCursorPalette(color);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        display: 'block',
        overflow: 'visible',
        transform: 'translate(-50%, -50%)',
        filter: ghost ? undefined : CURSOR_DROP_SHADOW,
      }}
    >
      {!ghost && (
        <defs>
          <linearGradient id={gradId} x1="10" y1="4" x2="18" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.topStop} />
            <stop offset="100%" stopColor={palette.bottomStop} />
          </linearGradient>
        </defs>
      )}

      {!ghost && (
        <path
          d="M9.6 4.8 H18.4 M14 4.8 V23.2 M9.6 23.2 H18.4"
          stroke={palette.outlineColor}
          strokeWidth={4.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path
        d="M9.6 4.8 H18.4 M14 4.8 V23.2 M9.6 23.2 H18.4"
        stroke={ghost ? color : `url(#${gradId})`}
        strokeWidth={2.0}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CursorGlyph({
  variant,
  color,
  size,
  ghost = false,
}: {
  variant: CursorVariant;
  color: string;
  size: number;
  ghost?: boolean;
}) {
  if (variant === 'col-resize') {
    return <CursorColResizeSvg color={color} size={size} ghost={ghost} />;
  }
  if (variant === 'grab') {
    return <CursorGrabHandSvg color={color} size={size} ghost={ghost} />;
  }
  if (variant === 'grabbing') {
    return <CursorGrabbingHandSvg color={color} size={size} ghost={ghost} />;
  }
  if (variant === 'text') {
    return <CursorTextBeamSvg color={color} size={size} ghost={ghost} />;
  }
  return <CursorArrowSvg color={color} size={size} ghost={ghost} />;
}

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

function CursorVisual({
  visible,
  variant = 'default',
  arrowX,
  arrowY,
  labelX,
  labelY,
  trail1X,
  trail1Y,
  trail2X,
  trail2Y,
  trail3X,
  trail3Y,
  labelRotation,
  scale,
  showLabel,
  color,
  textColor,
  labelText,
  size,
  effect,
  ripples,
}: {
  visible: boolean;
  variant?: CursorVariant;
  arrowX: MotionValue<number>;
  arrowY: MotionValue<number>;
  labelX: MotionValue<number>;
  labelY: MotionValue<number>;
  trail1X?: MotionValue<number>;
  trail1Y?: MotionValue<number>;
  trail2X?: MotionValue<number>;
  trail2Y?: MotionValue<number>;
  trail3X?: MotionValue<number>;
  trail3Y?: MotionValue<number>;
  labelRotation: MotionValue<number>;
  scale: MotionValue<number>;
  showLabel: boolean;
  color: string;
  textColor: string;
  labelText: string;
  size: number;
  effect: UserCursorEffect;
  ripples: ClickRipple[];
}) {
  const glassHighlight =
    getCursorTextColor(color) === '#0a0a0a'
      ? 'rgba(255,255,255,0.45)'
      : 'rgba(255,255,255,0.26)';
  const haloSize = Math.round(size * 2.15);
  const isCenteredHotspot = variant !== 'default';

  return (
    <>
      {effect === 'magnetic-glow' && (
        <>
          <motion.div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              x: arrowX,
              y: arrowY,
              width: haloSize,
              height: haloSize,
              marginLeft: -haloSize / 2 + (isCenteredHotspot ? 0 : 2),
              marginTop: -haloSize / 2 + (isCenteredHotspot ? 0 : 2),
              borderRadius: '9999px',
              background: `radial-gradient(circle, ${hexToRgba(color, 0.28)} 0%, ${hexToRgba(color, 0.08)} 48%, transparent 72%)`,
              opacity: visible ? 1 : 0,
              transition: 'opacity 160ms ease',
              willChange: 'transform, opacity',
              pointerEvents: 'none',
            }}
          />
          <AnimatePresence>
            {ripples.map((ripple) => (
              <motion.span
                key={ripple.id}
                initial={{opacity: 0.75, scale: 0.25}}
                animate={{opacity: 0, scale: 1.65}}
                exit={{opacity: 0}}
                transition={{duration: 0.42, ease: 'easeOut'}}
                style={{
                  position: 'absolute',
                  left: ripple.x - 16,
                  top: ripple.y - 16,
                  width: 32,
                  height: 32,
                  borderRadius: '9999px',
                  border: `1.5px solid ${hexToRgba(color, 0.75)}`,
                  backgroundColor: hexToRgba(color, 0.14),
                  pointerEvents: 'none',
                }}
              />
            ))}
          </AnimatePresence>
        </>
      )}

      {effect === 'trail' &&
        trail1X &&
        trail1Y &&
        trail2X &&
        trail2Y &&
        trail3X &&
        trail3Y && (
          <>
            <motion.div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                x: trail3X,
                y: trail3Y,
                scale: 0.72,
                width: size,
                height: size,
                opacity: visible ? 0.13 : 0,
                transformOrigin: '0% 0%',
                transition: 'opacity 140ms ease',
                pointerEvents: 'none',
              }}
            >
              <CursorGlyph variant={variant} color={color} size={size} ghost />
            </motion.div>
            <motion.div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                x: trail2X,
                y: trail2Y,
                scale: 0.82,
                width: size,
                height: size,
                opacity: visible ? 0.22 : 0,
                transformOrigin: '0% 0%',
                transition: 'opacity 140ms ease',
                pointerEvents: 'none',
              }}
            >
              <CursorGlyph variant={variant} color={color} size={size} ghost />
            </motion.div>
            <motion.div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                x: trail1X,
                y: trail1Y,
                scale: 0.91,
                width: size,
                height: size,
                opacity: visible ? 0.34 : 0,
                transformOrigin: '0% 0%',
                transition: 'opacity 140ms ease',
                pointerEvents: 'none',
              }}
            >
              <CursorGlyph variant={variant} color={color} size={size} ghost />
            </motion.div>
          </>
        )}

      {showLabel && labelText && (
        <motion.div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            x: labelX,
            y: labelY,
            rotate: labelRotation,
            scale,
            background: color,
            borderRadius: 999,
            padding: `${Math.max(3, Math.round(size * 0.15))}px ${Math.max(8, Math.round(size * 0.36))}px`,
            boxShadow: `inset 0 1px 0 ${glassHighlight}, 0 6px 16px -3px rgba(0,0,0,0.24), 0 1px 3px rgba(0,0,0,0.12)`,
            opacity: visible ? 1 : 0,
            transformOrigin: '0% 50%',
            transition: 'opacity 140ms ease',
            willChange: 'transform, opacity',
            userSelect: 'none',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              color: textColor,
              fontSize: Math.max(10, Math.round(size * 0.41)),
              lineHeight: 1.15,
              fontWeight: 600,
              fontFamily: 'var(--font-sans, system-ui, sans-serif)',
              whiteSpace: 'nowrap',
              letterSpacing: '0.01em',
            }}
          >
            {labelText}
          </div>
        </motion.div>
      )}

      <motion.div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          x: arrowX,
          y: arrowY,
          scale,
          width: size,
          height: size,
          opacity: visible ? 1 : 0,
          transformOrigin: '0% 0%',
          transition: 'opacity 140ms ease',
          willChange: 'transform, opacity',
          pointerEvents: 'none',
        }}
      >
        <div style={{width: size, height: size}}>
          <CursorGlyph variant={variant} color={color} size={size} />
        </div>
      </motion.div>
    </>
  );
}

interface UserCursorLayerProps {
  settings: UserCursorSettings;
  profileName: string;
}

export function UserCursorLayer({settings, profileName}: UserCursorLayerProps) {
  const isTouchDevice = useIsCoarsePointer();
  const reduceMotion = Boolean(useReducedMotion());
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>('default');
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const rippleIdRef = useRef(0);

  const size = clamp(settings.size, 18, 36);
  const pressScale = clamp(settings.pressScale, 0.65, 1);
  const labelTiltStrength =
    settings.effect === 'none' ? 0 : clamp(settings.tiltStrength, 0, 24);
  const labelText = useMemo(
    () => resolveCursorLabel(settings, profileName),
    [settings, profileName]
  );
  const showLabel = settings.nameMode !== 'hidden' && labelText.length > 0;
  const textColor = useMemo(() => getCursorTextColor(settings.color), [settings.color]);

  const isActive = settings.enabled && !isTouchDevice;

  const springs = useMemo(
    () => computeCursorSprings(settings.speed, settings.smoothing, reduceMotion),
    [settings.speed, settings.smoothing, reduceMotion]
  );

  const mouseX = useMotionValue(-9999);
  const mouseY = useMotionValue(-9999);
  const arrowX = useSpring(mouseX, springs.arrow);
  const arrowY = useSpring(mouseY, springs.arrow);
  const labelX = useSpring(mouseX, springs.label);
  const labelY = useSpring(mouseY, springs.label);
  const trail1X = useSpring(mouseX, springs.trail1);
  const trail1Y = useSpring(mouseY, springs.trail1);
  const trail2X = useSpring(mouseX, springs.trail2);
  const trail2Y = useSpring(mouseY, springs.trail2);
  const trail3X = useSpring(mouseX, springs.trail3);
  const trail3Y = useSpring(mouseY, springs.trail3);

  const spawnRipple = useCallback(
    (x: number, y: number) => {
      if (settings.effect !== 'magnetic-glow' || reduceMotion) return;
      const id = ++rippleIdRef.current;
      setRipples((prev) => [...prev.slice(-3), {id, x, y}]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 450);
    },
    [reduceMotion, settings.effect]
  );

  const scaleMV = useMotionValue(1);
  useEffect(() => {
    if (reduceMotion) {
      scaleMV.set(1);
      return;
    }
    const controls = animate(scaleMV, pressed ? pressScale : 1, {
      type: 'spring',
      stiffness: 500,
      damping: 28,
      mass: 0.5,
    });
    return () => controls.stop();
  }, [pressed, pressScale, reduceMotion, scaleMV]);

  const labelTiltTarget = useMotionValue(0);
  const labelRotation = useSpring(labelTiltTarget, {
    stiffness: 200,
    damping: 24,
    mass: 0.6,
  });

  const labelTranslateX = useTransform(labelX, (v) => v + size * 0.72);
  const labelTranslateY = useTransform(labelY, (v) => v + size * 0.62);

  const lastSampleRef = useRef<{x: number; y: number; t: number} | null>(null);
  const leaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isActive) {
      root.classList.add('treks-custom-cursor');
    } else {
      root.classList.remove('treks-custom-cursor');
    }
    return () => {
      root.classList.remove('treks-custom-cursor');
    };
  }, [isActive]);

  useEffect(() => {
    if (!isActive || typeof window === 'undefined') {
      setHovering(false);
      setPressed(false);
      setVariant('default');
      return;
    }

    const cancelPendingLeave = () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }
    };

    const resolveParentVariant = (target: EventTarget | null): CursorVariant => {
      const lock = document.documentElement.getAttribute('data-treks-cursor-lock');
      if (lock) {
        const lockedVariant = normalizeCursorVariant(lock);
        return lockedVariant === 'grab' || lockedVariant === 'grabbing'
          ? 'default'
          : lockedVariant;
      }
      const el =
        target && typeof (target as Element).closest === 'function'
          ? (target as Element)
          : null;
      const marked = el?.closest('[data-treks-cursor]');
      if (marked) {
        const nextVariant = normalizeCursorVariant(
          marked.getAttribute('data-treks-cursor')
        );
        return nextVariant === 'grab' || nextVariant === 'grabbing'
          ? 'default'
          : nextVariant;
      }
      return 'default';
    };

    const updatePointerPosition = (x: number, y: number) => {
      cancelPendingLeave();
      const now =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const last = lastSampleRef.current;
      let vx = 0;
      let vy = 0;
      if (last) {
        const dt = Math.max(1, now - last.t);
        vx = ((x - last.x) / dt) * 1000;
        vy = ((y - last.y) / dt) * 1000;
      }
      lastSampleRef.current = {x, y, t: now};

      mouseX.set(x);
      mouseY.set(y);

      if (!reduceMotion && labelTiltStrength > 0) {
        const speed = Math.hypot(vx, vy);
        const norm = Math.min(1, speed / 1500);
        const sign = vx === 0 ? 0 : vx > 0 ? 1 : -1;
        labelTiltTarget.set(sign * norm * labelTiltStrength);
      } else {
        labelTiltTarget.set(0);
      }

      setHovering(true);
    };

    const scheduleLeave = (delayMs = 36) => {
      cancelPendingLeave();
      leaveTimerRef.current = window.setTimeout(() => {
        leaveTimerRef.current = null;
        setHovering(false);
        setPressed(false);
        setVariant('default');
        lastSampleRef.current = null;
        labelTiltTarget.set(0);
      }, delayMs);
    };

    const onMove = (event: MouseEvent) => {
      updatePointerPosition(event.clientX, event.clientY);
      setVariant(resolveParentVariant(event.target));
    };

    const onDown = (event: MouseEvent) => {
      setPressed(true);
      setVariant(resolveParentVariant(event.target));
      spawnRipple(event.clientX, event.clientY);
    };
    const onUp = (event: MouseEvent) => {
      setPressed(false);
      setVariant(resolveParentVariant(event.target));
    };

    const onLeaveDocument = () => {
      scheduleLeave(40);
    };

    const onMouseOut = (event: MouseEvent) => {
      if (!event.relatedTarget) {
        scheduleLeave(40);
      }
    };

    const onIframeMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object' || data.source !== 'traco-runner-pointer') {
        return;
      }

      const iframes = document.querySelectorAll<HTMLIFrameElement>(
        'iframe[data-treks-preview-iframe="true"]'
      );
      let sourceFrame: HTMLIFrameElement | null = null;
      for (let i = 0; i < iframes.length; i += 1) {
        if (iframes[i].contentWindow === event.source) {
          sourceFrame = iframes[i];
          break;
        }
      }
      if (!sourceFrame) return;

      if (data.event === 'leave') {
        if (!document.documentElement.getAttribute('data-treks-cursor-lock')) {
          setVariant('default');
        }
        scheduleLeave(30);
        return;
      }

      const lock = document.documentElement.getAttribute('data-treks-cursor-lock');
      if (lock) {
        setVariant(normalizeCursorVariant(lock));
      } else if (data.cursorMode !== undefined) {
        setVariant(normalizeCursorVariant(data.cursorMode));
      }

      if (data.event === 'cursor') {
        return;
      }

      const rect = sourceFrame.getBoundingClientRect();
      const hasCoords =
        typeof data.clientX === 'number' && typeof data.clientY === 'number';
      const vx = hasCoords ? rect.left + data.clientX : mouseX.get();
      const vy = hasCoords ? rect.top + data.clientY : mouseY.get();

      if (data.event === 'down') {
        cancelPendingLeave();
        setPressed(true);
        spawnRipple(vx, vy);
      } else if (data.event === 'up') {
        setPressed(false);
      }

      if (hasCoords) {
        updatePointerPosition(vx, vy);
      }
    };

    const lockObserver = new MutationObserver(() => {
      const lock = document.documentElement.getAttribute('data-treks-cursor-lock');
      if (lock) {
        setVariant(normalizeCursorVariant(lock));
      } else {
        setVariant((prev) => (prev === 'col-resize' ? 'default' : prev));
      }
    });
    lockObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-treks-cursor-lock'],
    });

    window.addEventListener('mousemove', onMove, {passive: true, capture: true});
    window.addEventListener('mousedown', onDown, {capture: true});
    window.addEventListener('mouseup', onUp, {capture: true});
    window.addEventListener('message', onIframeMessage);
    document.addEventListener('mouseleave', onLeaveDocument);
    document.addEventListener('mouseout', onMouseOut);
    window.addEventListener('blur', onLeaveDocument);

    return () => {
      cancelPendingLeave();
      lockObserver.disconnect();
      window.removeEventListener('mousemove', onMove, {capture: true});
      window.removeEventListener('mousedown', onDown, {capture: true});
      window.removeEventListener('mouseup', onUp, {capture: true});
      window.removeEventListener('message', onIframeMessage);
      document.removeEventListener('mouseleave', onLeaveDocument);
      document.removeEventListener('mouseout', onMouseOut);
      window.removeEventListener('blur', onLeaveDocument);
      setPressed(false);
      setVariant('default');
    };
  }, [
    isActive,
    labelTiltStrength,
    labelTiltTarget,
    mouseX,
    mouseY,
    reduceMotion,
    spawnRipple,
  ]);

  if (!isActive) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[120] overflow-hidden"
    >
      <CursorVisual
        visible={hovering}
        variant={variant}
        arrowX={arrowX}
        arrowY={arrowY}
        labelX={labelTranslateX}
        labelY={labelTranslateY}
        trail1X={trail1X}
        trail1Y={trail1Y}
        trail2X={trail2X}
        trail2Y={trail2Y}
        trail3X={trail3X}
        trail3Y={trail3Y}
        labelRotation={labelRotation}
        scale={scaleMV}
        showLabel={showLabel}
        color={settings.color}
        textColor={textColor}
        labelText={labelText}
        size={size}
        effect={settings.effect}
        ripples={ripples}
      />
    </div>
  );
}

interface UserCursorPreviewProps {
  settings: UserCursorSettings;
  profileName: string;
}

export function UserCursorPreview({settings, profileName}: UserCursorPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const rippleIdRef = useRef(0);
  const reduceMotion = Boolean(useReducedMotion());

  const size = clamp(settings.size, 18, 36);
  const pressScale = clamp(settings.pressScale, 0.65, 1);
  const labelTiltStrength =
    settings.effect === 'none' ? 0 : clamp(settings.tiltStrength, 0, 24);
  const labelText = useMemo(
    () => resolveCursorLabel(settings, profileName),
    [settings, profileName]
  );
  const showLabel = settings.nameMode !== 'hidden' && labelText.length > 0;
  const textColor = useMemo(() => getCursorTextColor(settings.color), [settings.color]);

  const springs = useMemo(
    () => computeCursorSprings(settings.speed, settings.smoothing, reduceMotion),
    [settings.speed, settings.smoothing, reduceMotion]
  );

  const mouseX = useMotionValue(96);
  const mouseY = useMotionValue(28);
  const arrowX = useSpring(mouseX, springs.arrow);
  const arrowY = useSpring(mouseY, springs.arrow);
  const labelX = useSpring(mouseX, springs.label);
  const labelY = useSpring(mouseY, springs.label);
  const trail1X = useSpring(mouseX, springs.trail1);
  const trail1Y = useSpring(mouseY, springs.trail1);
  const trail2X = useSpring(mouseX, springs.trail2);
  const trail2Y = useSpring(mouseY, springs.trail2);
  const trail3X = useSpring(mouseX, springs.trail3);
  const trail3Y = useSpring(mouseY, springs.trail3);
  const labelTiltTarget = useMotionValue(0);
  const labelRotation = useSpring(labelTiltTarget, {
    stiffness: 200,
    damping: 24,
    mass: 0.6,
  });
  const scaleMV = useMotionValue(1);
  const labelTranslateX = useTransform(labelX, (v) => v + size * 0.72);
  const labelTranslateY = useTransform(labelY, (v) => v + size * 0.62);
  const lastSampleRef = useRef<{x: number; y: number; t: number} | null>(null);

  useEffect(() => {
    if (reduceMotion) {
      scaleMV.set(1);
      return;
    }
    const controls = animate(scaleMV, pressed ? pressScale : 1, {
      type: 'spring',
      stiffness: 500,
      damping: 28,
      mass: 0.5,
    });
    return () => controls.stop();
  }, [pressed, pressScale, reduceMotion, scaleMV]);

  useEffect(() => {
    if (hovering) return;
    const el = containerRef.current;
    const w = el?.clientWidth ?? 360;
    const cx = Math.max(40, Math.round(w * 0.36));
    const cy = 24;
    mouseX.set(cx);
    mouseY.set(cy);
    labelTiltTarget.set(0);
  }, [hovering, labelTiltTarget, mouseX, mouseY]);

  const hideSpecimenWhileGlobalActive = settings.enabled && hovering;

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => {
        setHovering(false);
        setPressed(false);
        lastSampleRef.current = null;
        labelTiltTarget.set(0);
      }}
      onMouseDown={(event) => {
        setPressed(true);
        if (
          !settings.enabled &&
          settings.effect === 'magnetic-glow' &&
          !reduceMotion &&
          containerRef.current
        ) {
          const rect = containerRef.current.getBoundingClientRect();
          const id = ++rippleIdRef.current;
          setRipples((prev) => [
            ...prev.slice(-3),
            {id, x: event.clientX - rect.left, y: event.clientY - rect.top},
          ]);
          window.setTimeout(() => {
            setRipples((prev) => prev.filter((item) => item.id !== id));
          }, 450);
        }
      }}
      onMouseUp={() => setPressed(false)}
      onMouseMove={(event) => {
        if (settings.enabled || !containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const now =
          typeof performance !== 'undefined' ? performance.now() : Date.now();
        const last = lastSampleRef.current;
        let vx = 0;
        let vy = 0;
        if (last) {
          const dt = Math.max(1, now - last.t);
          vx = ((x - last.x) / dt) * 1000;
          vy = ((y - last.y) / dt) * 1000;
        }
        lastSampleRef.current = {x, y, t: now};
        mouseX.set(x);
        mouseY.set(y);
        const speed = Math.hypot(vx, vy);
        const norm = Math.min(1, speed / 1500);
        const sign = vx === 0 ? 0 : vx > 0 ? 1 : -1;
        labelTiltTarget.set(
          reduceMotion || labelTiltStrength === 0 ? 0 : sign * norm * labelTiltStrength
        );
      }}
      style={{
        cursor: settings.enabled ? undefined : 'none',
        backgroundImage:
          'radial-gradient(circle, rgba(115,115,115,0.18) 1px, transparent 1px)',
        backgroundSize: '14px 14px',
      }}
      className="relative h-24 w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 overflow-hidden select-none"
    >
      <span className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] text-neutral-400 dark:text-neutral-500">
        {settings.enabled
          ? 'Passe o mouse ou clique para testar'
          : 'Desativado no site · Passe aqui para pré-visualizar'}
      </span>

      <CursorVisual
        visible={!hideSpecimenWhileGlobalActive}
        arrowX={arrowX}
        arrowY={arrowY}
        labelX={labelTranslateX}
        labelY={labelTranslateY}
        trail1X={trail1X}
        trail1Y={trail1Y}
        trail2X={trail2X}
        trail2Y={trail2Y}
        trail3X={trail3X}
        trail3Y={trail3Y}
        labelRotation={labelRotation}
        scale={scaleMV}
        showLabel={showLabel}
        color={settings.color}
        textColor={textColor}
        labelText={labelText}
        size={size}
        effect={settings.effect}
        ripples={ripples}
      />
    </div>
  );
}

interface ScottCursorLayerProps {
  settings: ScottCursorSettings;
  isWorking: boolean;
  isAiOpen: boolean;
  activeTab: LanguageTab;
}

export function ScottCursorLayer({
  settings,
  isWorking,
  isAiOpen,
  activeTab,
}: ScottCursorLayerProps) {
  const isTouchDevice = useIsCoarsePointer();
  const reduceMotion = Boolean(useReducedMotion());
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>('default');
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const rippleIdRef = useRef(0);

  const size = clamp(settings.size, 18, 36);
  const pressScale = clamp(settings.pressScale, 0.65, 1);
  const labelTiltStrength =
    settings.effect === 'none' ? 0 : clamp(settings.tiltStrength, 0, 24);
  const labelText = useMemo(
    () => (settings.name.trim() || 'Scott').slice(0, 24),
    [settings.name]
  );
  const showLabel = labelText.length > 0;
  const textColor = useMemo(() => getCursorTextColor(settings.color), [settings.color]);

  const canRender = settings.enabled && !isTouchDevice;
  const isActive = canRender && isWorking;

  const springs = useMemo(
    () => computeCursorSprings(settings.speed, settings.smoothing, reduceMotion),
    [settings.speed, settings.smoothing, reduceMotion]
  );

  const initialX =
    typeof window !== 'undefined' ? Math.max(80, window.innerWidth - 180) : 640;
  const initialY =
    typeof window !== 'undefined' ? Math.max(80, window.innerHeight - 140) : 420;

  const targetX = useMotionValue(initialX);
  const targetY = useMotionValue(initialY);
  const arrowX = useSpring(targetX, springs.arrow);
  const arrowY = useSpring(targetY, springs.arrow);
  const labelX = useSpring(targetX, springs.label);
  const labelY = useSpring(targetY, springs.label);
  const trail1X = useSpring(targetX, springs.trail1);
  const trail1Y = useSpring(targetY, springs.trail1);
  const trail2X = useSpring(targetX, springs.trail2);
  const trail2Y = useSpring(targetY, springs.trail2);
  const trail3X = useSpring(targetX, springs.trail3);
  const trail3Y = useSpring(targetY, springs.trail3);

  const scaleMV = useMotionValue(1);
  useEffect(() => {
    if (reduceMotion) {
      scaleMV.set(1);
      return;
    }
    const controls = animate(scaleMV, pressed ? pressScale : 1, {
      type: 'spring',
      stiffness: 500,
      damping: 28,
      mass: 0.5,
    });
    return () => controls.stop();
  }, [pressed, pressScale, reduceMotion, scaleMV]);

  const labelTiltTarget = useMotionValue(0);
  const labelRotation = useSpring(labelTiltTarget, {
    stiffness: 200,
    damping: 24,
    mass: 0.6,
  });

  const labelTranslateX = useTransform(labelX, (v) => v + size * 0.72);
  const labelTranslateY = useTransform(labelY, (v) => v + size * 0.62);

  const spawnRipple = useCallback(
    (x: number, y: number) => {
      if (settings.effect !== 'magnetic-glow' || reduceMotion) return;
      const id = ++rippleIdRef.current;
      setRipples((prev) => [...prev.slice(-3), {id, x, y}]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 450);
    },
    [reduceMotion, settings.effect]
  );

  const triggerSimulatedClick = useCallback(
    (x: number, y: number) => {
      setPressed(true);
      spawnRipple(x, y);
      window.setTimeout(() => {
        setPressed(false);
      }, 145);
    },
    [spawnRipple]
  );

  const lastPosRef = useRef<{x: number; y: number; t: number}>({
    x: initialX,
    y: initialY,
    t: typeof performance !== 'undefined' ? performance.now() : Date.now(),
  });
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const isAiOpenRef = useRef(isAiOpen);
  isAiOpenRef.current = isAiOpen;
  const stepCounterRef = useRef(0);

  const moveScottTo = useCallback(
    (nextX: number, nextY: number, nextVariant: CursorVariant = 'default') => {
      if (typeof window === 'undefined') return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const clampedX = clamp(nextX, 24, Math.max(48, vw - 110));
      const clampedY = clamp(nextY, 24, Math.max(48, vh - 56));

      const now =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const prev = lastPosRef.current;
      const dt = Math.max(16, now - prev.t);
      const vx = ((clampedX - prev.x) / dt) * 1000;
      lastPosRef.current = {x: clampedX, y: clampedY, t: now};

      targetX.set(clampedX);
      targetY.set(clampedY);
      setVariant((prevVariant) => (prevVariant === nextVariant ? prevVariant : nextVariant));

      if (!reduceMotion && labelTiltStrength > 0) {
        const sign = Math.abs(vx) < 8 ? 0 : vx > 0 ? 1 : -1;
        const norm = Math.min(1, Math.abs(vx) / 720);
        labelTiltTarget.set(sign * norm * labelTiltStrength);
      } else {
        labelTiltTarget.set(0);
      }
    },
    [labelTiltStrength, labelTiltTarget, reduceMotion, targetX, targetY]
  );

  // Immediately glide to active language tab and click when Scott switches tabs during work
  useEffect(() => {
    if (!isActive || typeof document === 'undefined') return;
    const tabEl = document.querySelector<HTMLElement>(
      `[data-editor-tab="${activeTab}"]`
    );
    if (!tabEl) return;
    const rect = tabEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const tx = rect.left + rect.width * 0.52;
    const ty = rect.top + rect.height * 0.55;
    moveScottTo(tx, ty, 'default');
    const clickTimer = window.setTimeout(() => {
      triggerSimulatedClick(tx, ty);
    }, 180);
    return () => window.clearTimeout(clickTimer);
  }, [activeTab, isActive, moveScottTo, triggerSimulatedClick]);

  // Continuous working movement across screen while the user request is running
  useEffect(() => {
    if (!isActive || typeof window === 'undefined') {
      setVisible(false);
      setPressed(false);
      setVariant('default');
      labelTiltTarget.set(0);
      return;
    }

    const startAnchor = (() => {
      if (isAiOpenRef.current) {
        const aiBtn = document.querySelector<HTMLElement>(
          '[aria-label*="Treks AI"], [data-treks-ai-panel="true"]'
        );
        if (aiBtn) {
          const r = aiBtn.getBoundingClientRect();
          if (r.width > 40) {
            return {
              x: clamp(r.left + r.width * 0.45, 24, window.innerWidth - 110),
              y: clamp(r.top + Math.min(r.height * 0.72, 220), 24, window.innerHeight - 56),
            };
          }
        }
      }
      return {
        x: Math.max(80, window.innerWidth - 180),
        y: Math.max(80, window.innerHeight - 140),
      };
    })();

    targetX.set(startAnchor.x);
    targetY.set(startAnchor.y);
    lastPosRef.current = {
      x: startAnchor.x,
      y: startAnchor.y,
      t: typeof performance !== 'undefined' ? performance.now() : Date.now(),
    };
    setVisible(true);

    let rafId = 0;
    let phaseStart = performance.now();
    let phaseDuration = 950;
    let fromX = startAnchor.x;
    let fromY = startAnchor.y;
    let destX = startAnchor.x;
    let destY = startAnchor.y;
    let swayAmpX = 18;
    let swayAmpY = 10;
    let segmentVariant: CursorVariant = 'default';
    let clickTimeout: number | null = null;

    const chooseNextSegment = (now: number) => {
      if (clickTimeout !== null) {
        window.clearTimeout(clickTimeout);
        clickTimeout = null;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const step = stepCounterRef.current;
      stepCounterRef.current += 1;

      fromX = lastPosRef.current.x;
      fromY = lastPosRef.current.y;
      phaseStart = now;

      const editorTa = document.querySelector<HTMLElement>(
        'textarea[aria-label*="Editor de código"], [role="tabpanel"] textarea'
      );
      const previewFrame = document.querySelector<HTMLIFrameElement>(
        'iframe[data-treks-preview-iframe="true"]'
      );
      const tabBtn = document.querySelector<HTMLElement>(
        `[data-editor-tab="${activeTabRef.current}"]`
      );
      const aiPanel = isAiOpenRef.current
        ? document.querySelector<HTMLElement>(
            '[aria-label*="Treks AI"], [data-treks-ai-panel="true"]'
          )
        : null;

      const mode = step % 6;
      let nextVariant: CursorVariant = 'default';
      let shouldClick = false;
      swayAmpX = 16;
      swayAmpY = 9;
      phaseDuration = 780 + Math.random() * 420;

      if (mode === 0 && tabBtn && tabBtn.getBoundingClientRect().width > 0) {
        const r = tabBtn.getBoundingClientRect();
        destX = r.left + r.width * (0.3 + Math.random() * 0.4);
        destY = r.top + r.height * 0.52;
        swayAmpX = 4;
        swayAmpY = 3;
        shouldClick = true;
      } else if ((mode === 1 || mode === 2 || mode === 3) && editorTa && editorTa.getBoundingClientRect().width > 80) {
        const r = editorTa.getBoundingClientRect();
        destX = r.left + r.width * (0.14 + Math.random() * 0.64);
        destY = r.top + r.height * (0.14 + Math.random() * 0.68);
        nextVariant = 'text';
        swayAmpX = 34;
        swayAmpY = 8;
        shouldClick = mode === 1;
      } else if (mode === 4 && previewFrame && previewFrame.getBoundingClientRect().width > 80) {
        const r = previewFrame.getBoundingClientRect();
        destX = r.left + r.width * (0.2 + Math.random() * 0.6);
        destY = r.top + r.height * (0.2 + Math.random() * 0.58);
        swayAmpX = 24;
        swayAmpY = 18;
        shouldClick = true;
      } else if (mode === 5 && aiPanel && aiPanel.getBoundingClientRect().width > 60) {
        const r = aiPanel.getBoundingClientRect();
        destX = r.left + r.width * (0.25 + Math.random() * 0.5);
        destY = r.top + Math.min(r.height * 0.72, 90 + Math.random() * 140);
        swayAmpX = 14;
        swayAmpY = 12;
      } else {
        destX = vw * (0.18 + Math.random() * 0.64);
        destY = vh * (0.18 + Math.random() * 0.62);
        swayAmpX = 26;
        swayAmpY = 16;
        shouldClick = step % 2 === 0;
      }

      segmentVariant = nextVariant;
      if (shouldClick) {
        const clickDelay = Math.round(phaseDuration * 0.72);
        clickTimeout = window.setTimeout(() => {
          triggerSimulatedClick(lastPosRef.current.x, lastPosRef.current.y);
        }, clickDelay);
      }
    };

    chooseNextSegment(performance.now());

    const tick = (now: number) => {
      const elapsed = now - phaseStart;
      if (elapsed >= phaseDuration) {
        chooseNextSegment(now);
      }

      const rawT = clamp((now - phaseStart) / phaseDuration, 0, 1);
      // Smooth easeInOutCubic interpolation with gentle organic sweep while working
      const eased =
        rawT < 0.5
          ? 4 * rawT * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      const sweepX = reduceMotion ? 0 : Math.sin(rawT * Math.PI * 2) * swayAmpX;
      const sweepY = reduceMotion ? 0 : Math.sin(rawT * Math.PI) * swayAmpY;

      const nextX = fromX + (destX - fromX) * eased + sweepX;
      const nextY = fromY + (destY - fromY) * eased + sweepY;

      moveScottTo(nextX, nextY, segmentVariant);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (clickTimeout !== null) {
        window.clearTimeout(clickTimeout);
      }
    };
  }, [isActive, labelTiltTarget, moveScottTo, reduceMotion, targetX, targetY, triggerSimulatedClick]);

  if (!canRender) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[119] overflow-hidden"
    >
      <CursorVisual
        visible={visible}
        variant={variant}
        arrowX={arrowX}
        arrowY={arrowY}
        labelX={labelTranslateX}
        labelY={labelTranslateY}
        trail1X={trail1X}
        trail1Y={trail1Y}
        trail2X={trail2X}
        trail2Y={trail2Y}
        trail3X={trail3X}
        trail3Y={trail3Y}
        labelRotation={labelRotation}
        scale={scaleMV}
        showLabel={showLabel}
        color={settings.color}
        textColor={textColor}
        labelText={labelText}
        size={size}
        effect={settings.effect}
        ripples={ripples}
      />
    </div>
  );
}

interface ScottCursorPreviewProps {
  settings: ScottCursorSettings;
}

export function ScottCursorPreview({settings}: ScottCursorPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const rippleIdRef = useRef(0);
  const reduceMotion = Boolean(useReducedMotion());

  const size = clamp(settings.size, 18, 36);
  const pressScale = clamp(settings.pressScale, 0.65, 1);
  const labelTiltStrength =
    settings.effect === 'none' ? 0 : clamp(settings.tiltStrength, 0, 24);
  const labelText = useMemo(
    () => (settings.name.trim() || 'Scott').slice(0, 24),
    [settings.name]
  );
  const showLabel = labelText.length > 0;
  const textColor = useMemo(() => getCursorTextColor(settings.color), [settings.color]);

  const springs = useMemo(
    () => computeCursorSprings(settings.speed, settings.smoothing, reduceMotion),
    [settings.speed, settings.smoothing, reduceMotion]
  );

  const mouseX = useMotionValue(96);
  const mouseY = useMotionValue(28);
  const arrowX = useSpring(mouseX, springs.arrow);
  const arrowY = useSpring(mouseY, springs.arrow);
  const labelX = useSpring(mouseX, springs.label);
  const labelY = useSpring(mouseY, springs.label);
  const trail1X = useSpring(mouseX, springs.trail1);
  const trail1Y = useSpring(mouseY, springs.trail1);
  const trail2X = useSpring(mouseX, springs.trail2);
  const trail2Y = useSpring(mouseY, springs.trail2);
  const trail3X = useSpring(mouseX, springs.trail3);
  const trail3Y = useSpring(mouseY, springs.trail3);
  const labelTiltTarget = useMotionValue(0);
  const labelRotation = useSpring(labelTiltTarget, {
    stiffness: 200,
    damping: 24,
    mass: 0.6,
  });
  const scaleMV = useMotionValue(1);
  const labelTranslateX = useTransform(labelX, (v) => v + size * 0.72);
  const labelTranslateY = useTransform(labelY, (v) => v + size * 0.62);
  const lastSampleRef = useRef<{x: number; y: number; t: number} | null>(null);

  useEffect(() => {
    if (reduceMotion) {
      scaleMV.set(1);
      return;
    }
    const controls = animate(scaleMV, pressed ? pressScale : 1, {
      type: 'spring',
      stiffness: 500,
      damping: 28,
      mass: 0.5,
    });
    return () => controls.stop();
  }, [pressed, pressScale, reduceMotion, scaleMV]);

  const spawnPreviewRipple = useCallback(
    (x: number, y: number) => {
      if (settings.effect !== 'magnetic-glow' || reduceMotion) return;
      const id = ++rippleIdRef.current;
      setRipples((prev) => [...prev.slice(-3), {id, x, y}]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 450);
    },
    [reduceMotion, settings.effect]
  );

  // Autonomous smooth showcase glide inside the preview card when not hovering
  useEffect(() => {
    if (hovering) return;

    let step = 0;
    let prevX = 96;
    const runWaypoint = () => {
      const el = containerRef.current;
      const w = el?.clientWidth ?? 360;
      const waypoints = [
        {x: Math.round(w * 0.24), y: 22, click: false},
        {x: Math.round(w * 0.62), y: 34, click: true},
        {x: Math.round(w * 0.42), y: 20, click: false},
        {x: Math.round(w * 0.72), y: 26, click: true},
      ];
      const wp = waypoints[step % waypoints.length];
      step += 1;
      const dx = wp.x - prevX;
      prevX = wp.x;
      mouseX.set(wp.x);
      mouseY.set(wp.y);
      if (!reduceMotion && labelTiltStrength > 0) {
        const sign = dx === 0 ? 0 : dx > 0 ? 1 : -1;
        labelTiltTarget.set(sign * Math.min(1, Math.abs(dx) / 140) * labelTiltStrength);
      } else {
        labelTiltTarget.set(0);
      }
      if (wp.click && !reduceMotion) {
        window.setTimeout(() => {
          setPressed(true);
          spawnPreviewRipple(wp.x, wp.y);
          window.setTimeout(() => setPressed(false), 140);
        }, 260);
      }
    };

    runWaypoint();
    if (reduceMotion) return;
    const timer = window.setInterval(runWaypoint, 1250);
    return () => window.clearInterval(timer);
  }, [
    hovering,
    labelTiltStrength,
    labelTiltTarget,
    mouseX,
    mouseY,
    reduceMotion,
    spawnPreviewRipple,
  ]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => {
        setHovering(false);
        setPressed(false);
        lastSampleRef.current = null;
        labelTiltTarget.set(0);
      }}
      onMouseDown={(event) => {
        setPressed(true);
        if (containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          spawnPreviewRipple(event.clientX - rect.left, event.clientY - rect.top);
        }
      }}
      onMouseUp={() => setPressed(false)}
      onMouseMove={(event) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const now =
          typeof performance !== 'undefined' ? performance.now() : Date.now();
        const last = lastSampleRef.current;
        let vx = 0;
        if (last) {
          const dt = Math.max(1, now - last.t);
          vx = ((x - last.x) / dt) * 1000;
        }
        lastSampleRef.current = {x, y, t: now};
        mouseX.set(x);
        mouseY.set(y);
        const norm = Math.min(1, Math.abs(vx) / 1500);
        const sign = vx === 0 ? 0 : vx > 0 ? 1 : -1;
        labelTiltTarget.set(
          reduceMotion || labelTiltStrength === 0 ? 0 : sign * norm * labelTiltStrength
        );
      }}
      style={{
        backgroundImage:
          'radial-gradient(circle, rgba(115,115,115,0.18) 1px, transparent 1px)',
        backgroundSize: '14px 14px',
      }}
      className="relative h-24 w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 overflow-hidden select-none"
    >
      <span className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] text-neutral-400 dark:text-neutral-500">
        {settings.enabled
          ? 'Demonstração do cursor do Scott · Passe o mouse ou clique para testar'
          : 'Desativado na tela · Passe aqui para pré-visualizar'}
      </span>

      <CursorVisual
        visible={true}
        arrowX={arrowX}
        arrowY={arrowY}
        labelX={labelTranslateX}
        labelY={labelTranslateY}
        trail1X={trail1X}
        trail1Y={trail1Y}
        trail2X={trail2X}
        trail2Y={trail2Y}
        trail3X={trail3X}
        trail3Y={trail3Y}
        labelRotation={labelRotation}
        scale={scaleMV}
        showLabel={showLabel}
        color={settings.color}
        textColor={textColor}
        labelText={labelText}
        size={size}
        effect={settings.effect}
        ripples={ripples}
      />
    </div>
  );
}
