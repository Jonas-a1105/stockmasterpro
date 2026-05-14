import React, { useMemo } from 'react';
import { Sparkles, Plus } from 'lucide-react';
import styles from './ProductRecommendations.module.css';
import { useTranslation } from 'react-i18next';
import { formatPriceVES } from '@/utils/formatters';
import { useRecommendationsQuery } from '../../services/useSales';

interface Product {
  id: number;
  nombre: string;
  categoria: string;
  precio: number;
  stock: number;
  img?: string;
}

interface ProductRecommendationsProps {
  cart: { id: number; categoria?: string }[];
  allProducts: Product[];
  onAdd: (product: Product) => void;
  bcvRate: number;
}

export const ProductRecommendations = ({ cart, onAdd, bcvRate }: ProductRecommendationsProps) => {
  const { t } = useTranslation();
  
  const productIds = useMemo(() => cart.map(item => item.id), [cart]);
  
  const { data: recommendedProducts = [], isLoading } = useRecommendationsQuery(productIds);

  if (productIds.length === 0 || (!isLoading && recommendedProducts.length === 0)) return null;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Sparkles size={16} className={styles.icon} />
        <span>Sugerencias Inteligentes (Smart Linking)</span>
      </div>
      <div className={styles.list}>
        {isLoading ? (
          <span className={styles.loadingText}>Cargando recomendaciones...</span>
        ) : (
          recommendedProducts.map((product: Product) => (
            <div key={product.id} className={styles.itemCard}>
              <div className={styles.itemInfo}>
                <span className={styles.itemName}>{product.nombre}</span>
                <span className={styles.itemPrice}>{formatPriceVES(product.precio)}</span>
              </div>
              <button 
                onClick={() => onAdd(product)} 
                className={styles.addBtn}
                title="Agregar sugerencia al carrito"
                disabled={product.stock <= 0}
              >
                <Plus size={16} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
