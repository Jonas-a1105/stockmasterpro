import { 
  ArrowLeft, Printer, MinusCircle, Edit3, Package, 
  MapPin, Calendar, DollarSign, AlertTriangle, Truck, History 
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { StatusBadge } from './inventory/StatusBadge.jsx';
import { formatPrice, formatPriceVES } from '../utils/formatters.js';
import { useMemo } from 'react';

export const ProductDetail = () => {
  const { selectedProduct: prod, setSelectedProduct, openModal, movements } = useStore();

  if (!prod) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center animate-pulse">
        <Package className="mx-auto h-12 w-12 text-slate-300 mb-4" />
        <p className="text-slate-500 font-medium">Cargando producto...</p>
      </div>
    </div>
  );

  const isExpiringSoon = (date) => date && typeof date === 'string' && date.includes('2026-04');

  return (
    <div className="max-w-6xl mx-auto animate-in slide-in-from-right-4">
      {/* HEADER DETALLE */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setSelectedProduct(null)}
            className="matte-btn-back"
          >
            <ArrowLeft size={22} className="matte-btn-back-icon" />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-slate-400 matte-label">Inventario</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-800 matte-label">{prod.sku}</span>
            </div>
            <h1 className="matte-card-title !text-2xl md:!text-3xl !px-0 flex items-center gap-3">
              {prod.nombre}
              <StatusBadge estado={prod.estado} />
            </h1>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button onClick={() => openModal('etiqueta', prod)} className="btn-secondary flex-1 sm:flex-none">
            <Printer size={16} /> Etiqueta
          </button>
          <button onClick={() => openModal('ajuste', prod)} className="flex-1 sm:flex-none bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 px-4 py-2.5 rounded-system-card text-sm font-semibold transition-colors shadow-sm flex items-center justify-center gap-2">
            <MinusCircle size={16} /> Merma/Ajuste
          </button>
          <button onClick={() => openModal('form', prod, 'edit')} className="btn-primary flex-1 sm:flex-none">
            <Edit3 size={16} /> Editar
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* COLUMNA IZQUIERDA: IMAGEN E INFO BÁSICA */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="bg-white rounded-system-card p-4 border border-slate-200 shadow-sm">
            <div className="w-full aspect-square rounded-system-card overflow-hidden bg-slate-100 border border-slate-100 relative">
              <img src={prod.img} alt={prod.nombre} className="w-full h-full object-cover" />
              {isExpiringSoon(prod.vencimiento) && (
                <div className="absolute top-3 left-3 bg-red-500 text-white px-3 py-1.5 rounded-system-card shadow-md flex items-center gap-1.5 animate-pulse matte-label">
                  <Calendar size={14} /> Vence pronto
                </div>
              )}
            </div>
            <div className="p-4 flex flex-col gap-4">
              <div>
                <span className="text-slate-400 block mb-1 matte-label">Categoría</span>
                <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-system-card text-xs font-semibold inline-block">{prod.categoria}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1 matte-label">Variaciones registradas</span>
                {prod.variaciones.length > 0 ? (
                  prod.variaciones.map((v, i) => (
                    <div key={i} className="text-sm font-medium text-slate-800">
                      <span className="text-slate-500">{v.tipo}:</span> {v.valores}
                    </div>
                  ))
                ) : (
                  <span className="text-sm text-slate-400 italic">No aplica</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: PANELES DE DATOS Y KÁRDEX */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-white rounded-system-card p-6 sm:p-8 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-slate-100 p-2 rounded-system-card text-slate-600"><Package size={20} /></div>
              <h2 className="matte-card-title">Almacén y Presentaciones</h2>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div className="col-span-2 sm:col-span-1">
                <span className="text-slate-400 block mb-1 matte-label">Stock actual</span>
                <div className="flex items-end gap-1">
                  <span className={`text-3xl font-bold leading-none ${prod.stock === 0 ? 'text-red-500' : 'text-slate-800'}`}>{prod.stock}</span>
                  <span className="text-sm font-semibold text-slate-500 mb-0.5">{prod.unidad}</span>
                </div>
              </div>
              <div className="col-span-2 sm:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-6 bg-slate-50 p-4 rounded-system-card border border-slate-100">
                  <div>
                    <span className="text-slate-400 block mb-1 matte-label">Conversión</span>
                    <span className="text-sm font-semibold text-slate-700">{prod.presentacion}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-1 matte-label">Ubicación</span>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                      <MapPin size={14} className="text-brand" /> {prod.ubicacion}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-1 matte-label">Vencimiento</span>
                    <div className={`flex items-center gap-1.5 text-sm font-semibold ${isExpiringSoon(prod.vencimiento) ? 'text-red-600' : 'text-slate-700'}`}>
                      <Calendar size={14} /> {prod.vencimiento}
                    </div>
                  </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-system-card p-6 border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-slate-100 p-2 rounded-system-card text-slate-600"><DollarSign size={20} /></div>
                <h2 className="matte-card-title">Costos e Impuestos</h2>
              </div>
              <div className="grid grid-cols-2 gap-6 mb-4">
                <div>
                  <span className="text-slate-400 block mb-1 matte-label">Costo unit.</span>
                  <span className="text-xl font-bold text-slate-700">$ {prod.costo}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1 matte-label">Margen</span>
                  <span className="text-base font-bold text-blue-500 block">{prod.margen} <span className="text-slate-400 text-xs font-medium">({prod.impuestos})</span></span>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <span className="text-slate-400 block mb-1 matte-label">Precio final</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-brand">{formatPrice(prod.precio)}</span>
                  <span className="text-sm font-bold text-slate-400">{formatPriceVES(prod.precioVES)}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-system-card p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-slate-100 p-2 rounded-system-card text-slate-600"><Truck size={20} /></div>
                <h2 className="matte-card-title">Proveedor</h2>
              </div>
              <div className="flex flex-col gap-4">
                <div>
                  <span className="text-slate-400 block mb-0.5 matte-label">Empresa</span>
                  <span className="text-base font-bold text-slate-700">{prod.proveedor}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5 matte-label">Contacto</span>
                  <span className="text-sm font-semibold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-system-card border border-slate-100 inline-block">{prod.contactoProveedor}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-system-card p-6 sm:p-8 border border-slate-200 shadow-sm">
             <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-blue-50 p-2 rounded-system-card text-blue-500"><History size={20} /></div>
                <h2 className="matte-card-title">Movimientos Recientes</h2>
              </div>
              <button onClick={() => openModal('kardex', prod)} className="text-slate-500 border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-system-card transition-colors matte-label">
                Kárdex completo
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-slate-100">
                  <tr>
                    <th className="py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Fecha</th>
                    <th className="py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Tipo</th>
                    <th className="py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Cant</th>
                    <th className="py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {useMemo(() => {
                    const safeMovements = Array.isArray(movements) ? movements : [];
                    return safeMovements
                      .filter(m => Number(m.product_id) === Number(prod.id))
                      .sort((a, b) => {
                        const dateA = a.fecha ? new Date(a.fecha).getTime() : 0;
                        const dateB = b.fecha ? new Date(b.fecha).getTime() : 0;
                        return dateB - dateA;
                      })
                      .slice(0, 5);
                  }, [movements, prod.id]).map((mov, i) => (
                    <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 text-xs font-medium text-slate-500 whitespace-nowrap">
                        {mov.fecha ? new Date(mov.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '---'}
                      </td>
                      <td className="py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider ${
                          mov.tipo === 'ENTRADA' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 
                          mov.tipo === 'SALIDA' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 
                          'bg-amber-50 text-amber-600 border border-amber-100'
                        }`}>
                          {mov.tipo}
                        </span>
                      </td>
                      <td className={`py-4 text-sm font-bold ${['ENTRADA', 'AJUSTE', 'CORRECCION_SUMA', 'COMPRA'].includes(mov.tipo) ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {['ENTRADA', 'AJUSTE', 'CORRECCION_SUMA', 'COMPRA'].includes(mov.tipo) ? '+' : '-'}{mov.cantidad}
                      </td>
                      <td className="py-4">
                        <span className="text-xs font-semibold text-slate-700 block mb-0.5">{mov.motivo || 'Sin motivo'}</span>
                        <span className="text-[10px] text-slate-400 uppercase font-medium">{mov.usuario || 'Admin'}</span>
                      </td>
                    </tr>
                  ))}
                  {movements.filter(m => m.product_id === prod.id).length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-12 text-center text-slate-400 italic text-sm">
                        No hay movimientos registrados para este producto.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
