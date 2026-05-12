import React, { useState, useMemo, useEffect } from 'react';
import { Bell, X, Check } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useTranslation } from 'react-i18next';
import { NotificationCard, NOTIFICATION_TYPES } from '@/components/shared/NotificationCard/NotificationCard';
import styles from './NotificationSystem.module.css';

interface Notification {
  id: string;
  type: string;
  read: boolean;
  title?: string;
  message?: string;
}

export const NotificationSystem = () => {
  const { t } = useTranslation();
  const notifications = useStore(state => state.notifications) as Notification[];
  const markAsRead = useStore(state => state.markNotificationAsRead);
  const markAllAsRead = useStore(state => state.markAllNotificationsAsRead);

  const isModalOpen = useStore(state => state.isNotificationModalOpen);
  const setIsModalOpen = useStore(state => state.setNotificationModalOpen);

  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (isHovered) return;

    const unread = notifications.filter(n => !n.read);
    if (unread.length === 0) return;

    const timers = unread.slice(0, 4).map(notif => {
      const typeConfig = NOTIFICATION_TYPES[notif.type] || NOTIFICATION_TYPES.info;
      return setTimeout(() => {
        markAsRead(notif.id);
      }, typeConfig.duration || 5000);
    });

    return () => timers.forEach(clearTimeout);
  }, [notifications, markAsRead, isHovered]);

  const unreadNotifs = useMemo(() => notifications.filter(n => !n.read), [notifications]);

  return (
    <div className={styles.container}>
      <div
        className={`${styles.pileContainer} ${isModalOpen ? styles.pileOpen : styles.pileClosed}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {unreadNotifs.slice(0, 3).map((notif, index) => {
          const translateY = isHovered ? index * 108 : index * 0;
          const scale = isHovered ? 1 : 1 - (index * 0.05);
          const opacity = isHovered ? 1 : (index === 0 ? 1 : 0);
          const zIndex = 50 - index;

          return (
            <NotificationCard
              key={notif.id}
              notification={notif}
              context="pile"
              isFirst={index === 0}
              onRead={markAsRead}
              isPaused={isHovered}
              className={styles.pileCard}
              style={{
                '--translate-y': `${translateY}px`,
                '--scale': scale,
                '--opacity': opacity,
                '--z-index': zIndex
              } as React.CSSProperties}
            />
          );
        })}
      </div>

      <div className={`${styles.modal} ${isModalOpen ? styles.modalOpen : styles.modalClosed}`}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            {t('system_notifications.title')}
            {unreadNotifs.length > 0 && (
              <span className={styles.badge}>
                {unreadNotifs.length} {t('system_notifications.new_count_simple', { defaultValue: 'nuevas' })}
              </span>
            )}
          </h3>
          <div className="flex items-center gap-2">
            {unreadNotifs.length > 0 && (
              <button
                onClick={markAllAsRead}
                className={styles.markAllButton}
              >
                {t('system_notifications.mark_all_read')}
              </button>
            )}
            <button
              onClick={() => setIsModalOpen(false)}
              className={styles.closeButton}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className={`${styles.list} custom-scrollbar`}>
          {notifications.length === 0 ? (
            <div className={styles.listEmpty}>
              <Bell className={styles.emptyIcon} />
              <p>{t('system_notifications.empty_inbox')}</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <NotificationCard
                key={notif.id}
                notification={notif}
                context="modal"
                onRead={markAsRead}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationSystem;