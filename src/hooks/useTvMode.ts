import { useCallback, useEffect, useState } from 'react';
import {
  resolveInitialTvMode,
  saveTvPreference,
} from '../lib/tvDetection';

export function useTvMode() {
  const [{ isTvMode, isAutoDetectedTv }, setState] = useState(() =>
    resolveInitialTvMode()
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isTvMode) {
      root.dataset.tvMode = 'true';
    } else {
      delete root.dataset.tvMode;
    }
    return () => {
      delete root.dataset.tvMode;
    };
  }, [isTvMode]);

  const setTvMode = useCallback((enabled: boolean) => {
    saveTvPreference(enabled);
    setState((prev) => ({ ...prev, isTvMode: enabled }));
  }, []);

  const toggleTvMode = useCallback(() => {
    setState((prev) => {
      const next = !prev.isTvMode;
      saveTvPreference(next);
      return { ...prev, isTvMode: next };
    });
  }, []);

  return {
    isTvMode,
    isAutoDetectedTv,
    setTvMode,
    toggleTvMode,
  };
}
