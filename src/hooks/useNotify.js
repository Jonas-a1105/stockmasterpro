import { useCallback } from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from 'react-i18next';
import { NOTIFICATION_TYPES } from '../components/shared/NotificationCard/NotificationCard';

/**
 * Universal hook for triggering Matte BI notifications.
 * Handles translations and default titles automatically.
 */
export const useNotify = () => {
  const { t } = useTranslation();
  const addNotification = useStore(state => state.addNotification);

  const notify = useCallback((title, message, type = 'info') => {
    // Determine title: if translation key exists, use it; otherwise use raw string or default
    const resolvedTitle = t(title) || title || t(NOTIFICATION_TYPES[type]?.defaultTitle) || 'Info';
    
    // Determine message: if translation key exists, translate it
    const resolvedMessage = t(message) || message;
    
    addNotification(resolvedTitle, resolvedMessage, type);
  }, [addNotification, t]);

  return {
    success: (title, msg) => notify(title, msg, 'success'),
    error: (title, msg) => notify(title, msg, 'error'),
    alert: (title, msg) => notify(title, msg, 'alert'),
    mail: (title, msg) => notify(title, msg, 'mail'),
    info: (title, msg) => notify(title, msg, 'info'),
    // Flexible method
    custom: notify
  };
};
