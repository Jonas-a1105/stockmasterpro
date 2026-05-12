import { useEffect } from 'react';
import { useStore } from '@/store/useStore';

export const useThemeSync = (): void => {
  const systemSettings = useStore((state) => state.systemSettings);

  useEffect(() => {
    if (systemSettings?.theme) {
      document.documentElement.setAttribute('data-theme', systemSettings.theme);
      console.log('[Theme] Applied theme:', systemSettings.theme);
    }
  }, [systemSettings?.theme]);
};

interface ThemeReturn {
  theme: string;
  isDark: boolean;
  isLight: boolean;
}

export const useTheme = (): ThemeReturn => {
  const systemSettings = useStore((state) => state.systemSettings);
  const currentTheme = systemSettings?.theme || 'dark';

  return {
    theme: currentTheme,
    isDark: currentTheme === 'dark',
    isLight: currentTheme === 'light',
  };
};
