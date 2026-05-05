import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search, ChevronLeft, ChevronRight, ChevronDown,
  Shield, BarChart3, SlidersHorizontal, Plus,
  Calendar, FileText, FolderOpen, Settings
} from 'lucide-react';
import styles from './SalaryDashboard.module.css';

const CurvaEditor = ({ values, onChange }) => {
  const controls = [
    { key: 'tabWidth', label: 'Ancho Pestaña', min: 0.05, max: 0.40, step: 0.005 },
    { key: 'curveWidth', label: 'Transición Curva', min: 0.01, max: 0.30, step: 0.005 },
    { key: 'valleyDepth', label: 'Profundidad Valle', min: 0.01, max: 0.25, step: 0.005 },
    { key: 'curveTopFluidity', label: 'Curva Arriba', min: 0.0, max: 2.0, step: 0.02 },
    { key: 'curveTopRound', label: 'Redondear Arriba', min: 0.0, max: 2.0, step: 0.02 },
    { key: 'curveBottomFluidity', label: 'Curva Abajo', min: 0.0, max: 2.0, step: 0.02 },
    { key: 'curveBottomRound', label: 'Redondear Abajo', min: 0.0, max: 2.0, step: 0.02 },
  ];

  const tabLeft = 0.5 - values.tabWidth;
  const tabRight = 0.5 + values.tabWidth;
  const curveInStart = tabLeft;
  const curveInEnd = tabLeft + values.curveWidth;
  const curveOutStart = tabRight - values.curveWidth;
  const curveOutEnd = tabRight;

  const depth = values.valleyDepth;
  const fluidityTop = values.curveTopFluidity;
  const fluidityBottom = values.curveBottomFluidity;
  const roundTop = values.curveTopRound * 0.1;
  const roundBottom = values.curveBottomRound * 0.1;

  const curveLeft1Y = depth * fluidityTop * (0.5 + roundTop);
  const curveLeft2Y = depth * fluidityBottom * (0.5 + roundBottom);
  const curveRight1Y = depth * fluidityBottom * (0.5 + roundBottom);
  const curveRight2Y = depth * fluidityTop * (0.5 + roundTop);

  const curveLeft1 = curveInStart + values.curveWidth * (0.5 + roundTop);
  const curveLeft2 = curveInStart + values.curveWidth * (0.5 + roundBottom);
  const curveRight1 = curveOutEnd - values.curveWidth * (0.5 + roundBottom);
  const curveRight2 = curveOutEnd - values.curveWidth * (0.5 + roundTop);

  const path = `
    M 0 0 
    L ${curveInStart} 0 
    C ${curveLeft1} ${curveLeft1Y} ${curveLeft2} ${curveLeft2Y} ${curveInEnd} ${values.valleyDepth} 
    L ${curveOutStart} ${values.valleyDepth} 
    C ${curveRight1} ${curveRight1Y} ${curveRight2} ${curveRight2Y} ${curveOutEnd} 0 
    L 1 0 
    L 1 1 
    L 0 1 
    Z
  `.replace(/\s+/g, ' ').trim();

  return (
    <div className={styles.curvaEditor}>
      <h3 className={styles.curvaEditorTitle}>
        <Settings size={16} /> Editor Curva
      </h3>
      {controls.map(ctrl => (
        <div key={ctrl.key} className={styles.curvaEditorControl}>
          <div className={styles.curvaEditorControlHeader}>
            <span>{ctrl.label}</span>
            <span className={styles.curvaEditorControlValue}>{values[ctrl.key].toFixed(3)}</span>
          </div>
          <input
            type="range"
            min={ctrl.min}
            max={ctrl.max}
            step={ctrl.step}
            value={values[ctrl.key]}
            onChange={(e) => onChange(ctrl.key, parseFloat(e.target.value))}
            className={styles.curvaEditorSlider}
          />
        </div>
      ))}
      <svg width="0" height="0" className={styles.hiddenSvg}>
        <clipPath id="curva-valle" clipPathUnits="objectBoundingBox">
          <path d={path} />
        </clipPath>
      </svg>
    </div>
  );
};

const TEAM_MEMBERS = [
  { name: 'Kate Fuller', role: 'UX Designer', avatar: 'https://i.pravatar.cc/150?img=1', yellowPct: 66, darkPct: 0, hasDotted: false },
  { name: 'Jonathan Kelly', role: 'Frontend Dev', avatar: 'https://i.pravatar.cc/150?img=2', yellowPct: 50, darkPct: 0, hasDotted: true },
  { name: 'Sarah Page', role: 'Product Manager', avatar: 'https://i.pravatar.cc/150?img=3', yellowPct: 33, darkPct: 0, hasDotted: false },
  { name: 'Brian West', role: 'Backend Dev', avatar: 'https://i.pravatar.cc/150?img=4', yellowPct: 25, darkPct: 25, hasDotted: false },
];

const STORAGE_KEY = 'sl_curve_config';

const SalaryDashboard = () => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage] = useState(2);

  // Cargar configuración inicial desde localStorage o usar valores por defecto
  const [curva, setCurva] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error loading curve config:', e);
      }
    }
    return {
      tabWidth: 0.25,
      curveWidth: 0.02,
      valleyDepth: 0.045,
      curveTopFluidity: 1.5,
      curveTopRound: 0.0,
      curveBottomFluidity: 1.5,
      curveBottomRound: 0.0,
    };
  });

  // Guardar en localStorage cada vez que cambie la curva
  const updateCurva = (key, value) => {
    setCurva(prev => {
      const next = { ...prev, [key]: value };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const tabLeft = 0.5 - curva.tabWidth;
  const tabRight = 0.5 + curva.tabWidth;
  const tabWidthPct = (tabRight - tabLeft) * 100;
  const tabLeftPct = tabLeft * 100;
  const curveInStart = tabLeft;
  const curveInEnd = tabLeft + curva.curveWidth;
  const curveOutStart = tabRight - curva.curveWidth;
  const curveOutEnd = tabRight;

  const depth = curva.valleyDepth;
  const fluidityTop = curva.curveTopFluidity;
  const fluidityBottom = curva.curveBottomFluidity;
  const roundTop = (curva.curveTopRound || 0) * 0.1;
  const roundBottom = (curva.curveBottomRound || 0) * 0.1;

  const curveLeft1Y = depth * fluidityTop * (0.5 + roundTop);
  const curveLeft2Y = depth * fluidityBottom * (0.5 + roundBottom);
  const curveRight1Y = depth * fluidityBottom * (0.5 + roundBottom);
  const curveRight2Y = depth * fluidityTop * (0.5 + roundTop);

  const curveLeft1 = curveInStart + curva.curveWidth * (0.5 + roundTop);
  const curveLeft2 = curveInStart + curva.curveWidth * (0.5 + roundBottom);
  const curveRight1 = curveOutEnd - curva.curveWidth * (0.5 + roundBottom);
  const curveRight2 = curveOutEnd - curva.curveWidth * (0.5 + roundTop);

  const path = `
    M 0 0 
    L ${curveInStart} 0 
    C ${curveLeft1} ${curveLeft1Y} ${curveLeft2} ${curveLeft2Y} ${curveInEnd} ${curva.valleyDepth} 
    L ${curveOutStart} ${curva.valleyDepth} 
    C ${curveRight1} ${curveRight1Y} ${curveRight2} ${curveRight2Y} ${curveOutEnd} 0 
    L 1 0 
    L 1 1 
    L 0 1 
    Z
  `.replace(/\s+/g, ' ').trim();

  return (
    <div
      className={`${styles.root} ${styles.animateIn}`}
      style={{
        '--tab-left': `${tabLeftPct}%`,
        '--tab-width': `${tabWidthPct}%`
      }}
    >
      <svg width="0" height="0" className={styles.hiddenSvg}>
        <clipPath id="curva-valle" clipPathUnits="objectBoundingBox">
          <path d={path} />
        </clipPath>
      </svg>
      <CurvaEditor values={curva} onChange={updateCurva} />

      {/* ── HEADING ── */}
      <h1 className="ftui-heading">{t('salary.title')}</h1>

      <div
        className={styles.toolbarFloating}
        style={{
          '--tab-left-pos': `calc(var(--tab-left, 25%) + 24px)`,
          '--tab-width-pos': `calc(var(--tab-width, 50%) - 48px)`
        }}
      >
        <div className={styles.toolbarBtnGroup}>
          <button className={styles.toolbarBtnMain}>
            <Shield size={18} />
          </button>
          <div className={styles.toolbarDivider} />
          <button className={styles.toolbarBtnMain}>
            <BarChart3 size={18} />
          </button>
        </div>

        <div className={styles.toolbarSearch}>
          <div className={styles.searchIcon}>
            <Search size={16} />
          </div>
          <input
            type="text"
            placeholder="Search"
            className={styles.toolbarInput}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className={styles.actionBtns}>
          <button className={styles.actionBtnMain}>
            <SlidersHorizontal size={20} />
          </button>
          <button className={styles.actionBtnMain}>
            <Plus size={20} />
          </button>
        </div>
      </div>
      <div
        className={styles.pageContainer}
        style={{
          '--tab-left': `${tabLeftPct}%`,
          '--tab-width': `${tabWidthPct}%`
        }}
      >
        <div className={styles.mainGrid}>
          <aside className={styles.left}>
            <div className={styles.userCardMain}>
              <div className={styles.userCardRow}>
                <img alt="Harry Bender" className={styles.avatarUser} src="https://i.pravatar.cc/150?img=11" />
                <div>
                  <h2 className={styles.textUserName}>Harry Bender</h2>
                  <p className={styles.textUserRole}>Head of Design</p>
                </div>
              </div>
              <div className={styles.progressMain}>
                <div className={styles.progressFillYellow} style={{ '--progress': '50%' }} />
                <div className={styles.progressFillDark} style={{ '--progress': '25%' }} />
                <div className={styles.progressDotted} style={{ '--progress': '25%' }} />
              </div>
            </div>

            <div className={styles.teamList}>
              <div className={styles.teamMembers}>
                {TEAM_MEMBERS.map((member, idx) => (
                  <div key={idx} className={styles.memberItem}>
                    <div className={styles.memberCardRow}>
                      <img alt={member.name} className={styles.avatarMember} src={member.avatar} />
                      <div>
                        <h3 className={styles.textMemberName}>{member.name}</h3>
                        <p className={styles.textMemberRole}>{member.role}</p>
                      </div>
                    </div>
                    <div className={styles.memberProgress}>
                      <div className={styles.memberBar} style={{ '--progress': `${member.yellowPct}%` }} />
                      {member.darkPct && (
                        <div className={styles.progressFillDark} style={{ '--progress': `${member.darkPct}%` }} />
                      )}
                      {member.hasDotted && <div className={`${styles.progressDotted} ${styles.flex1}`} />}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.pagination}>
              <button className={styles.pageButton}><ChevronLeft size={16} /></button>
              <button className={styles.pageNum}>1</button>
              <button className={styles.pageNumActive}>{currentPage}</button>
              <span className={styles.pageEllipsis}>...</span>
              <button className={styles.pageNum}>8</button>
              <button className={styles.pageButton}><ChevronRight size={16} /></button>
            </div>
          </aside>

          <main className={styles.center}>
            <div className={styles.kpiRow}>
              <h2 className={styles.textKpi}>
                <span className={styles.textKpiVal}>264.00</span> hrs{' '}
                <span className={styles.textKpiSep}>/</span>{' '}
                <span className={styles.textKpiUnit}>$2,647</span>
              </h2>
              <button className={styles.dropdownMonth}>
                December <ChevronDown size={14} className={styles.dropdownIcon} />
              </button>
            </div>

            <div className={styles.legendRow}>
              <div className={styles.legendCol}>
                <span className={styles.textLegendLabel}>Work day</span>
                <div className={styles.legendPillWork}>167 hrs</div>
              </div>
              <div className={styles.legendColSm}>
                <span className={styles.textLegendLabel}>Truancy</span>
                <div className={styles.legendPillDark}>43 hrs</div>
              </div>
              <div className={styles.legendColSm}>
                <span className={styles.textLegendLabel}>Vocation</span>
                <div className={styles.legendPillGray}>74 hrs</div>
              </div>
            </div>

            <div className={styles.calendarContainer}>
              <div className={styles.calendarHeaders}>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div className={styles.weekend}>Sat</div>
                <div className={styles.weekend}>Sun</div>
              </div>

              <div className={styles.calendarGrid}>
                <div className={styles.calCellOutside}>29</div>
                <div className={styles.calCellOutside}>30</div>
                <div className={styles.calCell}>1</div>
                <div className={styles.calCell}>2</div>
                <div className={styles.calCell}>3</div>
                <div className={styles.calCell}>4</div>
                <div className={styles.calCell}>5</div>

                <div className={styles.eventPill} style={{ '--event-top': '40px', '--event-left': '28.5%', '--event-width': '42.8%' }}>
                  <div className={styles.eventRow}>
                    <div className={`${styles.eventDot} ${styles.eventVac}`} />
                    <span className={styles.eventLabelText}>Vocation</span>
                  </div>
                  <span className={styles.eventDates}>1 Dec - 3 Dec</span>
                </div>

                <div className={styles.calCell}>6</div>
                <div className={styles.calCell}>7</div>
                <div className={styles.calCell}>8</div>
                <div className={styles.calCell}>9</div>
                <div className={styles.calCell}>10</div>
                <div className={styles.calCellHighlight}>
                  <div className={styles.calCellDate}>
                    <div className={styles.calCellIcon}><Calendar size={12} /></div>
                    <span>11</span>
                  </div>
                  <div className={styles.calCellEvent}>Birthday<br />Mike's</div>
                </div>
                <div className={styles.calCellOutside}>12</div>

                <div className={styles.calCell}>13</div>
                <div className={styles.calCell}>14</div>
                <div className={styles.calCell}>15</div>
                <div className={styles.calCell}>16</div>
                <div className={styles.calCell}>17</div>
                <div className={styles.calCell}>18</div>
                <div className={styles.calCell}>19</div>

                <div className={styles.eventPill} style={{ '--event-top': '180px', '--event-left': '0%', '--event-width': '57%' }}>
                  <div className={styles.eventRow}>
                    <div className={`${styles.eventDot} ${styles.eventWork}`} />
                    <span className={styles.eventLabelText}>Work day</span>
                  </div>
                  <span className={styles.eventDates}>13 Dec - 16 Dec</span>
                </div>

                <div className={styles.calCell}>20</div>
                <div className={styles.calCell}>21</div>
                <div className={styles.calCell}>22</div>
                <div className={styles.calCell}>23</div>
                <div className={styles.calCell}>24</div>
                <div className={styles.calCell}>25</div>
                <div className={styles.calCell}>26</div>

                <div className={styles.eventPill} style={{ '--event-top': '250px', '--event-left': '28.5%', '--event-width': '42.8%' }}>
                  <div className={styles.eventRow}>
                    <div className={`${styles.eventDot} ${styles.eventSick}`} />
                    <span className={styles.eventLabelText}>Sickness</span>
                  </div>
                  <span className={styles.eventDates}>22 Dec - 24 Dec</span>
                </div>

                <div className={styles.calCell}>27</div>
                <div className={styles.calCell}>28</div>
                <div className={styles.calCell}>29</div>
                <div className={styles.calCell}>30</div>
                <div className={styles.calCell}>31</div>
                <div className={styles.calCellOutside}>1</div>
                <div className={styles.calCellOutside}>2</div>
              </div>
            </div>
          </main>

          <aside className={styles.right}>
            <div className={styles.profileCard}>
              <div className={styles.profileHeader}>
                <div className={styles.profileGlow} />
                <div className={styles.profileAvatarWrap}>
                  <img alt="Amélie" className={styles.profileAvatar} src="https://i.pravatar.cc/150?img=5" />
                </div>
              </div>

              <div className={styles.profileContent}>
                <div>
                  <h2 className={styles.profileName}>Amélie Laurent</h2>
                  <p className={styles.profileRole}>UX Designer</p>
                </div>

                <div className={styles.infoSection}>
                  <h3 className={styles.textSection}>Basic Information</h3>
                  <div className={styles.infoContent}>
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>Birthday</span>
                      <span className={styles.infoDotted} />
                      <span className={styles.infoValue}>26 September 1998</span>
                    </div>
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>Phone</span>
                      <span className={styles.infoDotted} />
                      <span className={styles.infoValue}>+1 234 567 890</span>
                    </div>
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>Email</span>
                      <span className={styles.infoDotted} />
                      <span className={styles.infoValue}>amelie@email.com</span>
                    </div>
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>Address</span>
                      <span className={styles.infoDotted} />
                      <span className={styles.infoValue}>Paris, France</span>
                    </div>
                  </div>
                </div>

                <div className={styles.docsSection}>
                  <h3 className={styles.textSection}>Documents</h3>
                  <div className={styles.docCard}>
                    <div className={styles.docCardRow}>
                      <div className={styles.docIconBlue}>
                        <FileText size={16} />
                      </div>
                      <div>
                        <h4 className={styles.docName}>Contract</h4>
                        <p className={styles.docSize}>2.5 mb</p>
                      </div>
                    </div>
                  </div>
                  <div className={styles.docCard}>
                    <div className={styles.docCardRow}>
                      <div className={styles.docIconOrange}>
                        <FolderOpen size={16} />
                      </div>
                      <div>
                        <h4 className={styles.docName}>Resume</h4>
                        <p className={styles.docSize}>7.6 mb</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default SalaryDashboard;