import React from 'react';
import { 
  MoreVertical, Phone, Mail, 
  MapPin, Calendar, Truck,
  Briefcase, TrendingUp
} from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { StatusBadge } from '../inventory/StatusBadge.jsx';
import { ActionMenu } from '../inventory/ActionMenu.jsx';
import { formatPrice } from '../../utils/formatters.js';

export const SupplierCard = React.memo(({ supplier, viewMode }) => {
  const openMenuId = useStore(state => state.openMenuId);
  const setOpenMenuId = useStore(state => state.setOpenMenuId);

  const openModal = useStore(state => state.openModal);
  const isOpen = openMenuId === `supplier-${supplier.id}`;

  const toggleMenu = (e) => {
    e.stopPropagation();
    setOpenMenuId(isOpen ? null : `supplier-${supplier.id}`);
  };

  if (viewMode === 'list') {
    return (
      <div
        onClick={() => openModal('supplierProfile', supplier)}
        className={`bg-white rounded-system-card p-3 shadow-sm border border-slate-200 hover:border-brand/30 hover:shadow-md transition-all duration-300 flex items-center gap-3 sm:gap-4 group shrink-0 relative hover:-translate-y-0.5 cursor-pointer animate-in fade-in ${isOpen ? 'z-50 border-brand/40 shadow-lg' : 'z-0'}`}
      >
        <div className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-system-card flex items-center justify-center font-bold text-xl bg-brand/5 text-brand border border-slate-100 relative group-hover:scale-105 transition-transform duration-500`}>
          {supplier.nombre.charAt(0)}
        </div>
        
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <h3 className="matte-card-title">
            {supplier.nombre}
          </h3>
          
          <div className="flex items-center gap-2 mt-1 flex-wrap transition-colors duration-300">
            <span className="text-[10px] text-slate-400 group-hover:text-slate-500 font-mono transition-colors matte-label">{supplier.rif}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300 group-hover:bg-brand/40 transition-colors"></span>
            <span className="matte-label text-slate-400 group-hover:text-slate-500 transition-colors">{supplier.categoria || 'Proveedor'}</span>
          </div>
          
          <div className="flex md:hidden items-center gap-2 mt-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              <Phone size={12} className="text-slate-400" />
              <span className="text-[11px] font-semibold text-slate-700">{supplier.telefono}</span>
            </div>
          </div>
        </div>
        
        <div className="hidden md:flex flex-col items-end gap-1 px-4 border-r border-slate-100">
          <span className="matte-label text-slate-400">Contacto</span>
          <div className="flex items-center gap-1.5">
            <Mail size={14} className="text-slate-400" />
            <span className="font-semibold text-sm text-slate-700 truncate max-w-[120px]">{supplier.email}</span>
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-end gap-0.5 px-4 lg:px-6">
          <span className="matte-label text-slate-400">Suministrado</span>
          <span className="font-semibold text-sm leading-tight text-slate-800">
            {formatPrice(supplier.totalSuministrado)}
          </span>
          <span className="text-[9px] text-slate-400 matte-label">Última: {supplier.ultimaCompra || 'Sin registros'}</span>
        </div>
        
        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 shrink-0 pl-1">
          <StatusBadge estado={supplier.estado} />
          
          <div className="relative">
            <button onClick={toggleMenu} className={`text-slate-300 hover:text-slate-600 transition-colors p-1 rounded-system-card hover:bg-slate-50 ${isOpen ? 'text-brand bg-brand/5' : ''}`}>
              <MoreVertical size={20} />
            </button>
            {isOpen && <ActionMenu supplier={supplier} type="supplier" />}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => openModal('supplierProfile', supplier)}
      className={`bg-white rounded-system-card shadow-sm border border-slate-200 hover:border-brand/30 hover:shadow-md transition-all duration-300 group flex flex-col shrink-0 relative hover:-translate-y-1 cursor-pointer animate-in fade-in ${isOpen ? 'z-50 border-brand/40 shadow-lg' : 'z-0'}`}
    >
      <div className={`h-32 w-full overflow-hidden flex items-center justify-center relative border-b border-slate-100 rounded-t-xl font-bold text-4xl transition-colors duration-500 bg-slate-50 text-slate-400 group-hover:bg-brand/5 group-hover:text-brand`}>
         {supplier.nombre.charAt(0)}
         <div className="absolute top-3 left-3 flex gap-1">
            <StatusBadge estado={supplier.estado} />
         </div>
      </div>
      <div className="p-4 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-2">
           <div className="flex-1 pr-2">
              <h3 className="matte-card-title mb-1">
                {supplier.nombre}
              </h3>
              <span className="matte-label text-slate-400 group-hover:text-slate-500 block font-mono transition-colors">
                {supplier.rif}
              </span>
           </div>
           <div className="relative">
            <button onClick={toggleMenu} className={`text-slate-300 hover:text-slate-600 transition-colors p-1 rounded-system-card hover:bg-slate-50 ${isOpen ? 'text-brand bg-brand/5' : ''}`}>
              <MoreVertical size={18} />
            </button>
            {isOpen && <ActionMenu supplier={supplier} type="supplier" />}
          </div>
        </div>
        <div className="mt-auto pt-3 border-t border-slate-100 flex justify-between items-end">
           <div>
             <span className="matte-label text-slate-400 block mb-0.5">Suministrado</span>
             <span className="font-semibold text-sm text-slate-700">{formatPrice(supplier.totalSuministrado)}</span>
           </div>
           <div className="text-right">
             <span className="matte-label text-slate-400 block mb-0.5">Categoría</span>
             <span className="font-semibold text-slate-800 text-xs">{supplier.categoria || 'General'}</span>
           </div>
        </div>
      </div>
    </div>
  );
});
