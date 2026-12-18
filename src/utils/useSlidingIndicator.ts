import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';

interface IndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function useSlidingIndicator<T extends string>(
  activeKey: T,
  recalcKey?: unknown
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<T, HTMLElement>>(new Map());
  const hasMeasuredRef = useRef(false);
  const [rect, setRect] = useState<IndicatorRect | null>(null);
  const [animate, setAnimate] = useState(false);

  const registerItem = useCallback(
    (key: T) => (element: HTMLElement | null) => {
      if (element) {
        itemRefs.current.set(key, element);
      } else {
        itemRefs.current.delete(key);
      }
    },
    []
  );

  const measure = useCallback(
    (shouldAnimate: boolean) => {
      const el = itemRefs.current.get(activeKey);
      if (!el) {
        hasMeasuredRef.current = false;
        setRect(null);
        return;
      }

      const next: IndicatorRect = {
        left: el.offsetLeft,
        top: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      };

      setAnimate(shouldAnimate && hasMeasuredRef.current);
      hasMeasuredRef.current = true;
      setRect((prev) => {
        if (
          prev &&
          prev.left === next.left &&
          prev.top === next.top &&
          prev.width === next.width &&
          prev.height === next.height
        ) {
          return prev;
        }
        return next;
      });
    },
    [activeKey]
  );

  useLayoutEffect(() => {
    measure(true);
  }, [measure, recalcKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      measure(false);
    });
    observer.observe(container);
    for (const item of itemRefs.current.values()) {
      observer.observe(item);
    }

    return () => observer.disconnect();
  }, [measure, recalcKey]);

  const indicatorStyle: React.CSSProperties = rect
    ? {
        transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        opacity: 1,
        transition: animate
          ? 'transform 240ms cubic-bezier(0.35, 0.8, 0.5, 1), width 240ms cubic-bezier(0.35, 0.8, 0.5, 1), height 240ms cubic-bezier(0.35, 0.8, 0.5, 1), opacity 180ms ease-out'
          : 'opacity 180ms ease-out',
      }
    : {
        opacity: 0,
      };

  return {
    containerRef,
    registerItem,
    indicatorStyle,
    hasIndicator: rect !== null,
  };
}
