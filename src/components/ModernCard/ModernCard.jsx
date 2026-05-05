import React from 'react';
import { Edit2, Trash2, Package, MoreVertical, ChevronRight, Check as CheckIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore.js';
import { ActionMenu } from '@/features/inventory/components';
import { formatPrice, formatPriceVES } from '@/utils/formatters.js';
import styles from './ModernCard.module.css';

export const ModernCard = React.memo(({
  data,
  type,
  theme = 'light',
  onEdit,
  onDelete,
  onClick,
  showActions = true,
  children
}) => {
  const { t } = useTranslation();
  const openMenuId = useStore(state => state.openMenuId);
  const setOpenMenuId = useStore(state => state.setOpenMenuId);
  const systemSettings = useStore(state => state.systemSettings) || {};
  
  const [triggerRect, setTriggerRect] = React.useState(null);
  const isOpen = openMenuId === `${type}-${data.id}`;

  const toggleMenu = (e) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setTriggerRect(rect);
    setOpenMenuId(isOpen ? null : `${type}-${data.id}`);
  };

  const exchangeRate = systemSettings.exchangeRateMode === 'auto'
    ? (systemSettings.dolarOfDay || 1)
    : (systemSettings.manualExchangeRate || 1);

  const renderProductCard = () => {
    const product = data;
    const priceVES = product.precio * exchangeRate;
    const isOutOfStock = product.stock === 0 || product.status === 'Agotado';

    return (
      <div className={styles.cardBody}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.imageWrapper}>
              {product.img ? (
                <img src={product.img} alt={product.nombre} className={styles.productImg} />
              ) : (
                <Package size={24} className={styles.packageIcon} />
              )}
            </div>
            <div className={styles.headerInfo}>
              <h3 className={styles.title}>{product.nombre}</h3>
              <p className={styles.subtitle}>
                {product.categoria} • {product.subcategoria || 'General'}
              </p>
            </div>
          </div>
          <div className={`${styles.badge} ${isOutOfStock ? styles.badgeDanger : ''}`}>
            <span className={`${styles.badgeDot} ${isOutOfStock ? styles.badgeDotDanger : ''}`}></span>
            {isOutOfStock ? t('inventory.status.out_of_stock') : t('common.status.active')}
          </div>
        </div>

        <div className={styles.gridDetails}>
          <div>
            <div className={styles.detailLabel}>{t('inventory.price')}</div>
            <div className={styles.detailValue}>{formatPrice(product.precio)}</div>
          </div>
          <div>
            <div className={styles.detailLabel}>{t('inventory.stock')}</div>
            <div className={styles.detailValue}>{product.stock} {t('inventory.units.und')}</div>
          </div>
          <div>
            <div className={styles.detailLabel}>{t('inventory.code')}</div>
            <div className={styles.detailValue}>#{product.sku || '---'}</div>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            <div className={styles.footerRow}>
              <span className={styles.footerLabel}>{t('common.labels.updated')}</span>
              <span className={styles.footerSmall}>{product.updatedAt ? new Date(product.updatedAt).toLocaleDateString() : '---'}</span>
            </div>
          </div>
          {showActions && (
            <div className={styles.actionButtons}>
              <button 
                className={styles.actionBtn} 
                onClick={(e) => { e.stopPropagation(); onEdit?.(product); }}
                title={t('common.actions.edit')}
              >
                <Edit2 size={16} />
              </button>
              <button 
                className={styles.actionBtn} 
                onClick={(e) => { e.stopPropagation(); onDelete?.(product); }}
                title={t('common.actions.delete')}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>
        <div className={styles.checkboxWrapper}>
          <CheckIcon size={14} className={styles.checkIcon} strokeWidth={3} />
        </div>
      </div>
    );
  };

  const renderSupplierCard = () => {
    const supplier = data;
    const isInactive = supplier.estado === 'INACTIVO';

    return (
      <div className={styles.cardBody}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.avatarWrapper}>
              {supplier.nombre?.charAt(0)}
            </div>
            <div className={styles.headerInfo}>
              <h3 className={styles.title}>{supplier.nombre}</h3>
              <p className={styles.subtitle}>
                {supplier.rif} • {supplier.categoria || t('common.labels.supplier')}
              </p>
            </div>
          </div>
          <div className={`${styles.badge} ${isInactive ? styles.badgeDanger : ''}`}>
            <span className={`${styles.badgeDot} ${isInactive ? styles.badgeDotDanger : ''}`}></span>
            {isInactive ? t('common.status.inactive') : t('common.status.active')}
          </div>
        </div>

        <div className={styles.gridDetails}>
          <div>
            <div className={styles.detailLabel}>{t('common.labels.contact')}</div>
            <div className={styles.detailValue}>{supplier.telefono || '---'}</div>
          </div>
          <div>
            <div className={styles.detailLabel}>{t('common.labels.email')}</div>
            <div className={styles.detailValue}>{supplier.email ? supplier.email.split('@')[0] + '@' : '---'}</div>
          </div>
          <div>
            <div className={styles.detailLabel}>{t('common.labels.category')}</div>
            <div className={styles.detailValue}>{supplier.categoria || 'General'}</div>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            <div className={styles.footerRow}>
              <span className={styles.footerLabel}>{t('common.labels.last_purchase')}</span>
              <span className={styles.footerSmall}>{supplier.ultimaCompra || t('common.labels.no_records')}</span>
            </div>
          </div>
          {showActions && (
            <div className={styles.actionButtons}>
              <button 
                className={styles.actionBtn} 
                onClick={(e) => { e.stopPropagation(); onEdit?.(supplier); }}
                title={t('common.actions.edit')}
              >
                <Edit2 size={16} />
              </button>
              <button 
                className={styles.actionBtn} 
                onClick={(e) => { e.stopPropagation(); onDelete?.(supplier); }}
                title={t('common.actions.delete')}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>
        <div className={styles.checkboxWrapper}>
          <CheckIcon size={14} className={styles.checkIcon} strokeWidth={3} />
        </div>
      </div>
    );
  };

  const renderClientCard = () => {
    const client = data;
    const isPending = client.estado === 'PENDIENTE';

    return (
      <div className={styles.cardBody}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.avatarWrapper}>
              {client.nombre?.charAt(0)}
            </div>
            <div className={styles.headerInfo}>
              <h3 className={styles.title}>{client.nombre}</h3>
              <p className={styles.subtitle}>
                {client.rif} • {t('common.status.registered')}
              </p>
            </div>
          </div>
          <div className={`${styles.badge} ${isPending ? styles.badgeDanger : ''}`}>
            <span className={`${styles.badgeDot} ${isPending ? styles.badgeDotDanger : ''}`}></span>
            {isPending ? t('common.status.pending') : t('common.status.active')}
          </div>
        </div>

        <div className={styles.gridDetails}>
          <div>
            <div className={styles.detailLabel}>{t('common.labels.contact')}</div>
            <div className={styles.detailValue}>{client.telefono || '---'}</div>
          </div>
          <div>
            <div className={styles.detailLabel}>{t('common.labels.email')}</div>
            <div className={styles.detailValue}>{client.email ? client.email.split('@')[0] + '@' : '---'}</div>
          </div>
          <div>
            <div className={styles.detailLabel}>{t('common.labels.balance')}</div>
            <div className={`${styles.detailValue} ${isPending ? styles.textDanger : ''}`}>
              {formatPrice(client.saldo)}
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            <div className={styles.footerRow}>
              <span className={styles.footerLabel}>{t('common.labels.last_purchase')}</span>
              <span className={styles.footerSmall}>{client.ultimaCompra || t('common.labels.no_records')}</span>
            </div>
          </div>
          {showActions && (
            <div className={styles.actionButtons}>
              <button 
                className={styles.actionBtn} 
                onClick={(e) => { e.stopPropagation(); onEdit?.(client); }}
                title={t('common.actions.edit')}
              >
                <Edit2 size={16} />
              </button>
              <button 
                className={styles.actionBtn} 
                onClick={(e) => { e.stopPropagation(); onDelete?.(client); }}
                title={t('common.actions.delete')}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>
        <div className={styles.checkboxWrapper}>
          <CheckIcon size={14} className={styles.checkIcon} strokeWidth={3} />
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (type) {
      case 'product':
        return renderProductCard();
      case 'supplier':
        return renderSupplierCard();
      case 'client':
        return renderClientCard();
      default:
        return children;
    }
  };

  return (
    <div 
      className={`${styles.card} ${styles[`card${theme.charAt(0).toUpperCase() + theme.slice(1)}`]}`}
      onClick={onClick}
    >
      {renderContent()}
      {isOpen && (
        <ActionMenu 
          data={data} 
          type={type} 
          triggerRect={triggerRect} 
        />
      )}
    </div>
  );
});

export default ModernCard;