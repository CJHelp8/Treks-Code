import React, {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  HTMLMotionProps,
  MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

const DOCK_SPRING = {damping: 20, stiffness: 300, mass: 0.5};

interface MagneticClusterContextValue {
  pointer: MotionValue<number>;
  distance: number;
  maxScale: number;
  lift: number;
}

const MagneticClusterContext = createContext<MagneticClusterContextValue | null>(null);

interface MagneticClusterProps extends React.HTMLAttributes<HTMLDivElement> {
  distance?: number;
  maxScale?: number;
  lift?: number;
}

export function MagneticCluster({
  distance = 96,
  maxScale = 1.07,
  lift = 2.5,
  className = '',
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}: MagneticClusterProps) {
  const pointer = useMotionValue(Infinity);

  const ctxValue = useMemo(
    () => ({pointer, distance, maxScale, lift}),
    [pointer, distance, maxScale, lift]
  );

  return (
    <MagneticClusterContext.Provider value={ctxValue}>
      <div
        onPointerMove={(event) => {
          pointer.set(event.clientX);
          onPointerMove?.(event);
        }}
        onPointerLeave={(event) => {
          pointer.set(Infinity);
          onPointerLeave?.(event);
        }}
        className={className}
        {...rest}
      >
        {children}
      </div>
    </MagneticClusterContext.Provider>
  );
}

export interface MagneticButtonProps
  extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children?: React.ReactNode;
  activeIndicator?: boolean;
  magneticScale?: number;
  magneticLift?: number;
  disableMagnetic?: boolean;
  showGlassSheen?: boolean;
}

function assignRef<T>(ref: React.ForwardedRef<T>, value: T | null) {
  if (typeof ref === 'function') {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

export const MagneticButton = forwardRef<HTMLButtonElement, MagneticButtonProps>(
  function MagneticButton(
    {
      children,
      activeIndicator = false,
      magneticScale,
      magneticLift,
      disableMagnetic = false,
      showGlassSheen = true,
      disabled = false,
      className = '',
      onFocus,
      onBlur,
      onClick,
      style,
      type = 'button',
      ...rest
    },
    forwardedRef
  ) {
    const innerRef = useRef<HTMLButtonElement | null>(null);
    const cluster = useContext(MagneticClusterContext);
    const reduceMotion = Boolean(useReducedMotion());
    const fallbackPointer = useMotionValue(Infinity);
    const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);

    const pointer = cluster?.pointer ?? fallbackPointer;
    const reach = cluster?.distance ?? 96;
    const targetScale = magneticScale ?? cluster?.maxScale ?? 1.07;
    const targetLift = magneticLift ?? cluster?.lift ?? 2.5;
    const magneticEnabled =
      Boolean(cluster) && !disableMagnetic && !disabled && !reduceMotion;

    const proximity = useTransform(pointer, (clientX) => {
      const el = innerRef.current;
      if (!magneticEnabled || !el || !Number.isFinite(clientX)) return 0;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return 0;
      const center = rect.left + rect.width / 2;
      return Math.max(0, 1 - Math.abs(clientX - center) / reach);
    });

    const rawScale = useTransform(proximity, (p) => {
      if (disabled || reduceMotion) return 1;
      if (isKeyboardFocused && p === 0) return Math.min(targetScale, 1.05);
      return 1 + (targetScale - 1) * p;
    });

    const rawY = useTransform(proximity, (p) => {
      if (disabled || reduceMotion) return 0;
      if (isKeyboardFocused && p === 0) return -Math.min(targetLift, 2);
      return -targetLift * p;
    });

    const springScale = useSpring(rawScale, DOCK_SPRING);
    const springY = useSpring(rawY, DOCK_SPRING);

    useEffect(() => {
      if (disabled) {
        setIsKeyboardFocused(false);
      }
    }, [disabled]);

    const standaloneHover =
      !cluster && !disabled && !reduceMotion
        ? {scale: magneticScale ?? 1.04, y: -(magneticLift ?? 2)}
        : undefined;

    return (
      <motion.button
        ref={(node) => {
          innerRef.current = node;
          assignRef(forwardedRef, node);
        }}
        type={type}
        disabled={disabled}
        onFocus={(event) => {
          try {
            setIsKeyboardFocused(event.currentTarget.matches(':focus-visible'));
          } catch {
            setIsKeyboardFocused(false);
          }
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setIsKeyboardFocused(false);
          onBlur?.(event);
        }}
        onClick={(event) => {
          setIsKeyboardFocused(false);
          onClick?.(event);
        }}
        whileHover={standaloneHover}
        whileTap={!disabled && !reduceMotion ? {scale: 0.94, y: 0} : undefined}
        transition={DOCK_SPRING}
        style={{
          ...style,
          ...(magneticEnabled
            ? {
                scale: springScale,
                y: springY,
                transformOrigin: 'center bottom',
              }
            : undefined),
        }}
        className={`treks-mag-btn relative ${
          showGlassSheen ? 'treks-mag-sheen' : ''
        } ${className}`}
        {...rest}
      >
        {children}
        {activeIndicator && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[3px] left-1/2 -translate-x-1/2 w-3.5 h-[2.5px] rounded-full bg-blue-600 dark:bg-sky-400 shadow-[0_0_6px_rgba(37,99,235,0.45)] dark:shadow-[0_0_6px_rgba(56,189,248,0.55)]"
          />
        )}
      </motion.button>
    );
  }
);
