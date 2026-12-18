import React, {useEffect, useRef, useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {
  playScottDropSound,
  playScottGrabSound,
  playScottHappySound,
  playScottWiggleSound,
  speakScottPhrase,
} from '../utils/sound';

export const SCOTT_IMAGE_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-12-12_at_13.19.30__1__8780fb20.jpeg';

export type ScottMood = 'idle' | 'working' | 'happy' | 'error';
export type ScottSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface ScottMascotProps {
  size?: ScottSize;
  mood?: ScottMood;
  showShadow?: boolean;
  interactive?: boolean;
  className?: string;
  label?: string;
}

const SIZE_CLASSES: Record<ScottSize, string> = {
  xs: 'w-4 h-4',
  sm: 'w-5 h-5',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
};

const SHADOW_SIZE_CLASSES: Record<ScottSize, string> = {
  xs: 'w-3 h-0.5 mt-0.5',
  sm: 'w-4 h-1 mt-0.5',
  md: 'w-6 h-1 mt-0.5',
  lg: 'w-9 h-1.5 mt-0.5',
  xl: 'w-12 h-2 mt-1',
};

let cachedCutoutUrl: string | null = null;
let cutoutLoadPromise: Promise<string | null> | null = null;

function buildTransparentScottCutout(): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  if (cachedCutoutUrl) {
    return Promise.resolve(cachedCutoutUrl);
  }
  if (cutoutLoadPromise) {
    return cutoutLoadPromise;
  }

  cutoutLoadPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(null);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', {willReadFrequently: true});
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isOuterBlack = (idx: number) => {
          const offset = idx * 4;
          const maxCh = Math.max(data[offset], data[offset + 1], data[offset + 2]);
          return maxCh <= 36;
        };

        const enqueueIfBlack = (x: number, y: number) => {
          const idx = y * w + x;
          if (!visited[idx] && isOuterBlack(idx)) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x += 1) {
          enqueueIfBlack(x, 0);
          enqueueIfBlack(x, h - 1);
        }
        for (let y = 1; y < h - 1; y += 1) {
          enqueueIfBlack(0, y);
          enqueueIfBlack(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const offset = idx * 4;
          data[offset + 3] = 0;

          const x = idx % w;
          const y = (idx - x) / w;

          if (x > 0) enqueueIfBlack(x - 1, y);
          if (x + 1 < w) enqueueIfBlack(x + 1, y);
          if (y > 0) enqueueIfBlack(x, y - 1);
          if (y + 1 < h) enqueueIfBlack(x, y + 1);
        }

        // Anti-alias dark JPEG fringe pixels touching the cleared background
        for (let y = 1; y < h - 1; y += 1) {
          for (let x = 1; x < w - 1; x += 1) {
            const idx = y * w + x;
            if (visited[idx]) continue;

            const hasClearedNeighbor =
              visited[idx - 1] ||
              visited[idx + 1] ||
              visited[idx - w] ||
              visited[idx + w];

            if (!hasClearedNeighbor) continue;

            const offset = idx * 4;
            const maxCh = Math.max(data[offset], data[offset + 1], data[offset + 2]);
            if (maxCh < 110) {
              const t = Math.max(0, Math.min(1, (maxCh - 36) / 74));
              data[offset + 3] = Math.round(t * 255);
              // Gently lift dark fringe toward soft sky-blue silhouette
              data[offset] = Math.min(255, Math.round(data[offset] + (1 - t) * 90));
              data[offset + 1] = Math.min(255, Math.round(data[offset + 1] + (1 - t) * 120));
              data[offset + 2] = Math.min(255, Math.round(data[offset + 2] + (1 - t) * 145));
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        // Tightly crop transparent outer padding
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < h; y += 1) {
          for (let x = 0; x < w; x += 1) {
            const alpha = data[(y * w + x) * 4 + 3];
            if (alpha > 12) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          resolve(null);
          return;
        }

        const pad = 6;
        const sx = Math.max(0, minX - pad);
        const sy = Math.max(0, minY - pad);
        const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
        const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
        const side = Math.max(sw, sh);

        const outCanvas = document.createElement('canvas');
        outCanvas.width = side;
        outCanvas.height = side;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(null);
          return;
        }

        const dx = Math.round((side - sw) / 2);
        const dy = Math.round((side - sh) / 2);
        outCtx.drawImage(canvas, sx, sy, sw, sh, dx, dy, sw, sh);

        cachedCutoutUrl = outCanvas.toDataURL('image/png');
        resolve(cachedCutoutUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = SCOTT_IMAGE_SRC;
  });

  return cutoutLoadPromise;
}

function useScottCutoutUrl(): string | null {
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(cachedCutoutUrl);

  useEffect(() => {
    if (cachedCutoutUrl) {
      setCutoutUrl(cachedCutoutUrl);
      return;
    }
    let cancelled = false;
    void buildTransparentScottCutout().then((result) => {
      if (!cancelled && result) {
        setCutoutUrl(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return cutoutUrl;
}

export function ScottMascot({
  size = 'md',
  mood = 'idle',
  showShadow = false,
  interactive = false,
  className = '',
  label = 'Scott, mascote da Treks AI',
}: ScottMascotProps) {
  const cutoutUrl = useScottCutoutUrl();
  const [imgFailed, setImgFailed] = useState(false);
  const [hopBurst, setHopBurst] = useState(0);
  const reduceMotion = Boolean(useReducedMotion());

  const effectiveMood: ScottMood = hopBurst > 0 ? 'happy' : mood;
  const isCompact = size === 'xs' || size === 'sm';

  const bodyAnimate = reduceMotion
    ? {}
    : effectiveMood === 'happy'
    ? {
        y: [0, -8, 0, -4, 0],
        rotate: [0, -9, 9, -4, 0],
        scaleX: [1, 0.94, 1.07, 0.98, 1],
        scaleY: [1, 1.09, 0.92, 1.04, 1],
      }
    : effectiveMood === 'working'
    ? {
        y: isCompact ? [0, -2.5, 0] : [0, -5, 0],
        rotate: isCompact ? [-4, 4, -4] : [-5, 5, -5],
        scaleX: [1, 0.96, 1.04, 1],
        scaleY: [1, 1.05, 0.96, 1],
      }
    : effectiveMood === 'error'
    ? {
        rotate: [-3, 3, -2, 0],
        y: [0, 1, 0],
      }
    : {
        y: isCompact ? [0, -1.5, 0] : [0, -3, 0],
        rotate: isCompact ? [-1.5, 1.5, -1.5] : [-2, 2, -2],
        scaleX: [1, 0.985, 1.015, 1],
        scaleY: [1, 1.025, 0.985, 1],
      };

  const bodyTransition = reduceMotion
    ? {duration: 0}
    : effectiveMood === 'happy'
    ? {duration: 0.65, ease: [0.22, 1, 0.36, 1] as const}
    : effectiveMood === 'working'
    ? {duration: 0.95, repeat: Infinity, ease: 'easeInOut' as const}
    : effectiveMood === 'error'
    ? {duration: 0.45, ease: 'easeOut' as const}
    : {duration: 3.1, repeat: Infinity, ease: 'easeInOut' as const};

  const shadowAnimate = reduceMotion
    ? {}
    : effectiveMood === 'happy'
    ? {scaleX: [1, 0.72, 1.05, 0.85, 1], opacity: [0.32, 0.16, 0.34, 0.22, 0.32]}
    : effectiveMood === 'working'
    ? {scaleX: [1, 0.78, 1], opacity: [0.34, 0.18, 0.34]}
    : {scaleX: [1, 0.88, 1], opacity: [0.28, 0.18, 0.28]};

  const handleClick = () => {
    if (!interactive) return;
    playScottHappySound(0.5);
    setHopBurst((prev) => prev + 1);
    window.setTimeout(() => {
      setHopBurst((prev) => Math.max(0, prev - 1));
    }, 700);
  };

  return (
    <span
      onClick={interactive ? handleClick : undefined}
      title={interactive ? 'Scott (clique para animar)' : undefined}
      className={`relative inline-flex flex-col items-center justify-center select-none shrink-0 ${
        interactive ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <motion.span
        key={`scott-${hopBurst > 0 ? 'happy' : effectiveMood}`}
        animate={bodyAnimate}
        transition={bodyTransition}
        whileHover={interactive && !reduceMotion ? {scale: 1.09, y: -2} : undefined}
        whileTap={interactive && !reduceMotion ? {scale: 0.91, y: 2} : undefined}
        className={`relative inline-flex items-center justify-center ${SIZE_CLASSES[size]} origin-bottom`}
      >
        {imgFailed ? (
          <span
            aria-label={label}
            className="w-full h-full rounded-full bg-sky-200 dark:bg-sky-800 border border-sky-300 dark:border-sky-700 inline-flex items-center justify-center text-[10px] font-bold text-sky-900 dark:text-sky-100"
          >
            S
          </span>
        ) : (
          <img
            src={cutoutUrl ?? SCOTT_IMAGE_SRC}
            alt={label}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-contain pointer-events-none ${
              cutoutUrl ? '' : 'rounded-full bg-neutral-950'
            }`}
          />
        )}
      </motion.span>

      {showShadow && (
        <motion.span
          aria-hidden="true"
          animate={shadowAnimate}
          transition={bodyTransition}
          className={`${SHADOW_SIZE_CLASSES[size]} rounded-full bg-neutral-900/25 dark:bg-black/55 blur-[1.5px] pointer-events-none`}
        />
      )}
    </span>
  );
}

const ROAMING_ACTIONS = [
  'Andando pelo editor...',
  'Ajustando detalhes...',
  'Trabalhando no pedido...',
  'Conferindo cada linha...',
];

const SCOTT_PROTEST_LINES = [
  'Ei! Não faz isso comigo!',
  'Ei, me solta! Tô trabalhando!',
  'Calma aí, tô ficando tonto!',
  'Ei! Para de me balançar!',
  'Ei, meu código vai cair!',
  'Ei! Me coloca no chão!',
];

const SCOTT_RECOVERY_LINES = [
  'Ufa... voltando ao trabalho!',
  'Ok, de volta ao código!',
];

export function ScottRoamingWorker({
  active,
  stepLabel,
  soundVolume = 0.65,
}: {
  active: boolean;
  stepLabel?: string | null;
  soundVolume?: number;
}) {
  const cutoutUrl = useScottCutoutUrl();
  const [imgFailed, setImgFailed] = useState(false);
  const [actionIdx, setActionIdx] = useState(0);
  const [isGrabbed, setIsGrabbed] = useState(false);
  const [speechText, setSpeechText] = useState<string | null>(null);
  const reduceMotion = Boolean(useReducedMotion());

  const actorRef = useRef<HTMLDivElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  const soundVolRef = useRef(soundVolume);
  soundVolRef.current = soundVolume;

  const physicsRef = useRef({
    x: 200,
    y: 0,
    vy: 0,
    dir: -1,
    phase: 0,
    mode: 'walk' as 'walk' | 'tinker' | 'grabbed' | 'falling',
    modeElapsed: 0,
    nextWalkSpan: 2.8,
    grabTilt: 0,
    dragDistSinceLine: 0,
    lastWiggleSfxAt: 0,
    lastVoiceAt: 0,
    protestIdx: 0,
  });

  const dragPointerRef = useRef<{
    pointerId: number;
    lastClientX: number;
    lastClientY: number;
  } | null>(null);
  const speechTimeoutRef = useRef<number | null>(null);

  const showTemporarySpeech = (line: string, durationMs = 2000, speak = false) => {
    setSpeechText(line);
    if (speechTimeoutRef.current !== null) {
      window.clearTimeout(speechTimeoutRef.current);
    }
    speechTimeoutRef.current = window.setTimeout(() => {
      setSpeechText(null);
      speechTimeoutRef.current = null;
    }, durationMs);

    if (speak) {
      const now = Date.now();
      if (now - physicsRef.current.lastVoiceAt > 1450) {
        physicsRef.current.lastVoiceAt = now;
        speakScottPhrase(line, soundVolRef.current);
      }
    }
  };

  useEffect(() => {
    if (!active) {
      setActionIdx(0);
      setIsGrabbed(false);
      setSpeechText(null);
      dragPointerRef.current = null;
      if (speechTimeoutRef.current !== null) {
        window.clearTimeout(speechTimeoutRef.current);
        speechTimeoutRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      return;
    }

    playScottHappySound(Math.min(0.45, soundVolRef.current));

    const timer = window.setInterval(() => {
      setActionIdx((prev) => (prev + 1) % ROAMING_ACTIONS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const getBounds = () => {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
      const minX = 16;
      const maxX = Math.max(120, vw - 92);
      const minY = -Math.max(120, vh - 140);
      return {minX, maxX, minY};
    };

    const initialBounds = getBounds();
    const state = physicsRef.current;
    state.x = Math.max(initialBounds.minX, initialBounds.maxX - 80);
    state.y = 0;
    state.vy = 0;
    state.dir = -1;
    state.phase = 0;
    state.mode = 'walk';
    state.modeElapsed = 0;
    state.grabTilt = 0;

    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const s = physicsRef.current;
      s.modeElapsed += dt;

      const {minX, maxX, minY} = getBounds();

      if (s.mode === 'grabbed') {
        s.phase += dt * 16;
        s.grabTilt *= Math.pow(0.04, dt);
        s.x = Math.max(minX, Math.min(maxX, s.x));
        s.y = Math.max(minY, Math.min(0, s.y));
      } else if (s.mode === 'falling') {
        s.vy += 1850 * dt;
        s.y += s.vy * dt;
        s.phase += dt * 10;
        if (s.y >= 0) {
          s.y = 0;
          s.vy = 0;
          s.mode = 'tinker';
          s.modeElapsed = 0;
          playScottDropSound(soundVolRef.current);
        }
      } else if (!reduceMotion) {
        if (s.mode === 'walk') {
          const speed = 82;
          s.x += s.dir * speed * dt;
          s.phase += dt * 9.5;

          if (s.x <= minX) {
            s.x = minX;
            s.dir = 1;
            s.mode = 'tinker';
            s.modeElapsed = 0;
          } else if (s.x >= maxX) {
            s.x = maxX;
            s.dir = -1;
            s.mode = 'tinker';
            s.modeElapsed = 0;
          } else if (s.modeElapsed >= s.nextWalkSpan) {
            s.mode = 'tinker';
            s.modeElapsed = 0;
          }
        } else {
          s.phase += dt * 6.5;
          if (s.modeElapsed >= 1.35) {
            s.mode = 'walk';
            s.modeElapsed = 0;
            s.nextWalkSpan = 2.2 + Math.random() * 1.8;
            if (Math.random() < 0.25 && s.x > minX + 90 && s.x < maxX - 90) {
              s.dir *= -1;
            }
          }
        }
      }

      const bounceY =
        s.mode === 'grabbed'
          ? Math.sin(s.phase) * 2.5
          : s.mode === 'falling' || reduceMotion
          ? 0
          : s.mode === 'walk'
          ? -Math.abs(Math.sin(s.phase)) * 7
          : -Math.abs(Math.sin(s.phase * 0.8)) * 3.5;

      const tilt =
        s.mode === 'grabbed'
          ? s.grabTilt + Math.sin(s.phase) * 9
          : s.mode === 'falling'
          ? Math.sin(s.phase * 1.4) * 10
          : reduceMotion
          ? 0
          : s.mode === 'walk'
          ? Math.sin(s.phase) * 7
          : Math.sin(s.phase * 1.6) * 9;

      const stretchY =
        s.mode === 'grabbed'
          ? 1.04 + Math.sin(s.phase) * 0.04
          : reduceMotion
          ? 1
          : s.mode === 'walk'
          ? 1 + Math.abs(Math.sin(s.phase)) * 0.04
          : 1 + Math.sin(s.phase * 1.4) * 0.035;
      const stretchX = 1 / Math.sqrt(stretchY);

      if (actorRef.current) {
        actorRef.current.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(
          1
        )}px, 0px)`;
      }
      if (spriteRef.current) {
        spriteRef.current.style.transform = `translate3d(0px, ${bounceY.toFixed(
          2
        )}px, 0px) rotate(${tilt.toFixed(2)}deg) scaleX(${(
          s.dir * stretchX
        ).toFixed(3)}) scaleY(${stretchY.toFixed(3)})`;
      }
      if (shadowRef.current) {
        const heightLift = Math.min(1, (Math.abs(s.y) + Math.abs(bounceY)) / 140);
        const shScale = Math.max(0.35, 1 - heightLift * 0.55);
        const shOpacity = Math.max(0.08, 0.34 - heightLift * 0.24);
        shadowRef.current.style.transform = `translate3d(0px, ${(-s.y).toFixed(
          1
        )}px, 0px) scaleX(${shScale.toFixed(3)})`;
        shadowRef.current.style.opacity = shOpacity.toFixed(3);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, reduceMotion]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    event.stopPropagation();

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // ignore if capture unavailable
    }

    const s = physicsRef.current;
    s.mode = 'grabbed';
    s.vy = 0;
    s.dragDistSinceLine = 0;
    dragPointerRef.current = {
      pointerId: event.pointerId,
      lastClientX: event.clientX,
      lastClientY: event.clientY,
    };

    setIsGrabbed(true);
    playScottGrabSound(soundVolRef.current);

    const line = SCOTT_PROTEST_LINES[s.protestIdx % SCOTT_PROTEST_LINES.length];
    s.protestIdx += 1;
    showTemporarySpeech(line, 2400, true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragPointerRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.lastClientX;
    const dy = event.clientY - drag.lastClientY;
    drag.lastClientX = event.clientX;
    drag.lastClientY = event.clientY;

    const s = physicsRef.current;
    s.x += dx;
    s.y += dy;
    if (Math.abs(dx) > 1.2) {
      s.dir = dx > 0 ? 1 : -1;
    }
    s.grabTilt = Math.max(-28, Math.min(28, s.grabTilt + dx * 0.85));

    const dist = Math.hypot(dx, dy);
    s.dragDistSinceLine += dist;

    const now = Date.now();
    if (dist > 4 && now - s.lastWiggleSfxAt > 280) {
      s.lastWiggleSfxAt = now;
      playScottWiggleSound(soundVolRef.current);
    }

    if (s.dragDistSinceLine > 150) {
      s.dragDistSinceLine = 0;
      const line = SCOTT_PROTEST_LINES[s.protestIdx % SCOTT_PROTEST_LINES.length];
      s.protestIdx += 1;
      showTemporarySpeech(line, 2400, true);
    }
  };

  const handlePointerRelease = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragPointerRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragPointerRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // ignore
    }

    setIsGrabbed(false);
    const s = physicsRef.current;
    if (s.y < -2) {
      s.mode = 'falling';
      s.vy = 120;
    } else {
      s.y = 0;
      s.mode = 'tinker';
      s.modeElapsed = 0;
      playScottDropSound(soundVolRef.current);
    }

    const recovery =
      SCOTT_RECOVERY_LINES[s.protestIdx % SCOTT_RECOVERY_LINES.length];
    showTemporarySpeech(recovery, 1600, false);
  };

  const caption = speechText || stepLabel?.trim() || ROAMING_ACTIONS[actionIdx];

  if (!active) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 pointer-events-none select-none overflow-visible">
      <div
        ref={actorRef}
        role="button"
        tabIndex={0}
        aria-label="Agarrar e mover o Scott"
        title="Segure e mexa o Scott"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerRelease}
        onPointerCancel={handlePointerRelease}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            playScottGrabSound(soundVolRef.current);
            const line =
              SCOTT_PROTEST_LINES[
                physicsRef.current.protestIdx % SCOTT_PROTEST_LINES.length
              ];
            physicsRef.current.protestIdx += 1;
            showTemporarySpeech(line, 2200, true);
          }
        }}
        className={`pointer-events-auto touch-none w-16 inline-flex flex-col items-center will-change-transform focus:outline-none ${
          isGrabbed ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className={`treks-glass-popover mb-1.5 px-2.5 py-1 rounded-xl border text-[10.5px] font-medium whitespace-nowrap max-w-[230px] truncate shadow-sm transition-colors ${
            isGrabbed
              ? 'border-amber-400/60 dark:border-amber-500/50 text-amber-900 dark:text-amber-200'
              : 'text-neutral-800 dark:text-neutral-100'
          }`}
        >
          {caption}
        </div>
        <div
          ref={spriteRef}
          className="w-14 h-14 flex items-center justify-center origin-bottom will-change-transform"
        >
          {imgFailed ? (
            <span className="w-11 h-11 rounded-full bg-sky-200 dark:bg-sky-800 border border-sky-300 dark:border-sky-700 inline-flex items-center justify-center text-sm font-bold text-sky-900 dark:text-sky-100">
              S
            </span>
          ) : (
            <img
              src={cutoutUrl ?? SCOTT_IMAGE_SRC}
              alt="Scott trabalhando"
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-contain pointer-events-none ${
                cutoutUrl ? '' : 'rounded-full bg-neutral-950'
              }`}
            />
          )}
        </div>
        <div
          ref={shadowRef}
          className="w-10 h-1.5 mt-0.5 rounded-full bg-neutral-900/30 dark:bg-black/60 blur-[2px] pointer-events-none will-change-transform"
        />
      </div>
    </div>
  );
}

