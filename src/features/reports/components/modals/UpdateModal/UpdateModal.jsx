
import React, { useEffect, useState } from 'react';
import {
  Download,
  X,
  RefreshCw,
  Zap,
  Rocket,
  CheckCircle,
  AlertCircle,
  FileText,
  Clock
} from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { Button } from '@/components/shared/Button/Button.jsx';
import { Modal } from '@/components/shared/Modal/Modal.jsx';
import { useTranslation } from 'react-i18next';
import styles from './UpdateModal.module.css';

export const UpdateModal = () => {
  const { t } = useTranslation();
  const { updateState, downloadAndInstallUpdate, resetUpdateState } = useStore();
  const { status, manifest, progress, speed, downloaded, total, error } = updateState;

  const isOpen = status !== 'idle' && status !== 'up-to-date' && status !== 'checking';

  // Format bytes to readable size
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Format speed (bytes/s to MB/s)
  const formatSpeed = (bytesPerSec) => {
    return (bytesPerSec / (1024 * 1024)).toFixed(2) + ' MB/s';
  };

  const isDownloading = status === 'downloading';
  const isAvailable = status === 'available';
  const isRelaunching = status === 'relaunching';
  const isError = status === 'error';

  return (
    <Modal
      isOpen={isOpen}
      onClose={!isDownloading && !isRelaunching ? resetUpdateState : undefined}
      maxWidth="max-w-lg"
      zIndex="z-[200]"
      className={styles.modalOverride}
    >
      {/* Header with Background Gradient */}
      <div className={styles.header}>
        <div className={styles.closeButtonContainer}>
          {!isDownloading && !isRelaunching && (
            <button
              onClick={resetUpdateState}
              className={styles.closeButton}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className={styles.headerContent}>
          <div className={styles.iconContainer}>
            {isAvailable && <Rocket className="animate-bounce" size={28} />}
            {isDownloading && <Download className="animate-pulse" size={28} />}
            {isRelaunching && <Download size={28} className="opacity-70" />}
            {isError && <AlertCircle size={28} />}
          </div>
          <div>
            <h2 className={styles.title}>
              {isAvailable && t('modals.update.title_available')}
              {isDownloading && t('modals.update.title_downloading')}
              {isRelaunching && t('modals.update.title_relaunching')}
              {isError && t('modals.update.title_error')}
            </h2>
            <p className={styles.subtitle}>
              {isAvailable && t('modals.update.subtitle_available', { version: manifest?.version })}
              {isDownloading && t('modals.update.subtitle_downloading')}
              {isRelaunching && t('modals.update.subtitle_relaunching')}
              {isError && t('modals.update.subtitle_error')}
            </p>
          </div>
        </div>
      </div>

      <Modal.Body className={styles.modalBody}>
        {/* Main Content Area */}
        <div className={styles.contentWrapper}>

          {isAvailable && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className={styles.releaseNotesHeader}>
                <FileText size={16} className={styles.releaseNotesIcon} />
                {t('modals.update.release_notes')}
              </div>
              <div className={`${styles.releaseNotesContainer} ${styles.customScrollbar}`}>
                <div className={styles.releaseNotesProse}>
                  {manifest?.body ? (
                    <div dangerouslySetInnerHTML={{ __html: manifest.body.replace(/\n/g, '<br/>') }} />
                  ) : (
                    <p>{t('modals.update.default_body')}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {(isDownloading || isRelaunching) && (
            <div className={`${styles.progressSection} animate-in fade-in duration-300`}>
              {/* Progress Stats */}
              <div className={styles.progressHeader}>
                <div>
                  <span className={styles.progressPercent}>
                    {progress}%
                  </span>
                  <span className={styles.progressCompletedLabel}>
                    {t('modals.update.completed')}
                  </span>
                </div>
                <div className="text-right">
                  <div className={styles.progressSpeedContainer}>
                    <Zap size={14} fill="currentColor" />
                    {formatSpeed(speed)}
                  </div>
                  <div className={styles.progressSpeedLabel}>
                    {t('modals.update.download_speed')}
                  </div>
                </div>
              </div>

              {/* Progress Bar Container */}
              <div className={styles.progressBarContainer}>
                <div
                  className={styles.progressBarFill}
                  style={{ '--progress': `${progress}%` }}
                >
                  <div className={styles.progressBarStripes} />
                </div>
              </div>

              <div className={styles.progressFooter}>
                <div className={styles.progressStatus}>
                  <Clock size={12} />
                  {isRelaunching ? t('modals.update.finalizing') : t('modals.update.downloading')}
                </div>
                <div>
                  {formatBytes(downloaded)} / {formatBytes(total)}
                </div>
              </div>
            </div>
          )}

          {isError && (
            <div className={styles.errorContainer}>
              <AlertCircle size={40} className={styles.errorIcon} />
              <h4 className={styles.errorTitle}>{t('modals.update.unexpected_error')}</h4>
              <p className={styles.errorMessage}>
                {error || t('modals.update.error_message')}
              </p>
              <Button
                variant="danger"
                onClick={resetUpdateState}
                className={styles.errorButton}
              >
                {t('modals.update.btn_later')}
              </Button>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        {isAvailable && (
          <div className={styles.actionsContainer}>
            <Button
              variant="secondary"
              onClick={resetUpdateState}
              className={styles.btnDismiss}
            >
              {t('modals.update.btn_dismiss')}
            </Button>
            <Button
              variant="primary"
              onClick={downloadAndInstallUpdate}
              className={styles.btnUpgrade}
            >
              {t('modals.update.btn_upgrade')}
            </Button>
          </div>
        )}

        {isRelaunching && (
          <div className={styles.relaunchContainer}>
            <RefreshCw className={styles.relaunchIcon} size={24} />
            <div className={styles.relaunchTextLeft}>
              <div className={styles.relaunchTitle}>{t('modals.update.relaunch_title')}</div>
              <div className={styles.relaunchSubtitle}>{t('modals.update.relaunch_subtitle')}</div>
            </div>
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
};

