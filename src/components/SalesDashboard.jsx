import React, { useState, useMemo } from 'react';
import {
  Search, ShoppingCart, Plus, Minus, Trash2,
  User, Receipt, DollarSign, Package, Tag,
  CheckCircle2, AlertCircle, ChevronRight, X,
  LayoutGrid, List, CreditCard, Wallet, Calendar
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { Button } from './ui/Button.jsx';
import { Input } from './ui/Input.jsx';
import { Select } from './ui/Select.jsx';
import { formatPrice, formatPriceVES, formatDateLong } from '../utils/formatters.js';

export const SalesDashboard = () => {
  const {
    products, clients, cart, addToCart,
    updateCartQuantity, removeFromCart, clearCart,
    processSale, salesActiveTab, setSalesActiveTab,
    salesViewMode, setSalesViewMode, sales,
    openConfirmModal
  } = useStore();

  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');

  // Calculations
  const subtotal = cart.reduce((acc, item) => {
    const priceFloat = typeof item.precio === 'number' ? item.precio : parseFloat(String(item.precio).replace('$', '').replace(',', ''));
    return acc + (priceFloat * item.quantity);
  }, 0);

  const tax = subtotal * 0.16;
  const total = subtotal + tax;

  // Daily Revenue & Count Calculation
  const { dailySalesAmount, dailySalesCount } = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = (sales || []).filter(s => s.fecha === today);
    return {
      dailySalesCount: todaySales.length,
      dailySalesAmount: todaySales.reduce((acc, s) => acc + (s.total || 0), 0)
    };
  }, [sales]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.nombre.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());

      const matchesTab = salesActiveTab === 'todos' ||
        p.categoria?.toLowerCase() === salesActiveTab.toLowerCase();

      return matchesSearch && matchesTab;
    });
  }, [products, search, salesActiveTab]);

  const handleConfirmSale = () => {
    if (cart.length === 0) {
      addNotification('Carrito Vacío', 'Agregue productos antes de procesar la venta.', 'warning');
      return;
    }
    if (!selectedClientId) {
      addNotification('Cliente Requerido', 'Debe seleccionar un cliente para la venta.', 'warning');
      return;
    }

    const client = clients?.find(c => c.id === parseInt(selectedClientId));
    if (!client) {
      addNotification('Error', 'El cliente seleccionado no es válido.', 'error');
      return;
    }

    openConfirmModal({
      title: 'Confirmar Venta',
      message: `¿Deseas procesar la venta por un total de $${total.toFixed(2)} al cliente ${client.nombre}?`,
      type: 'info',
      onConfirm: async () => {
        const result = await processSale({
          clientId: client.id,
          cliente: client.nombre,
          total: total,
          metodoPago: metodoPago,
        });

        if (result?.success) {
          setSelectedClientId('');
          setMetodoPago('EFECTIVO');
        } else {
          addNotification('Error de Venta', result?.error || 'Error al procesar la venta', 'error');
        }
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-8 h-full min-h-[calc(100vh-140px)] animate-in fade-in duration-500 overflow-visible">

      {/* 🏛️ HEADER DASHBOARD */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="matte-badge">
              Unidad de venta
            </span>
            <span className="text-slate-400 flex items-center gap-1.5 px-1 matte-label">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              <Calendar size={12} className="opacity-70" /> {formatDateLong()}
            </span>
            <span className="matte-badge [--badge-bg:theme(colors.blue.50/0.5)] [--badge-text:theme(colors.blue.600)] [--badge-border:theme(colors.blue.100/0.5)]">
              Hoy: {dailySalesCount} ventas realizadas
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Ventas
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Gestión de transacciones y facturación en tiempo real
          </p>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-8 overflow-visible">
        {/* 📋 CATALOG AREA (Left) */}
        <div className="flex-1 flex flex-col gap-6 overflow-visible">

          {/* 🔍 Universal Search & Filters Bar (100% Visual Parity) */}
          <div className="flex flex-col xl:flex-row justify-between items-center gap-4 w-full h-auto xl:h-12 mb-2">
            <div className="relative w-full xl:max-w-md h-12">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search size={18} className="text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Buscar por nombre, SKU o categoría..."
                className="input-standard pl-10 h-full w-full shadow-sm bg-white border-slate-200"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3 w-full xl:w-auto h-12">
              {/* FILTROS SEGMENTADOS - UNIVERSAL TOKEN */}
              <div className="matte-tabs-group h-full">
                {['todos', 'alimentos', 'limpieza', 'general'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setSalesActiveTab(tab)}
                    className={`matte-tab-item h-full flex items-center justify-center ${salesActiveTab === tab ? 'matte-tab-item-active' : 'matte-tab-item-inactive'}`}
                  >
                    {tab === 'todos' ? 'Todos' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              <div className="view-toggle-container">
                <button
                  onClick={() => setSalesViewMode('grid')}
                  className={`view-toggle-btn ${salesViewMode === 'grid' ? 'view-toggle-btn-active' : 'view-toggle-btn-inactive'}`}
                >
                  <LayoutGrid size={18} />
                </button>
                <div className="view-toggle-divider" />
                <button
                  onClick={() => setSalesViewMode('list')}
                  className={`view-toggle-btn ${salesViewMode === 'list' ? 'view-toggle-btn-active' : 'view-toggle-btn-inactive'}`}
                >
                  <List size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Product Grid/List Container */}
          <div className={`overflow-y-auto pr-2 custom-scrollbar max-h-[72vh] ${salesViewMode === 'list' ? "flex flex-col gap-3" : "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-max"}`}>
            {filteredProducts.map(product => (
              <div
                key={product.id}
                className={`bg-white group rounded-system-card border border-slate-200 shadow-sm hover:shadow-xl hover:shadow-brand/5 hover:border-brand/30 transition-all duration-300 relative flex ${salesViewMode === 'list' ? "p-3 sm:p-5 items-center gap-4 h-28" : "p-6 flex-col h-full min-h-[320px]"}`}
              >
                {/* Product Image */}
                <div className={`${salesViewMode === 'list' ? "w-16 h-16" : "w-full h-40 mb-4"} rounded-system-card overflow-hidden bg-slate-50 border border-slate-100 flex-shrink-0 relative`}>
                  {product.img ? (
                    <img src={product.img} alt={product.nombre} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300 bg-slate-50">
                      <Package size={salesViewMode === 'list' ? 24 : 40} />
                    </div>
                  )}
                  {product.stock <= product.stockMinimo && (
                    <div className="absolute top-2 right-2 bg-amber-500 text-white p-1 rounded-system-card shadow-sm">
                      <AlertCircle size={14} />
                    </div>
                  )}
                </div>

                <div className={`flex-1 min-w-0 ${salesViewMode === 'list' ? "flex items-center" : "flex flex-col flex-1"}`}>
                  <div className="min-w-0 flex-1">
                    <h4 className="matte-card-title">
                      {product.nombre}
                    </h4>
                    <p className="matte-label text-slate-400 mt-0.5 font-mono">
                      {product.sku}
                    </p>

                    {salesViewMode === 'grid' && (
                      <div className="flex flex-col mt-3">
                        <span className="text-brand text-lg font-bold leading-none">{formatPrice(product.precio)}</span>
                        <span className="matte-label text-slate-500 mt-1">{formatPriceVES(product.precioVES)}</span>
                      </div>
                    )}
                  </div>

                  {salesViewMode === 'list' ? (
                    <div className="text-right flex items-center gap-4 lg:gap-12">
                      <div className="hidden md:flex flex-col items-end px-4 border-r border-slate-100">
                        <span className="matte-label text-slate-400 leading-none mb-1">Existencia</span>
                        <span className={`text-sm font-semibold ${product.stock <= product.stockMinimo ? 'text-amber-500' : 'text-slate-600'}`}>
                          {product.stock} <span className="matte-label text-slate-400">{product.unidad}</span>
                        </span>
                      </div>

                      <div className="flex flex-col items-end min-w-[100px]">
                        <span className="text-brand text-base font-bold leading-none">{formatPrice(product.precio)}</span>
                        <span className="matte-label text-slate-500 mt-1">{formatPriceVES(product.precioVES)}</span>
                      </div>

                      <div className="flex items-center">
                        <Button
                          onClick={() => {
                            if (product.stock <= 0) {
                              alert('Producto sin existencia');
                              return;
                            }
                            addToCart(product);
                          }}
                          variant="primary"
                          disabled={product.stock <= 0}
                          className="h-12 w-12 p-0 rounded-system-card shadow-lg shadow-brand/10 hover:scale-105 transition-transform"
                          icon={Plus}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                      <div className="flex flex-col">
                        <span className="matte-label text-slate-400 leading-none mb-1">Stock</span>
                        <span className={`text-sm font-semibold ${product.stock <= product.stockMinimo ? 'text-amber-500' : 'text-slate-600'}`}>
                          {product.stock} {product.unidad}
                        </span>
                      </div>
                      <Button
                        onClick={() => {
                          if (product.stock <= 0) {
                            alert('Producto sin existencia');
                            return;
                          }
                          addToCart(product);
                        }}
                        variant="primary"
                        disabled={product.stock <= 0}
                        className="h-11 px-5 rounded-system-card shadow-lg shadow-brand/10 text-xs font-semibold"
                        icon={Plus}
                      >
                        {product.stock <= 0 ? 'Agotado' : 'Agregar'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 🛒 CHECKOUT PANEL (Right) */}
        <div className="w-full lg:w-[400px] flex flex-col gap-6 sticky top-0 h-fit">
          <div className="bg-white rounded-system-card border border-slate-200 shadow-xl overflow-hidden flex flex-col border-t-4 border-t-brand">

            {/* Billing Header */}
            <div className="px-6 py-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="bg-brand p-2.5 rounded-system-card text-white shadow-lg shadow-brand/20">
                  <Receipt size={18} />
                </div>
                <h3 className="matte-card-title !px-0 !mb-0 !text-lg">Facturación</h3>
              </div>
              <button
                onClick={() => openConfirmModal({
                  title: 'Vaciar Carrito',
                  message: '¿Estás seguro de que deseas eliminar todos los productos seleccionados?',
                  type: 'warning',
                  onConfirm: clearCart
                })}
                className="matte-label text-slate-400 hover:text-red-500 transition-colors"
                disabled={cart.length === 0}
              >
                Vaciar
              </button>
            </div>

            {/* Cart Items */}
            <div className="p-6 flex-1 max-h-[400px] overflow-y-auto custom-scrollbar space-y-4">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 mb-4">
                    <ShoppingCart size={32} />
                  </div>
                  <p className="text-slate-400 text-sm matte-label text-center">El carrito está vacío.<br />Selecciona productos.</p>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="flex gap-4 items-center animate-in slide-in-from-right-4 transition-all">
                    <div className="w-10 h-10 rounded-system-card bg-slate-50 border border-slate-100 overflow-hidden flex-shrink-0">
                      <img src={item.img} alt="" className="w-full h-full object-cover opacity-80" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h5 className="matte-label text-slate-700 truncate">{item.nombre}</h5>
                      <p className="matte-label text-brand">{formatPrice(item.precio)}</p>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-system-card border border-slate-200/40">
                      <button
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                        className="p-1 hover:bg-white hover:shadow-sm rounded-system-card text-slate-400 hover:text-slate-600 transition-all"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-xs font-bold min-w-[20px] text-center text-slate-700">{item.quantity}</span>
                      <button
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        className="p-1 hover:bg-white hover:shadow-sm rounded-system-card text-slate-400 hover:text-slate-600 transition-all"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Total Section (Softened) */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Cliente"
                  name="client"
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  options={clients.map(c => ({ label: c.nombre, value: c.id }))}
                  icon={User}
                />
                <Select
                  label="Método"
                  name="metodoPago"
                  value={metodoPago}
                  onChange={(e) => setMetodoPago(e.target.value)}
                  options={[
                    { label: 'Efectivo', value: 'EFECTIVO' },
                    { label: 'Transferencia', value: 'TRANSFERENCIA' },
                    { label: 'Crédito', value: 'CRÉDITO' }
                  ]}
                  icon={CreditCard}
                />
              </div>

              <div className="bg-white rounded-system-card p-4 border border-slate-200 shadow-sm space-y-3">
                <div className="flex justify-between items-center text-slate-500">
                  <span className="matte-label">Subtotal</span>
                  <span className="text-sm font-semibold">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span className="matte-label">IVA (16%)</span>
                  <span className="text-sm font-semibold">${tax?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                  <span className="matte-label text-slate-800">Total final</span>
                  <span className="text-2xl font-bold text-brand">${total.toFixed(2)}</span>
                </div>
              </div>

              <Button
                onClick={() => {
                  if (!selectedClientId) {
                    alert('Por favor seleccione un cliente');
                    return;
                  }
                  if (cart.length === 0) {
                    alert('El carrito está vacío');
                    return;
                  }
                  handleConfirmSale();
                }}
                className="w-full py-5 bg-brand hover:bg-brand-dark text-white rounded-system-card shadow-lg shadow-brand/10 transition-all hover:-translate-y-0.5"
                icon={CheckCircle2}
                disabled={cart.length === 0 || !selectedClientId}
              >
                Finalizar venta
              </Button>
            </div>
          </div>

          {/* Facturación Hoy (Minimalist Emerald) */}
          <div className="bg-emerald-50 rounded-system-card p-6 border border-emerald-100 flex items-center gap-4 transition-all hover:bg-emerald-100/50">
            <div className="bg-emerald-500 text-white p-2.5 rounded-system-card shadow-lg shadow-emerald-500/20">
              <DollarSign size={20} />
            </div>
            <div>
              <p className="matte-label text-emerald-600 block mb-1">Facturación hoy</p>
              <p className="text-lg font-bold text-slate-800">{formatPrice(dailySalesAmount)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
