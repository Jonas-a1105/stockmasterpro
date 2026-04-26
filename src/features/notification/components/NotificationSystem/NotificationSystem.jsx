import React, { useState, useMemo } from 'react';
import { Bell, X, Check, Mail, Info, AlertTriangle, Plus } from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { useTranslation } from 'react-i18next';
import { NotificationCard } from '@/components/shared/NotificationCard/NotificationCard.jsx';
import styles from './NotificationSystem.module.css';

export const NotificationSystem = () => {
  const { t } = useTranslation();
  const notifications = useStore(state => state.notifications);
  const markAsRead = useStore(state => state.markNotificationAsRead);
  const markAllAsRead = useStore(state => state.markAllNotificationsAsRead);

  const isModalOpen = useStore(state => state.isNotificationModalOpen);
  const setIsModalOpen = useStore(state => state.setNotificationModalOpen);

  const [isHovered, setIsHovered] = useState(false);

  const unreadNotifs = useMemo(() => notifications.filter(n => !n.read), [notifications]);

  return (
    <div className={styles.container}>
      <div 
        className={`${styles.pileContainer} ${isModalOpen ? styles.pileOpen : styles.pileClosed}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {unreadNotifs.slice(0, 4).map((notif, index) => {
          // Sonner-like stacking logic
          const translateY = isHovered ? index * 75 : index * 8; // More space on hover
          const scale = isHovered ? 1 : 1 - (index * 0.04);
          const opacity = isHovered ? 1 : 1 - (index * 0.1); // Stronger opacity
          const zIndex = 50 - index;

          return (
            <NotificationCard
              key={notif.id}
              notification={notif}
              context="pile"
              isFirst={index === 0}
              onRead={markAsRead}
              className={styles.pileCard}
              style={{
                transform: `translateY(${translateY}px) scale(${scale})`,
                opacity: opacity,
                zIndex: zIndex,
                transformOrigin: 'top center'
              }}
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
          <div className={styles.headerActions}>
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

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #e5e7eb;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #d1d5db;
        }
      `}} />
    </div>
  );
};