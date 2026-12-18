import { useState, useEffect, useCallback } from 'react';

export const useQuestionTimer = (initialTargetTime: number = 45, isPaused: boolean = false) => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [targetTime, setTargetTime] = useState(initialTargetTime);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (isActive && !isPaused) {
      interval = setInterval(() => {
        setElapsedTime((time) => time + 1);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isActive, isPaused]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }

    const handleFastForward = (e: Event) => {
      const customEvent = e as CustomEvent<{ seconds?: number }>;
      const secondsToAdd = customEvent.detail?.seconds ?? 60;
      setElapsedTime((prev) => prev + secondsToAdd);
    };

    const handleExpire = () => {
      setElapsedTime((prev) => Math.max(prev, targetTime + 1));
    };

    window.addEventListener('dev:timer-fast-forward', handleFastForward);
    window.addEventListener('dev:timer-expire', handleExpire);

    return () => {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('dev:timer-fast-forward', handleFastForward);
        window.removeEventListener('dev:timer-expire', handleExpire);
      }
    };
  }, [targetTime]);

  const resetTimer = useCallback((newTargetTime?: number) => {
    setElapsedTime(0);
    if (newTargetTime !== undefined) {
      setTargetTime(newTargetTime);
    }
    setIsActive(true);
  }, []);

  const stopTimer = useCallback(() => {
    setIsActive(false);
  }, []);

  const isExceeded = elapsedTime > targetTime;

  return {
    elapsedTime,
    targetTime,
    isExceeded,
    isActive,
    resetTimer,
    stopTimer,
  };
};

