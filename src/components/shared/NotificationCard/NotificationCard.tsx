import React from 'react';
import { Check, X, Mail, AlertTriangle, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import styles from './NotificationCard.module.css';

interface Notification {
  id?: string | number;
  type?: string;
  title?: string;
  message?: string;
  read?: boolean;
  time?: string;
}

interface NotificationCardProps {
  notification: Notification;
  context?: 'modal' | 'pile' | 'toast';
  isFirst?: boolean;
  isPaused?: boolean;
  onRead?: (id?: string | number) => void;
  onDismiss?: () => void;
  className?: string;
  style?: React.CSSProperties;
  [key: string]: unknown;
}

export const NOTIFICATION_TYPES = {
  success: {
    icon: Check,
    color: '#10b981',
    accentClass: styles.accentSuccess,
    defaultTitle: 'system_notifications.success_title',
    duration: 4000
  },
  alert: {
    icon: AlertTriangle,
    color: '#eab308',
    accentClass: styles.accentAlert,
    defaultTitle: 'system_notifications.alert_title',
    duration: 6000
  },
  error: {
    icon: AlertTriangle,
    color: '#dc2626',
    accentClass: styles.accentError,
    defaultTitle: 'system_notifications.error_title',
    duration: 7000
  },
  info: {
    icon: Info,
    color: '#f97316',
    accentClass: styles.accentInfo,
    defaultTitle: 'system_notifications.info_title',
    duration: 4000
  },
  mail: {
    icon: Mail,
    color: '#6b7280',
    accentClass: styles.accentMail,
    defaultTitle: 'system_notifications.mail_title',
    duration: 5000
  },
  check: {
    icon: Check,
    color: '#10b981',
    accentClass: styles.accentSuccess,
    defaultTitle: 'system_notifications.success_title',
    duration: 4000
  }
} as const;

export const NOTIFICATION_STYLE = {
  card: styles.card,
  radius: styles.radiusSystemCard,
  shadow: styles.shadowDefault,
  layout: {
    padding: '1rem',
    gap: '1rem',
    iconSize: 20
  }
};

export const NOTIFICATION_ANIMATIONS = {
  enter: styles.enter,
  exit: styles.exit
};

export const NotificationCard = ({
  notification,
  context = 'modal',
  isFirst = false,
  isPaused = false,
  onRead,
  onDismiss,
  className = '',
  style = {},
  ...props
}: NotificationCardProps) => {
  const { t } = useTranslation();

  const typeConfig = NOTIFICATION_TYPES[notification.type as keyof typeof NOTIFICATION_TYPES] || NOTIFICATION_TYPES.info;
  const IconComponent = typeConfig.icon;

  const isPile = context === 'pile';
  const isToast = context === 'toast';
  const isRead = notification.read;

  return (
    <div
      {...props}
      style={style}
      className={`
        ${styles.card}
        ${isPile ? styles.cardPile : styles.cardModal}
        ${isRead ? styles.read : styles.unread}
        ${!isRead && !isPile ? styles.unreadHover : ''}
        ${isPile && isFirst ? styles.clickable : ''}
        ${isPile && !isFirst ? styles.notClickable : ''}
        ${!isRead ? typeConfig.accentClass : ''}
        ${className}
      `}
      onClick={() => {
        if ((isPile && isFirst) || (!isPile && !isRead)) {
          onRead?.(notification.id);
        }
      }}
    >
      <div className={`
        ${styles.iconWrapper}
        ${isRead ? styles.iconRead : (isPile ? styles.iconPile : styles.iconDefault)}
      `}>
        <IconComponent size={20} style={{ color: typeConfig.color }} />
      </div>

      <div className={styles.content}>
        <div className={styles.titleRow}>
          <h4 className={`${styles.title} ${isRead ? styles.titleRead : ''}`}>
            {notification.title}
          </h4>
        </div>
        <p className={`${styles.message} ${isRead ? styles.messageRead : styles.messageUnread}`}>
          {notification.message}
        </p>
        {notification.time && (
          <p className={styles.time}>
            {notification.time}
          </p>
        )}
      </div>

      <div className={styles.actions}>
        {isRead ? (
          <Check className={styles.checkIcon} size={16} />
        ) : (
          <div className="flex items-center">
            {onRead && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRead(notification.id);
                }}
                className={styles.actionButton}
                title={t('system_notifications.mark_read_hint')}
              >
                <Check size={16} />
              </button>
            )}
          </div>
        )}

        {isToast && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDismiss?.();
            }}
            className={styles.dismissButton}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {((isPile && isFirst) || isToast) && !isRead && (
        <div 
          className={styles.progressBar} 
          style={{ 
            '--duration': `${typeConfig.duration}ms`,
            backgroundColor: typeConfig.color,
            animationPlayState: isPaused ? 'paused' : 'running'
          }} 
        />
      )}
    </div>
  );
};

export default NotificationCard;