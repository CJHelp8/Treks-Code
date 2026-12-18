import {useEffect, useState} from 'react';

export function formatAiDuration(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSeconds = safeMs / 1000;
  if (totalSeconds < 60) {
    return `${totalSeconds.toFixed(1)}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const remSeconds = (totalSeconds % 60).toFixed(1).padStart(4, '0');
  return `${minutes}m ${remSeconds}s`;
}

export function useAiElapsedMs(startedAt: number | null | undefined): number {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!startedAt) {
      setElapsedMs(0);
      return;
    }

    const update = () => {
      setElapsedMs(Math.max(0, Date.now() - startedAt));
    };

    update();
    const intervalId = window.setInterval(update, 100);
    return () => window.clearInterval(intervalId);
  }, [startedAt]);

  return elapsedMs;
}
