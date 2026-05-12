import { useCallback } from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from 'react-i18next';

type NotificationType = 'info' | 'success' | 'error' | 'alert' | 'warning' | 'mail';

const NOTIFICATION_TYPES: Record<NotificationType, { defaultTitle: string }> = {
  info: { defaultTitle: 'Info' },
  success: { defaultTitle: 'Éxito' },
  error: { defaultTitle: 'Error' },
  alert: { defaultTitle: 'Alerta' },
  warning: { defaultTitle: 'Advertencia' },
  mail: { defaultTitle: 'Mensaje' },
};

export const useNotify = () => {
  const { t } = useTranslation();
  const addNotification = useStore((state) => state.addNotification);

  const notify = useCallback(
    (title: string, message: string, type: NotificationType = 'info') => {
      const resolvedTitle =
        t(title) || title || t(NOTIFICATION_TYPES[type]?.defaultTitle) || 'Info';

      const resolvedMessage = t(message) || message;

      addNotification(resolvedTitle, resolvedMessage, type);
    },
    [addNotification, t]
  );

  return {
    success: (title: string, msg: string) => notify(title, msg, 'success'),
    error: (title: string, msg: string) => notify(title, msg, 'error'),
    alert: (title: string, msg: string) => notify(title, msg, 'alert'),
    mail: (title: string, msg: string) => notify(title, msg, 'mail'),
    info: (title: string, msg: string) => notify(title, msg, 'info'),
    custom: notify,
  };
};
