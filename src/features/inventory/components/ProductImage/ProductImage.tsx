import React, { useState } from 'react';
import { 
  Package, Utensils, Beer, Sparkles, Cpu, 
  Stethoscope, Hammer, ShoppingCart, Apple, 
  Coffee, Pill, ShieldCheck, Box
} from 'lucide-react';
import styles from './ProductImage.module.css';

const CATEGORY_ICONS: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  'alimentos': Apple,
  'viveres': Utensils,
  'bebidas': Beer,
  'licores': Beer,
  'limpieza': Sparkles,
  'hogar': Sparkles,
  'electronica': Cpu,
  'tecnologia': Cpu,
  'salud': Pill,
  'farmacia': Stethoscope,
  'ferreteria': Hammer,
  'construccion': Hammer,
  'cafe': Coffee,
  'snacks': ShoppingCart,
  'seguridad': ShieldCheck,
  'general': Package,
};

const CATEGORY_GRADIENTS: Record<string, string> = {
  'alimentos': styles.grad_alimentos,
  'viveres': styles.grad_viveres,
  'bebidas': styles.grad_bebidas,
  'licores': styles.grad_bebidas,
  'limpieza': styles.grad_limpieza,
  'hogar': styles.grad_limpieza,
  'electronica': styles.grad_electronica,
  'tecnologia': styles.grad_electronica,
  'farmacia': styles.grad_farmacia,
  'ferreteria': styles.grad_ferreteria,
  'default': styles.grad_default,
};

interface ProductImageProps {
  src?: string;
  category?: string;
  alt?: string;
  className?: string;
}

export const ProductImage = ({ src, category, alt, className = "" }: ProductImageProps) => {
  const [error, setError] = useState(false);
  const isPlaceholder = !src || src.includes('placeholder.png');
  
  const getIconData = () => {
    const cat = (category || 'general').toLowerCase();
    
    let FoundIcon = CATEGORY_ICONS['general'];
    let gradient = CATEGORY_GRADIENTS['default'];

    for (const [key, icon] of Object.entries(CATEGORY_ICONS)) {
      if (cat.includes(key)) {
        FoundIcon = icon;
        gradient = Object.entries(CATEGORY_GRADIENTS).find(([gKey]) => cat.includes(gKey))?.[1] || CATEGORY_GRADIENTS['default'];
        break;
      }
    }

    return { Icon: FoundIcon, gradient };
  };

  if (error || isPlaceholder) {
    const { Icon, gradient } = getIconData();
    return (
      <div className={`${styles.placeholder} ${gradient} ${className}`}>
        <Icon size="40%" strokeWidth={1.5} className="opacity-80" />
      </div>
    );
  }

  return (
    <img 
      src={src} 
      alt={alt} 
      className={`${styles.img} ${className}`}
      onError={() => setError(true)}
      loading="lazy"
      decoding="async"
    />
  );
};

export default ProductImage;