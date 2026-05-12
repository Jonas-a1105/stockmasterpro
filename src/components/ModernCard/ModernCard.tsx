import React from 'react';
import { Package, MoreVertical, Check as CheckIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { ActionMenu } from '@/features/inventory/components/ActionMenu/ActionMenu';
import { formatPrice } from '@/utils/formatters';
import styles from './ModernCard.module.css';

interface ModernCardData {
  id: number | string;
  nombre: string;
  img?: string;
  categoria?: string;
  subcategoria?: string;
  precio: number;
  stock: number;
  sku?: string;
  updatedAt?: string | Date;
  estado?: string;
  rif?: string;
  telefono?: string;
  email?: string;
  ultimaCompra?: string;
  saldo?: number;
  [key: string]: unknown;
}

interface ModernCardProps {
  data: ModernCardData;
  type: 'product' | 'client' | 'supplier';
  theme?: 'light' | 'dark';
  onEdit?: (data: ModernCardData) => void;
  onDelete?: (data: ModernCardData) => void;
  onClick?: () => void;
  showActions?: boolean;
  children?: React.ReactNode;
}

export const ModernCard = React.memo(({
  data,
  type,
  theme = 'light',
  onEdit,
  onDelete,
  onClick,
  showActions = true,
  children
}: ModernCardProps) => {
  const { t } = useTranslation();
  const openMenuId = useStore(state => state.openMenuId);
  const setOpenMenuId = useStore(state => state.setOpenMenuId);
  const systemSettings = useStore(state => state.systemSettings) || {};
  
  const [triggerRect, setTriggerRect] = React.useState<DOMRect | null>(null);
  const isOpen = openMenuId === `${type}-${data.id}`;

  const handleMoreClick = (e: React.MouseEvent) => {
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
    const isOutOfStock = product.stock === 0 || product.estado === 'Agotado';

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
          {showActions && (
            <button 
              className={`${styles.moreBtn} ${isOpen ? styles.moreBtnActive : ''}`}
              onClick={handleMoreClick}
              title={t('common.action')}
            >
              <MoreVertical size={20} />
            </button>
          )}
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
              <span className={styles.footerSmall}>{product.updatedAt ? new Date(product.updatedAt as string).toLocaleDateString() : '---'}</span>
            </div>
          </div>
        </div>
        <div className={styles.checkboxWrapper}>
          <CheckIcon size={14} className={styles.checkIcon} strokeWidth={3} />
        </div>
      </div>
    );
  };

  const renderSupplierCard = () => {
    const supplier = data;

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
          {showActions && (
            <button 
              className={`${styles.moreBtn} ${isOpen ? styles.moreBtnActive : ''}`}
              onClick={handleMoreClick}
              title={t('common.action')}
            >
              <MoreVertical size={20} />
            </button>
          )}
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
          {showActions && (
            <button 
              className={`${styles.moreBtn} ${isOpen ? styles.moreBtnActive : ''}`}
              onClick={handleMoreClick}
              title={t('common.action')}
            >
              <MoreVertical size={20} />
            </button>
          )}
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
      className={`${styles.card} ${theme === 'dark' ? styles.dark : ''}`}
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