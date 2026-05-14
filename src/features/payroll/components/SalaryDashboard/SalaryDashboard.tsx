import { useState, useMemo } from 'react';
import { 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  Calendar, 
  DollarSign,
  Clock,
  User,
  MoreVertical,
  Download,
  Loader2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { payrollService } from '../../services/payroll.service';
import styles from './SalaryDashboard.module.css';

interface TeamMember {
  id: number;
  nombre: string;
  role: string;
  avatar: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  baseSalary: number;
  status: string;
  salary_payments?: any[];
}

const SalaryDashboard = () => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees'],
    queryFn: payrollService.getEmployees,
    onSuccess: (data) => {
      if (data.length > 0 && !selectedId) {
        setSelectedId(data[0].id);
      }
    }
  });

  const filteredMembers = useMemo(() => {
    return employees.filter((m: any) => 
      m.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.role && m.role.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [employees, searchQuery]);

  const selectedEmployee = useMemo(() => {
    return employees.find((m: any) => m.id === selectedId) || employees[0] || null;
  }, [employees, selectedId]);

  // Generate calendar days for December
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return styles.statusWork;
      case 'on_vacation': return styles.statusVacation;
      case 'absent': return styles.statusAbsent;
      default: return '';
    }
  };

  return (
    <div className={`${styles.root} ${styles.animateIn}`}>
      <div className={styles.container}>
        
        {/* Header Area */}
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <h1 className={styles.title}>{t('salary.title', 'Nómina & Sueldos')}</h1>
            <p className={styles.subtitle}>{t('salary.subtitle', 'Gestión integral de personal y compensaciones')}</p>
          </div>
          <div className={styles.monthPicker}>
            <Calendar size={16} />
            <span>Diciembre 2025</span>
          </div>
        </header>

        <div className={styles.mainGrid}>
          
          {/* LEFT: Team List */}
          <aside className={`${styles.bentoBlock} ${styles.leftSidebar}`}>
            <div className={styles.teamListHeader}>
              <h2 className={styles.sectionTitle}>{t('salary.team', 'Equipo')}</h2>
              <span className={styles.memberCount}>{filteredMembers.length}</span>
            </div>
            
            <div className={styles.searchWrapper}>
              <Search className={styles.searchIcon} size={16} />
              <input 
                type="text" 
                className={styles.searchInput}
                placeholder={t('salary.search_placeholder', 'Buscar empleado...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className={styles.teamMembers}>
              {isLoading ? (
                <div className={styles.loaderWrapper}>
                  <Loader2 className={styles.spinner} />
                </div>
              ) : filteredMembers.map((member: any) => (
                <div 
                  key={member.id}
                  className={`${styles.memberItem} ${selectedId === member.id ? styles.memberItemActive : ''}`}
                  onClick={() => setSelectedId(member.id)}
                >
                  <img src={member.avatar || 'https://i.pravatar.cc/150?u=' + member.id} alt={member.nombre} className={styles.avatar} />
                  <div className={styles.memberInfo}>
                    <span className={styles.memberName}>{member.nombre}</span>
                    <span className={styles.memberRole}>{member.role || 'Empleado'}</span>
                  </div>
                  <div className={`${styles.dayStatus} ${getStatusColor(member.status)}`} style={{ width: '4px', height: '100%', borderRadius: '2px' }} />
                </div>
              ))}
            </div>
          </aside>

          {/* CENTER: Stats & Calendar */}
          <main className={`${styles.bentoBlock} ${styles.mainContent}`}>
            <div className={styles.calendarHeader}>
              <div className={styles.kpiDisplay}>
                <span className={styles.kpiValue}>160.00</span>
                <span className={styles.kpiLabel}>{t('salary.hours_worked', 'hrs trabajadas')}</span>
                <div style={{ width: '1px', height: '24px', background: 'var(--slate-200)', margin: '0 8px' }} />
                <span className={styles.kpiValue}>${selectedEmployee?.baseSalary?.toLocaleString() || '0'}</span>
                <span className={styles.kpiLabel}>{t('salary.estimated_payout', 'pago estimado')}</span>
              </div>
              <div className={styles.actionGroup} style={{ display: 'flex', gap: '8px' }}>
                <button className={styles.monthPicker}><Download size={16} /> {t('salary.export', 'Exportar')}</button>
              </div>
            </div>

            <div className={styles.calendarContainer}>
              <div className={styles.calendarGrid}>
                {weekDays.map(d => <div key={d} className={styles.weekday}>{d}</div>)}
                
                {/* Dummy offset for start of month */}
                <div className={styles.calCell} style={{ opacity: 0.3 }}><span className={styles.dayNum}>30</span></div>
                
                {days.map(day => (
                  <div key={day} className={styles.calCell}>
                    <span className={styles.dayNum}>{day}</span>
                    <div className={`${styles.dayStatus} ${day < 20 ? styles.statusWork : day < 25 ? styles.statusVacation : ''}`} />
                  </div>
                ))}
              </div>
            </div>
          </main>

          {/* RIGHT: Profile & Docs */}
          <aside className={`${styles.bentoBlock} ${styles.rightSidebar}`}>
            {selectedEmployee ? (
              <>
                <div className={styles.profileHeader}>
                  <img src={selectedEmployee.avatar || 'https://i.pravatar.cc/150?u=' + selectedEmployee.id} alt={selectedEmployee.nombre} className={styles.largeAvatar} />
                  <div className={styles.profileInfo}>
                    <h2 className={styles.profileName}>{selectedEmployee.nombre}</h2>
                    <span className={styles.profileRole}>{selectedEmployee.role || 'Empleado'}</span>
                  </div>
                </div>

                <div className={styles.infoSection}>
                  <h3 className={styles.sectionTitle}>{t('salary.basic_info', 'Información Básica')}</h3>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Email</span>
                    <span className={styles.infoValue}>{selectedEmployee.email}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Teléfono</span>
                    <span className={styles.infoValue}>{selectedEmployee.phone || 'No asignado'}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Dirección</span>
                    <span className={styles.infoValue}>{selectedEmployee.address || 'No asignada'}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Salario Base</span>
                    <span className={styles.infoValue}>${selectedEmployee.baseSalary?.toLocaleString()}</span>
                  </div>
                </div>

                <div className={styles.infoSection} style={{ marginTop: '16px' }}>
                  <h3 className={styles.sectionTitle}>{t('salary.documents', 'Documentos')}</h3>
                  <div className={styles.documentCard}>
                    <div className={styles.docIcon} style={{ color: '#3b82f6' }}><FileText size={18} /></div>
                    <div className={styles.memberInfo}>
                      <span className={styles.memberName}>Contrato_Laboral.pdf</span>
                      <span className={styles.memberRole}>2.4 MB</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className={styles.noSelection}>
                <User size={48} opacity={0.2} />
                <p>Selecciona un empleado para ver detalles</p>
              </div>
            )}
          </aside>

        </div>
      </div>
    </div>
  );
};

export default SalaryDashboard;