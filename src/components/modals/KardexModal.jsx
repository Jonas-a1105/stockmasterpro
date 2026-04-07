import React, { useState, useMemo, useEffect, useRef } from 'react';
import { History, X, Calendar, Filter, Download as DownloadIcon, Search, ChevronLeft, ChevronRight, List, MousePointer2 } from 'lucide-react';
import { useStore } from '../../store/useStore.js';

export const KardexModal = () => {
  const { modals, closeModal, movements } = useStore();
  const { isOpen, product: prod } = modals?.kardex || {};

  // Estados para modo y paginación
  const [viewMode, setViewMode] = useState('paginated'); // 'paginated' | 'scroll'
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [visibleCount, setVisibleCount] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');

  const scrollContainerRef = useRef(null);
  const observerRef = useRef(null);

  // Filtrado de datos
  const filteredHistorial = useMemo(() => {
    if (!prod) return [];
    const safeMovements = Array.isArray(movements) ? movements : [];
    let result = safeMovements.filter(m => Number(m.product_id) === Number(prod.id));

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(m =>
        (m.motivo || '').toLowerCase().includes(term) ||
        (m.tipo || '').toLowerCase().includes(term) ||
        (m.usuario || '').toLowerCase().includes(term)
      );
    }

    return result.sort((a, b) => {
      const dateA = a.fecha ? new Date(a.fecha).getTime() : 0;
      const dateB = b.fecha ? new Date(b.fecha).getTime() : 0;
      return dateB - dateA;
    });
  }, [movements, prod?.id, searchTerm]);

  // Lógica de Paginación
  const totalPages = itemsPerPage > 0 ? Math.ceil(filteredHistorial.length / itemsPerPage) : 0;
  const pagedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredHistorial.slice(Math.max(0, start), Math.max(0, start + itemsPerPage));
  }, [filteredHistorial, currentPage, itemsPerPage]);

  // Lógica de Scroll Infinito
  const scrollItems = useMemo(() => {
    return filteredHistorial.slice(0, visibleCount);
  }, [filteredHistorial, visibleCount]);

  // Observer para Scroll Infinito
  // Infinite scroll observer - stable version to avoid loops
  useEffect(() => {
    if (viewMode !== 'scroll' || !isOpen) {
      if (observerRef.current) observerRef.current.disconnect();
      return;
    }

    const sentinel = document.getElementById('kardex-sentinel');
    if (!sentinel) return;

    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        // Functional update ensures we always have the latest value without needing it in deps
        setVisibleCount(prev => prev + 10);
      }
    }, {
      threshold: 0.1,
      root: scrollContainerRef.current
    });

    observerRef.current.observe(sentinel);

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [viewMode, isOpen, filteredHistorial?.length]); // Removed visibleCount dependency

  if (!isOpen || !prod) return null;

  const displayedItems = viewMode === 'paginated' ? pagedItems : scrollItems;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-100" onClick={() => closeModal('kardex')}>
      <div className="bg-white rounded-system-card w-full max-w-5xl h-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-98 duration-100" onClick={e => e.stopPropagation()}>

        <div className="px-6 sm:px-8 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-3">
              <History className="text-blue-500" /> Historial Kárdex Completo
            </h2>
            <p className="text-sm text-slate-500 mt-1 font-medium">{prod.nombre} ({prod.sku || 'S/N'})</p>
          </div>
          <div className="flex items-center gap-4">
            {/* Toggle de Modo */}
            <div className="matte-tabs-group">
              <button
                onClick={() => setViewMode('paginated')}
                className={`matte-tab-item flex items-center gap-2 ${viewMode === 'paginated' ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
              >
                <List size={14} /> Paginación
              </button>
              <button
                onClick={() => setViewMode('scroll')}
                className={`matte-tab-item flex items-center gap-2 ${viewMode === 'scroll' ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
              >
                <MousePointer2 size={14} /> Scroll
              </button>
            </div>
            <button onClick={() => closeModal('kardex')} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-full transition-colors"><X size={24} /></button>
          </div>
        </div>

        <div className="px-6 sm:px-8 py-4 border-b border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-white">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative group flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand transition-colors" size={18} />
              <input
                type="text"
                placeholder="Buscar en historial..."
                className="input-standard !pl-10"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                  setVisibleCount(10);
                }}
              />
            </div>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-system-card text-sm font-medium text-slate-600">
              <Calendar size={16} /> <span className="hidden sm:inline">Desde:</span>
              <input type="date" className="bg-transparent outline-none text-slate-800" />
            </div>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <button className="btn-secondary !px-4 hover:bg-slate-100 transition-colors">
              <DownloadIcon size={16} /> Exportar
            </button>
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto custom-scrollbar p-0 bg-white"
        >
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm border-b border-slate-200">
              <tr>
                <th className="py-4 px-6 sm:px-8 matte-label text-slate-400">Fecha</th>
                <th className="py-4 px-6 matte-label text-slate-400">Tipo Movimiento</th>
                <th className="py-4 px-6 matte-label text-slate-400">Cantidad</th>
                <th className="py-4 px-6 matte-label text-slate-400">Motivo</th>
                <th className="py-4 px-6 matte-label text-slate-400">Usuario</th>
              </tr>
            </thead>
            <tbody>
              {(displayedItems || []).length > 0 ? (
                displayedItems.map((mov, i) => (
                  <tr key={mov.id || `mov-${i}`} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 sm:px-8 text-sm font-semibold text-slate-600">
                      {mov.fecha ? new Date(mov.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : '---'}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${mov.tipo === 'ENTRADA' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                          mov.tipo === 'SALIDA' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                            'bg-amber-50 text-amber-600 border-amber-100'
                        }`}>
                        {mov.tipo || 'DESCONOCIDO'}
                      </span>
                    </td>
                    <td className={`py-4 px-6 text-base font-bold ${['ENTRADA', 'AJUSTE', 'CORRECCION_SUMA'].includes(mov.tipo) ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {['ENTRADA', 'AJUSTE', 'CORRECCION_SUMA'].includes(mov.tipo) ? '+' : '-'}{mov.cantidad || 0}
                    </td>
                    <td className="py-4 px-6 text-sm font-medium text-slate-800">
                      <div>{mov.motivo || 'Sin motivo'}</div>
                    </td>
                    <td className="py-4 px-6 matte-label text-slate-400">
                      {mov.usuario || 'Admin'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-20 text-center text-slate-400 italic">
                    No se encontraron movimientos registrados.
                  </td>
                </tr>
              )}

              {viewMode === 'scroll' && visibleCount < (filteredHistorial?.length || 0) && (
                <tr id="kardex-sentinel">
                  <td colSpan="5" className="py-8 text-center text-slate-400 animate-pulse">
                    Cargando más movimientos...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {viewMode === 'paginated' && totalPages > 1 && (
          <div className="px-8 py-4 border-t border-slate-100 flex justify-between items-center bg-white">
            <span className="text-sm font-medium text-slate-400">
              Página <span className="text-slate-800">{currentPage}</span> de <span className="text-slate-800">{totalPages}</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => prev - 1)}
                className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
                title="Anterior"
              >
                <ChevronLeft size={20} />
              </button>

              <div className="flex items-center gap-1">
                <span className="text-sm font-bold px-3 py-1 bg-slate-100 rounded-md text-slate-700">
                  {currentPage}
                </span>
              </div>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => prev + 1)}
                className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
                title="Siguiente"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
