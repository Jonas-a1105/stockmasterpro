import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { ProductImage } from '../ProductImage/ProductImage';
import { formatPrice, formatPriceVES } from '@/utils/formatters';
import styles from './InventoryRow.module.css';

interface Product {
  id: number | string;
  img?: string;
  nombre: string;
  sku?: string;
  categoria?: string;
  stock: number;
  stockMin?: number;
  precio: number;
  unidad?: string;
  unit?: string;
}

interface InventoryRowProps {
  product: Product;
  isActive?: boolean;
  onSelect?: (selected: boolean) => void;
}

export const InventoryRow = React.memo(({ product, isActive, onSelect }: InventoryRowProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const systemSettings = useStore(state => state.systemSettings) || {};

  const exchangeRate = systemSettings.exchangeRateMode === 'auto'
    ? (systemSettings.dolarOfDay || 1)
    : (systemSettings.manualExchangeRate || 1);

  const priceVES = product.precio * exchangeRate;

  const minStock = product.stockMin || 5;
  const isLowStock = product.stock <= minStock;
  const isAgotado = product.stock <= 0;

  const getStatusClass = () => {
    if (isAgotado) return styles.statusDanger;
    if (isLowStock) return styles.statusPending;
    return styles.statusSuccess;
  };

  const getStatusLabel = () => {
    if (isAgotado) return t('inventory.tabs.out_of_stock');
    if (isLowStock) return t('inventory.tabs.low_stock');
    return t('inventory.tabs.in_stock');
  };

  return (
    <div
      onClick={() => navigate(`/inventory/${product.id}`)}
      className={`${styles.tr} ${styles.gridInventory} ${isActive ? styles.trActive : ''}`}
    >
      <div
        className={`${styles.checkbox} ${isActive ? styles.checkboxChecked : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(!isActive);
        }}
      >
        {isActive && <Check size={12} strokeWidth={3} />}
      </div>

      <div className={styles.cellNameWrap}>
        <div className={`${styles.avatar} ${isActive ? styles.avatarActive : ''}`}>
          <div className={styles.avatarInner}>
            <ProductImage
              src={product.img}
              category={product.categoria}
              alt={product.nombre}
              className={styles.productImg}
            />
          </div>
        </div>
        <div className={styles.cellMeta}>
          <span className={styles.cellName} title={product.nombre}>
            {product.nombre}
          </span>
          <span className={styles.sku}>
            {product.sku || 'N/A'}
          </span>
        </div>
      </div>

      <span className={`${styles.cellData} ${isActive ? styles.cellDataActive : ''}`}>
        {product.categoria || t('common.labels.uncategorized')}
      </span>

      <span className={`${styles.cellData} ${isActive ? styles.cellDataActive : ''}`}>
        {product.stock} <span className={styles.unit}>{t('inventory.units.und')}</span>
      </span>

      <div className={styles.priceCell}>
        <span className={styles.priceMain}>{formatPrice(product.precio)}</span>
        <span className={styles.priceVES}>{formatPriceVES(priceVES)}</span>
      </div>

      <div>
        <span className={`${styles.statusPill} ${isActive ? styles.statusActiveRow : getStatusClass()}`}>
          <div className={`${styles.statusDot} ${isActive ? styles.statusDotActive : ''}`} />
          {getStatusLabel()}
        </span>
      </div>

    </div>
  );
});

export default InventoryRow;