import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit3, Truck, MapPin, Phone,
  Mail, Calendar, Wallet, History,
  Printer, ArrowRight, Download, Briefcase,
  Package
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { StatusBadge, LoadingOverlay } from '@/components/shared';
import { formatPrice, formatPriceVES } from '@/utils/formatters';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSupplierDetailQuery, useSupplierTransactionsQuery } from '@/features/clients/services/useContacts';
import styles from './SupplierDetail.module.css';

interface Purchase {
  id: number;
  fecha: string;
  items: Array<{ productNombre: string }>;
  total: number;
  estado: string;
}

interface Supplier {
  id: number | string;
  nombre: string;
  rif: string;
  tipoIdentificacion?: string;
  estado: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  categoria?: string;
  notas?: string;
  fechaRegistro?: string;
  tasa?: number;
}

export const SupplierDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation('common');
  const openModal = useStore(state => state.openModal);

  const supplierId = parseInt(id as string);
  const { data: supplier, isLoading: supplierLoading, isError: supplierError } = useSupplierDetailQuery(supplierId);
  const { data: purchasesData, isLoading: purchasesLoading } = useSupplierTransactionsQuery(supplierId);

  const purchases = (purchasesData || []) as Purchase[];

  const sortedPurchases = useMemo(() => {
    const safePurchases = Array.isArray(purchases) ? purchases : [];
    return [...safePurchases].sort((a, b) => {
      const dateA = a.fecha ? new Date(a.fecha).getTime() : 0;
      const dateB = b.fecha ? new Date(b.fecha).getTime() : 0;
      return dateB - dateA;
    });
  }, [purchases]);

  if (supplierLoading) return <LoadingOverlay isLoading={true} />;

  if (supplierError || !supplier) return (
    <div className={styles.loadingContainer}>
      <div className={styles.loadingContent}>
        <Truck className={styles.loadingIcon} />
        <p className={styles.loadingText}>{t('suppliers.detail.not_found', { defaultValue: 'Proveedor no encontrado' })}</p>
        <button onClick={() => navigate('/suppliers')} className="mt-4 text-brand">
          {t('common.actions.back', { defaultValue: 'Volver' })}
        </button>
      </div>
    </div>
  );

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            onClick={() => navigate('/suppliers')}
            className={styles.btnBack}
          >
            <ArrowLeft size={22} className={styles.btnBackIcon} />
          </button>
          <div>
            <div className={styles.headerMeta}>
              <span className={`${styles.label} ${styles.labelBrand}`}>{t('suppliers.detail.title_label')}</span>
              <span className={styles.divider}>/</span>
              <span className={`${styles.label} ${styles.labelMuted}`}>{t(`common.labels.identification_types.${supplier.tipoIdentificacion || 'RIF'}`)}: {supplier.rif}</span>
            </div>
            <h1 className={`${styles.cardTitle} ${styles.cardTitleLarge}`}>
              {supplier.nombre}
              <StatusBadge estado={supplier.estado} />
            </h1>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button className={`${styles.btnPill} ${styles.btnPillSecondary}`}>
            <Download size={18} className={`${styles.actionIcon} ${styles.actionIconSecondary}`} />
            <span className={styles.btnText}>{t('common.export')}</span>
          </button>

          <button className={`${styles.btnPill} ${styles.btnPillSecondary}`}>
            <Printer size={18} className={`${styles.actionIcon} ${styles.actionIconSecondary}`} />
            <span className={styles.btnText}>{t('common.print')}</span>
          </button>

          <div className={styles.dividerVertical}></div>

          <button
            onClick={() => openModal('supplierForm', supplier, 'edit')}
            className={`${styles.btnPill} ${styles.btnPillSecondary}`}
          >
            <Edit3 size={18} className={`${styles.actionIcon} ${styles.actionIconSecondary}`} />
            <span className={styles.btnText}>{t('common.edit')}</span>
          </button>

          <button
            onClick={() => openModal('supplierPayment', supplier)}
            className={`${styles.btnPill} ${styles.btnPillPrimarySuccess}`}
          >
            <Wallet size={18} />
            <span className={styles.btnText}>{t('suppliers.detail.btn_payment')}</span>
          </button>

          <button
            onClick={() => openModal('orderForm', supplier)}
            className={`${styles.btnPill} ${styles.btnPillPrimary}`}
          >
            <Briefcase size={18} />
            <span className={styles.btnText}>{t('suppliers.detail.btn_new_order')}</span>
          </button>
        </div>
      </header>

      <div className={styles.mainGrid}>
        <div className={styles.mainColumn}>
          <div className={styles.mainColumnInner}>
            <div className={styles.historyCard}>
              <div className={styles.cardHeader}>
                <div className={styles.cardHeaderLeft}>
                  <div className={`${styles.cardIconBox} ${styles.cardIconBoxBrand}`}>
                    <History size={24} />
                  </div>
                  <div>
                    <h2 className={styles.cardTitle}>{t('suppliers.detail.history_title')}</h2>
                    <p className={`${styles.labelCard} ${styles.labelSecondary}`}>{t('suppliers.detail.history_desc')}</p>
                  </div>
                </div>
              </div>

              <div className={styles.scrollContainer}>
                <table className={styles.table}>
                  <thead>
                    <tr className={styles.tableHead}>
                      <th className={`${styles.tableHeadCell}`}>{t('suppliers.detail.col_id_date')}</th>
                      <th className={`${styles.tableHeadCell}`}>{t('suppliers.detail.col_items')}</th>
                      <th className={`${styles.tableHeadCell} ${styles.tableHeadCellRight}`}>{t('common.total')}</th>
                      <th className={`${styles.tableHeadCell} ${styles.tableHeadCellCenter}`}>{t('common.status')}</th>
                      <th className={`${styles.tableHeadCell} ${styles.tableHeadCellRight}`}>{t('common.action')}</th>
                    </tr>
                  </thead>
                  <tbody className={styles.tableBody}>
                    {purchasesLoading ? (
                      <tr>
                        <td colSpan={5} className={styles.loadingRow}>
                          <div className={styles.loadingHistoryText}>{t('suppliers.detail.loading_history')}</div>
                        </td>
                      </tr>
                    ) : sortedPurchases.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={styles.emptyRow}>
                          <div className={styles.emptyContent}>
                            <History size={48} className={styles.emptyIcon} />
                            <p className={styles.emptyHistoryText}>{t('suppliers.detail.empty_history')}</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      sortedPurchases.map(order => (
                        <tr key={order.id} className={`${styles.tableRow} ${styles.tableRowHover}`}>
                          <td className={styles.tableCell}>
                            <div className={styles.orderInfo}>
                              <span className={styles.orderId}>ORD-{order.id.toString().padStart(4, '0')}</span>
                              <span className={styles.orderDate}>
                                {order.fecha ? new Date(order.fecha).toLocaleDateString(i18n.language === 'es' ? 'es-ES' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : '---'}
                              </span>
                            </div>
                          </td>
                          <td className={styles.tableCell}>
                            <div className={styles.itemsStack}>
                              {(order.items || []).slice(0, 3).map((item, idx) => (
                                <div key={idx} className={styles.itemAvatar} title={item.productNombre}>
                                  <Package size={14} />
                                </div>
                              ))}
                              {(order.items || []).length > 3 && (
                                <div className={styles.itemAvatarMore}>
                                  +{(order.items || []).length - 3}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className={`${styles.tableCell} ${styles.tableCellRight}`}>
                            <div className={styles.priceInfo}>
                              <span className={styles.priceMain}>{formatPrice(order.total)}</span>
                              <span className={styles.priceSecondary}>{formatPriceVES(order.total * (supplier.tasa || 60))}</span>
                            </div>
                          </td>
                          <td className={`${styles.tableCell} ${styles.tableCellCenter}`}>
                            <span className={`${styles.statusBadge} ${order.estado === 'RECIBIDO' ? styles.statusReceived : styles.statusPending}`}>
                              {t(`common.order_statuses.${order.estado}`, { defaultValue: order.estado })}
                            </span>
                          </td>
                          <td className={`${styles.tableCell} ${styles.tableCellRight}`}>
                            <button className={styles.actionButton}>
                              <ArrowRight size={18} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={styles.gridCards}>
              <div className={styles.gridCard}>
                <div className={styles.cardHeaderLeft}>
                  <div className={`${styles.cardIconBox} ${styles.cardIconBoxBlue}`}><Briefcase size={20} /></div>
                  <h3 className={styles.cardTitle}>{t('suppliers.detail.category_title')}</h3>
                </div>
                <div className={styles.categoryCard}>
                  <span className={styles.categoryValue}>{supplier.categoria}</span>
                  <span className={`${styles.badge} ${styles.badgeBlue}`}>{t('suppliers.detail.badge_preferential')}</span>
                </div>
                <div className={styles.notes}>
                  <p className={styles.notesText}>
                    "{supplier.notas || t('suppliers.detail.no_notes')}"
                  </p>
                </div>
              </div>

              <div className={`${styles.gridCard} ${styles.gridCardColumn}`}>
                <div>
                  <div className={styles.cardHeaderLeft}>
                    <div className={`${styles.cardIconBox} ${styles.cardIconBoxAmber}`}><Calendar size={20} /></div>
                    <h3 className={styles.cardTitle}>{t('suppliers.detail.reg_title')}</h3>
                  </div>
                  <div className={styles.registrationDate}>
                    <div className={styles.monthYear}>{supplier.fechaRegistro ? t(`months.${new Date(supplier.fechaRegistro).toLocaleString('en-US', { month: 'long' }).toLowerCase()}`).slice(0, 3) : 'Oct'}</div>
                    <div>
                      <span className={styles.yearLabel}>{supplier.fechaRegistro ? new Date(supplier.fechaRegistro).getFullYear() : '2023'}</span>
                      <span className={styles.dateLabel}>{t('suppliers.detail.reg_date')}</span>
                    </div>
                  </div>
                </div>
                <button className={styles.techSheetBtn}>
                  {t('suppliers.detail.btn_tech_sheet')}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.sidebarColumn}>
          <div className={styles.sidebarColumnInner}>
            <div className={styles.contactCard}>
              <h3 className={styles.contactTitle}>
                <div className={styles.statusDot}></div>
                {t('suppliers.detail.contact_title')}
              </h3>

              <div className={styles.contactList}>
                <div className={styles.contactItem}>
                  <div className={`${styles.contactIconBox}`}><Mail size={18} /></div>
                  <div className={styles.contactContent}>
                    <span className={styles.contactLabel}>{t('suppliers.detail.contact_email')}</span>
                    <span className={styles.contactValue}>{supplier.email || t('common.not_registered')}</span>
                  </div>
                </div>

                <div className={styles.contactItem}>
                  <div className={`${styles.contactIconBox}`}><Phone size={18} /></div>
                  <div className={styles.contactContent}>
                    <span className={styles.contactLabel}>{t('suppliers.detail.contact_phone')}</span>
                    <span className={styles.contactValue}>{supplier.telefono || t('common.not_registered')}</span>
                  </div>
                </div>

                <div className={styles.contactItem}>
                  <div className={`${styles.contactIconBox}`}><MapPin size={18} /></div>
                  <div className={styles.contactContent}>
                    <span className={styles.contactLabel}>{t('suppliers.detail.contact_address')}</span>
                    <span className={styles.contactValueSmall}>{supplier.direccion || t('common.not_registered')}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.commercialCard}>
              <div className={styles.glowEffect}></div>
              <div className={styles.commercialContent}>
                <span className={styles.commercialLabel}>{t('suppliers.detail.commercial_status')}</span>
                <div className={`${styles.badge} ${styles.badgeEmerald}`}>
                  {t('suppliers.detail.badge_solvent')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupplierDetail;