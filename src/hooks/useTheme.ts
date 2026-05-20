import { useEffect } from 'react';
import { useStore } from '@/store/useStore';

export const useThemeSync = (): void => {
  const systemSettings = useStore((state) => state.systemSettings);

  useEffect(() => {
    if (systemSettings?.theme) {
      const isDark = systemSettings.theme === 'dark';
      document.documentElement.setAttribute('data-theme', systemSettings.theme);
      if (isDark) {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
      }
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
