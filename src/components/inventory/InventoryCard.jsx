import React from 'react';
import { 
  Box, MoreVertical, Calendar, TrendingUp
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { StatusBadge } from './StatusBadge.jsx';
import { ActionMenu } from './ActionMenu.jsx';
import { formatPrice, formatPriceVES } from '../../utils/formatters.js';

/**
 * Optimized Inventory Card component with original CSS fade-in animation.
 * Wrapped in React.memo for performance.
 * Now manages z-index dynamically when the ActionMenu is open.
 */
export const InventoryCard = React.memo(({ product, viewMode }) => {
  const openMenuId = useStore(state => state.openMenuId);
  const setOpenMenuId = useStore(state => state.setOpenMenuId);

  const setSelectedProduct = useStore(state => state.setSelectedProduct);
  const isExpiringSoon = (date) => date && typeof date === 'string' && date.includes('2026-04');
  const isOpen = openMenuId === product.id;

  const toggleMenu = (e) => {
    e.stopPropagation();
    setOpenMenuId(isOpen ? null : product.id);
  };

  if (viewMode === 'list') {
    return (
      <div
        onClick={() => setSelectedProduct(product)}
        className={`bg-white rounded-system-card p-3 shadow-sm border border-slate-200 hover:border-brand/30 hover:shadow-md transition-all duration-300 flex items-center gap-3 sm:gap-4 group shrink-0 relative hover:-translate-y-0.5 cursor-pointer animate-in fade-in ${isOpen ? 'z-50 border-brand/40 shadow-lg' : 'z-0'}`}
      >
        <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-system-card overflow-hidden bg-slate-100 border border-slate-100 relative">
          <img 
            src={product.img} 
            alt={product.nombre} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
          />
          {isExpiringSoon(product.vencimiento) && (
            <div className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-system-card animate-pulse shadow-sm" title="Vence Pronto">
              <Calendar size={12} />
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <h3 className="matte-card-title">
            {product.nombre}
          </h3>
          
          <div className="flex items-center gap-2 mt-1 flex-wrap transition-colors duration-300">
            <span className="matte-label text-slate-400 group-hover:text-slate-500 tracking-wider font-mono transition-colors">{product.sku}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300 group-hover:bg-brand/40 transition-colors"></span>
            <span className="matte-label text-slate-400 group-hover:text-slate-500 truncate transition-colors">{product.categoria}</span>
          </div>
          
          <div className="flex md:hidden items-center gap-2 mt-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              <Box size={12} className={product.stock === 0 ? 'text-red-400' : 'text-slate-400'} />
              <span className={`matte-label ${product.stock === 0 ? 'text-red-500' : 'text-slate-700'}`}>{product.stock} {product.unidad}</span>
            </div>
          </div>
        </div>
        
        <div className="hidden md:flex flex-col items-end gap-1 px-4 border-r border-slate-100">
          <span className="matte-label text-slate-400">Stock</span>
          <div className="flex items-center gap-1.5">
            <Box size={14} className={product.stock === 0 ? 'text-red-400' : 'text-slate-400'} />
            <span className={`font-semibold text-sm ${product.stock === 0 ? 'text-red-500' : 'text-slate-700'}`}>{product.stock} <span className="text-xs font-medium text-slate-400">{product.unidad}</span></span>
          </div>
        </div>

        <div className="hidden md:flex flex-col items-end gap-0.5 px-4 lg:px-6">
          <span className="matte-label text-slate-400">Precio</span>
          <span className="font-semibold text-slate-800 text-sm leading-tight flex items-center gap-1">
            {formatPrice(product.precio)} {product.alertaCosto && <TrendingUp size={12} className="text-amber-500" title="Variación de Costo" />}
          </span>
          <span className="matte-label text-slate-500">{formatPriceVES(product.precioVES)}</span>
        </div>
        
        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 shrink-0 pl-1">
          <StatusBadge estado={product.estado} />
          
          <div className="relative">
            <button onClick={toggleMenu} className={`text-slate-300 hover:text-slate-600 transition-colors p-1 rounded-system-card hover:bg-slate-50 ${isOpen ? 'text-brand bg-brand/5' : ''}`}>
              <MoreVertical size={20} />
            </button>
            {isOpen && <ActionMenu product={product} />}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => setSelectedProduct(product)}
      className={`bg-white rounded-system-card shadow-sm border border-slate-200 hover:border-brand/30 hover:shadow-md transition-all duration-300 group flex flex-col shrink-0 relative hover:-translate-y-1 cursor-pointer animate-in fade-in ${isOpen ? 'z-50 border-brand/40 shadow-lg' : 'z-0'}`}
    >
      <div className="h-40 w-full overflow-hidden bg-slate-100 relative border-b border-slate-100 rounded-t-xl">
         <img 
            src={product.img} 
            alt={product.nombre} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
         />
         <div className="absolute top-3 left-3 flex gap-1">
            <StatusBadge estado={product.estado} />
         </div>
         {isExpiringSoon(product.vencimiento) && (
            <div className="absolute top-3 right-3 bg-red-500 text-white p-1.5 rounded-system-card shadow-sm animate-pulse" title="Vence Pronto">
               <Calendar size={14} />
            </div>
         )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-2">
           <div className="flex-1 pr-2">
              <h3 className="matte-card-title mb-1">
                {product.nombre}
              </h3>
              <span className="matte-label text-slate-400 group-hover:text-slate-500 tracking-wider block font-mono transition-colors">
                {product.sku}
              </span>
           </div>
           <div className="relative">
            <button onClick={toggleMenu} className={`text-slate-300 hover:text-slate-600 transition-colors p-1 rounded-system-card hover:bg-slate-50 ${isOpen ? 'text-brand bg-brand/5' : ''}`}>
              <MoreVertical size={18} />
            </button>
            {isOpen && <ActionMenu product={product} />}
          </div>
        </div>
        <div className="mt-auto pt-3 border-t border-slate-100 flex justify-between items-end">
           <div>
             <span className="matte-label text-slate-400 block mb-0.5">Stock</span>
             <span className={`font-semibold text-sm ${product.stock === 0 ? 'text-red-500' : 'text-slate-700'}`}>{product.stock} {product.unidad}</span>
           </div>
           <div className="text-right">
             <span className="font-bold text-slate-800 flex items-center justify-end gap-1 leading-tight">
                 {product.alertaCosto && <TrendingUp size={10} className="text-amber-500" />} {formatPrice(product.precio)}
              </span>
              <span className="matte-label text-slate-500 block">{formatPriceVES(product.precioVES)}</span>
           </div>
        </div>
      </div>
    </div>
  );
});
