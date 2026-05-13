import React from 'react';
import ReactDiffViewer from 'react-diff-viewer-continued';
import styles from './AuditDashboard.module.css';

interface ForensicDiffViewProps {
  before: any;
  after: any;
  title?: string;
}

const ForensicDiffView: React.FC<ForensicDiffViewProps> = ({ before, after, title }) => {
  // Convert objects to pretty strings for comparison
  const oldValue = JSON.stringify(before || {}, null, 2);
  const newValue = JSON.stringify(after || {}, null, 2);

  const customStyles = {
    variables: {
      dark: {
        diffViewerBackground: 'var(--bg-card)',
        diffViewerColor: 'var(--text-primary)',
        addedBackground: 'rgba(0, 255, 128, 0.1)',
        addedColor: '#00ff80',
        removedBackground: 'rgba(255, 61, 113, 0.1)',
        removedColor: '#ff3d71',
        wordAddedBackground: 'rgba(0, 255, 128, 0.2)',
        wordRemovedBackground: 'rgba(255, 61, 113, 0.2)',
        addedGutterBackground: 'rgba(0, 255, 128, 0.05)',
        removedGutterBackground: 'rgba(255, 61, 113, 0.05)',
        gutterColor: 'var(--text-secondary)',
        codeFoldGutterBackground: 'var(--bg-island)',
        codeFoldBackground: 'var(--bg-island)',
        emptyLineBackground: 'var(--bg-card)',
        highlightBackground: 'var(--bg-island)',
        highlightGutterBackground: 'var(--bg-island)',
      }
    }
  };

  return (
    <div className={styles.forensicContainer}>
      {title && <h4 className={styles.forensicTitle}>{title}</h4>}
      <div className={styles.diffWrapper}>
        <ReactDiffViewer
          oldValue={oldValue}
          newValue={newValue}
          splitView={true}
          useDarkTheme={true}
          styles={customStyles}
          leftTitle="Antes"
          rightTitle="Después"
          compareMethod="diffWords"
        />
      </div>
    </div>
  );
};

export default ForensicDiffView;
