import {useEffect, useLayoutEffect, useRef, useState} from 'react';

interface TooltipState {
  text: string;
  targetRect: DOMRect;
}

export function TooltipLayer() {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [coords, setCoords] = useState<{left: number; top: number; ready: boolean}>({
    left: 0,
    top: 0,
    ready: false,
  });
  const activeElementRef = useRef<HTMLElement | null>(null);
  const showTimerRef = useRef<number | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (showTimerRef.current !== null) {
        window.clearTimeout(showTimerRef.current);
        showTimerRef.current = null;
      }
    };

    const hideTooltip = () => {
      clearTimer();
      activeElementRef.current = null;
      setTooltip(null);
    };

    const showForElement = (el: HTMLElement, immediate: boolean) => {
      const text = el.getAttribute('data-tooltip')?.trim();
      if (!text) {
        hideTooltip();
        return;
      }
      clearTimer();
      activeElementRef.current = el;

      const applyShow = () => {
        if (!el.isConnected) {
          hideTooltip();
          return;
        }
        const liveText = el.getAttribute('data-tooltip')?.trim();
        if (!liveText) {
          hideTooltip();
          return;
        }
        setTooltip({
          text: liveText,
          targetRect: el.getBoundingClientRect(),
        });
      };

      if (immediate) {
        applyShow();
      } else {
        showTimerRef.current = window.setTimeout(applyShow, 130);
      }
    };

    const handleMouseOver = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const host = target?.closest<HTMLElement>('[data-tooltip]') ?? null;
      if (!host) {
        if (activeElementRef.current) {
          hideTooltip();
        }
        return;
      }
      if (host === activeElementRef.current) {
        return;
      }
      const hadActive = Boolean(activeElementRef.current);
      showForElement(host, hadActive);
    };

    const handleMouseOut = (event: MouseEvent) => {
      const current = activeElementRef.current;
      if (!current) return;
      const related = event.relatedTarget instanceof Element ? event.relatedTarget : null;
      if (related && (current.contains(related) || related.closest('[data-tooltip]') === current)) {
        return;
      }
      if (related && related.closest('[data-tooltip]')) {
        return;
      }
      hideTooltip();
    };

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (!target) return;
      let isKeyboardFocus = false;
      try {
        isKeyboardFocus = target.matches(':focus-visible');
      } catch {
        isKeyboardFocus = false;
      }
      if (!isKeyboardFocus) return;
      const host = target.closest<HTMLElement>('[data-tooltip]');
      if (host) {
        showForElement(host, true);
      }
    };

    const handleFocusOut = () => {
      hideTooltip();
    };

    const handlePointerDown = () => {
      hideTooltip();
    };

    const handleScroll = () => {
      if (activeElementRef.current) {
        hideTooltip();
      }
    };

    const handleKeyDown = () => {
      if (activeElementRef.current) {
        hideTooltip();
      }
    };

    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('scroll', handleScroll, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', hideTooltip);

    return () => {
      clearTimer();
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', hideTooltip);
    };
  }, []);

  useLayoutEffect(() => {
    if (!tooltip || !tooltipRef.current) {
      setCoords((prev) => (prev.ready ? {...prev, ready: false} : prev));
      return;
    }
    const tipRect = tooltipRef.current.getBoundingClientRect();
    const {targetRect} = tooltip;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;
    const gap = 8;

    const centeredLeft = targetRect.left + targetRect.width / 2 - tipRect.width / 2;
    const clampedLeft = Math.max(
      margin,
      Math.min(vw - tipRect.width - margin, centeredLeft)
    );

    const preferBelow = targetRect.top < 116 || targetRect.top < tipRect.height + gap + margin;
    let nextTop: number;
    if (preferBelow) {
      const belowTop = targetRect.bottom + gap;
      if (belowTop + tipRect.height + margin <= vh) {
        nextTop = belowTop;
      } else {
        nextTop = Math.max(margin, targetRect.top - tipRect.height - gap);
      }
    } else {
      const aboveTop = targetRect.top - tipRect.height - gap;
      if (aboveTop >= margin) {
        nextTop = aboveTop;
      } else {
        nextTop = Math.min(vh - tipRect.height - margin, targetRect.bottom + gap);
      }
    }

    setCoords({
      left: Math.round(clampedLeft),
      top: Math.round(nextTop),
      ready: true,
    });
  }, [tooltip]);

  if (!tooltip) return null;

  return (
    <div
      ref={tooltipRef}
      role="tooltip"
      style={{
        left: `${coords.left}px`,
        top: `${coords.top}px`,
        opacity: coords.ready ? 1 : 0,
      }}
      className="pointer-events-none fixed z-[90] max-w-[min(280px,calc(100vw-16px))] px-2.5 py-1.5 rounded-lg bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[11px] font-medium leading-tight shadow-lg border border-neutral-800/30 dark:border-neutral-300/80 transition-opacity duration-100 select-none"
    >
      {tooltip.text}
    </div>
  );
}
