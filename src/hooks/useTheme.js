import { useEffect } from 'react';
import { useStore } from '@/store/useStore.js';

export const useThemeSync = () => {
  const systemSettings = useStore(state => state.systemSettings);

  useEffect(() => {
    if (systemSettings?.theme) {
      document.documentElement.setAttribute('data-theme', systemSettings.theme);
      console.log('[Theme] Applied theme:', systemSettings.theme);
    }
  }, [systemSettings?.theme]);
};

export const useTheme = () => {
  const systemSettings = useStore(state => state.systemSettings);
  const currentTheme = systemSettings?.theme || 'dark';

  return {
    theme: currentTheme,
    isDark: currentTheme === 'dark',
    isLight: currentTheme === 'light',
  };
};