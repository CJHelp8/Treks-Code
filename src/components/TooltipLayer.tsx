import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';

interface TooltipState {
  text: string;
  targetRect: DOMRect;
}

const SHORTCUT_KEY_PATTERN =
  /^(?:[1-5]\s*·\s*)?(?:Ctrl|Cmd|Meta|Alt|Option|Shift|Esc|Enter|Tab|Space|⌘|⌥|⇧|⌃|F[1-9]|F1[0-2])(?:\s*[+·]\s*.*)?$/i;

function splitTooltipText(rawText: string): {label: string; shortcut: string | null} {
  const match = rawText.match(/^(.*?)\s*\(([^()]+)\)$/);
  if (!match) {
    return {label: rawText, shortcut: null};
  }
  const label = match[1].trim();
  const candidate = match[2].trim();
  if (!label || !SHORTCUT_KEY_PATTERN.test(candidate)) {
    return {label: rawText, shortcut: null};
  }
  return {label, shortcut: candidate};
}

const WORD_CHAR_REGEX = /\p{L}/u;

function isElementVisuallyHidden(node: Element): boolean {
  if (node.getAttribute('aria-hidden') === 'true') {
    return true;
  }
  const style = window.getComputedStyle(node);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    parseFloat(style.opacity) <= 0.01
  ) {
    return true;
  }
  const rect = node.getBoundingClientRect();
  if (rect.width <= 2 || rect.height <= 2) {
    return true;
  }
  return false;
}

function hasVisibleWordText(el: HTMLElement): boolean {
  if (el instanceof HTMLInputElement) {
    const inputType = el.type?.toLowerCase();
    if (
      inputType !== 'range' &&
      inputType !== 'color' &&
      inputType !== 'checkbox' &&
      inputType !== 'radio'
    ) {
      const visibleText = (el.value || el.placeholder || '').trim();
      if (WORD_CHAR_REGEX.test(visibleText)) {
        return true;
      }
    }
  }
  if (el instanceof HTMLTextAreaElement) {
    const visibleText = (el.value || el.placeholder || '').trim();
    if (WORD_CHAR_REGEX.test(visibleText)) {
      return true;
    }
  }

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let current: Node | null = walker.nextNode();
  while (current) {
    const value = current.nodeValue?.trim();
    if (value && WORD_CHAR_REGEX.test(value)) {
      let ancestor: HTMLElement | null = current.parentElement;
      let hidden = false;
      while (ancestor && ancestor !== el.parentElement) {
        if (isElementVisuallyHidden(ancestor)) {
          hidden = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (!hidden) {
        return true;
      }
    }
    current = walker.nextNode();
  }

  return false;
}

export function TooltipLayer() {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    arrowLeft: number;
    preferBelow: boolean;
    ready: boolean;
  }>({
    left: 0,
    top: 0,
    arrowLeft: 0,
    preferBelow: false,
    ready: false,
  });
  const activeElementRef = useRef<HTMLElement | null>(null);
  const showTimerRef = useRef<number | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const reduceMotion = Boolean(useReducedMotion());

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
      if (!text || hasVisibleWordText(el)) {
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
        if (!liveText || hasVisibleWordText(el)) {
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
        showTimerRef.current = window.setTimeout(applyShow, 95);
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
    const gap = 9;

    const targetCenter = targetRect.left + targetRect.width / 2;
    const centeredLeft = targetCenter - tipRect.width / 2;
    const clampedLeft = Math.max(
      margin,
      Math.min(vw - tipRect.width - margin, centeredLeft)
    );

    const arrowLeft = Math.max(
      12,
      Math.min(tipRect.width - 12, targetCenter - clampedLeft)
    );

    const preferBelow = targetRect.top < 116 || targetRect.top < tipRect.height + gap + margin;
    let nextTop: number;
    let resolvedBelow = preferBelow;
    if (preferBelow) {
      const belowTop = targetRect.bottom + gap;
      if (belowTop + tipRect.height + margin <= vh) {
        nextTop = belowTop;
      } else {
        nextTop = Math.max(margin, targetRect.top - tipRect.height - gap);
        resolvedBelow = false;
      }
    } else {
      const aboveTop = targetRect.top - tipRect.height - gap;
      if (aboveTop >= margin) {
        nextTop = aboveTop;
      } else {
        nextTop = Math.min(vh - tipRect.height - margin, targetRect.bottom + gap);
        resolvedBelow = true;
      }
    }

    setCoords({
      left: Math.round(clampedLeft),
      top: Math.round(nextTop),
      arrowLeft: Math.round(arrowLeft),
      preferBelow: resolvedBelow,
      ready: true,
    });
  }, [tooltip]);

  const parsed = tooltip ? splitTooltipText(tooltip.text) : null;

  return (
    <AnimatePresence>
      {tooltip && parsed && (
        <motion.div
          key={tooltip.text}
          ref={tooltipRef}
          role="tooltip"
          initial={
            reduceMotion
              ? {opacity: 1}
              : {
                  opacity: 0,
                  y: coords.preferBelow ? -5 : 6,
                  scale: 0.94,
                }
          }
          animate={{opacity: coords.ready ? 1 : 0, y: 0, scale: 1}}
          exit={
            reduceMotion
              ? {opacity: 0}
              : {opacity: 0, y: coords.preferBelow ? -4 : 5, scale: 0.95}
          }
          transition={
            reduceMotion
              ? {duration: 0.01}
              : {type: 'spring', stiffness: 520, damping: 34, mass: 0.55}
          }
          style={{
            left: `${coords.left}px`,
            top: `${coords.top}px`,
          }}
          className="pointer-events-none fixed z-[90] max-w-[min(300px,calc(100vw-16px))] px-2.5 py-1.5 rounded-xl treks-glass-popover text-neutral-900 dark:text-neutral-100 text-[11px] font-medium leading-tight border select-none inline-flex items-center gap-1.5"
        >
          <span>{parsed.label}</span>
          {parsed.shortcut && (
            <kbd className="px-1.5 py-0.5 rounded-md bg-black/[0.06] dark:bg-white/[0.12] border border-black/[0.06] dark:border-white/[0.1] text-[10px] font-mono font-semibold tracking-tight text-neutral-800 dark:text-neutral-100 whitespace-nowrap">
              {parsed.shortcut}
            </kbd>
          )}
          {coords.ready && (
            <span
              aria-hidden="true"
              style={{left: `${coords.arrowLeft}px`}}
              className={`absolute -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-white/95 dark:bg-neutral-900/95 ${
                coords.preferBelow
                  ? '-top-[5px] border-l border-t border-black/[0.08] dark:border-white/[0.16]'
                  : '-bottom-[5px] border-r border-b border-black/[0.08] dark:border-white/[0.16]'
              }`}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
