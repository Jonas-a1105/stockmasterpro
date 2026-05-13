import React, { useState, useMemo } from 'react';
import { 
  History, 
  Calendar, 
  Search, 
  Package, 
  DollarSign, 
  TrendingUp, 
  FileDown,
  Clock,
  ArrowRight
} from 'lucide-react';
import { useInventorySnapshot } from '@/features/reports/services/useAudit';
import { formatPrice } from '@/utils/formatters';
import styles from './InventorySnapshotView.module.css';

interface ProductSnapshot {
  id: number;
  nombre: string;
  sku: string;
  stock: number;
  historicalStock: number;
  categoria: string;
  precioVenta: number;
}

export const InventorySnapshotView: React.FC = () => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const { data: snapshot, isLoading } = useInventorySnapshot(date);
  const products = (snapshot as ProductSnapshot[]) || [];

  const filteredProducts = useMemo(() => {
    return products.filter(p => 
      p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.categoria.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [products, searchTerm]);

  const stats = useMemo(() => {
    const totalItems = products.reduce((acc, p) => acc + p.historicalStock, 0);
    const totalValue = products.reduce((acc, p) => acc + (p.historicalStock * p.precioVenta), 0);
    const lowStockCount = products.filter(p => p.historicalStock <= 5).length;

    return { totalItems, totalValue, lowStockCount };
  }, [products]);

  return (
    <div className={styles.snapshotContainer}>
      {/* Time Controls */}
      <div className={styles.controlsCard}>
        <div className={styles.datePickerWrapper}>
          <span className={styles.dateLabel}>Punto de Restauración Temporal</span>
          <div className={styles.dateInputGroup}>
            <Calendar size={20} className="text-primary" />
            <input 
              type="date" 
              className={styles.dateInput}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-primary font-bold">
            <Clock size={16} />
            <span>Modo Reconstrucción Histórica</span>
          </div>
          <p className="text-xs text-slate-400">
            Visualizando el estado exacto del inventario el día {new Date(date).toLocaleDateString()}.
            Todos los valores se calculan mediante ingeniería inversa de movimientos.
          </p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={`${styles.statIcon} bg-blue-500/10 text-blue-500`}>
            <Package size={24} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Unidades Totales</span>
            <span className={styles.statValue}>{stats.totalItems}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={`${styles.statIcon} bg-emerald-500/10 text-emerald-500`}>
            <TrendingUp size={24} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Valor del Inventario</span>
            <span className={styles.statValue}>{formatPrice(stats.totalValue)}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={`${styles.statIcon} bg-amber-500/10 text-amber-500`}>
            <DollarSign size={24} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Items con Bajo Stock</span>
            <span className={styles.statValue}>{stats.lowStockCount}</span>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <h2 className={styles.tableTitle}>
            <History size={20} className="text-primary" />
            Inventario a la Fecha
          </h2>
          <div className="flex gap-3">
            <div className={styles.searchWrapper}>
              <Search className={styles.searchIcon} size={18} />
              <input 
                type="text" 
                placeholder="Buscar producto..."
                className={styles.searchInput}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="matte-button-secondary">
              <FileDown size={18} />
              Exportar
            </button>
          </div>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Stock Reconstruido</th>
                <th>Precio Unit.</th>
                <th>Valorización</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className={styles.productCell}>
                      <span className={styles.productName}>{p.nombre}</span>
                      <span className={styles.productSku}>{p.sku}</span>
                    </div>
                  </td>
                  <td>
                    <span className="text-xs font-bold px-2 py-1 bg-slate-800 rounded-lg">
                      {p.categoria}
                    </span>
                  </td>
                  <td className="font-mono font-bold text-lg">
                    {p.historicalStock}
                  </td>
                  <td>{formatPrice(p.precioVenta)}</td>
                  <td className="font-bold text-primary">
                    {formatPrice(p.historicalStock * p.precioVenta)}
                  </td>
                  <td>
                    {p.historicalStock <= 0 ? (
                      <span className={`${styles.stockBadge} ${styles.stockOut}`}>Agotado</span>
                    ) : p.historicalStock <= 5 ? (
                      <span className={`${styles.stockBadge} ${styles.stockWarning}`}>Bajo</span>
                    ) : (
                      <span className={`${styles.stockBadge} ${styles.stockIn}`}>Saludable</span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={6}>
                    <div className={styles.emptyState}>
                      <Package size={48} className="opacity-10" />
                      <p>No se encontraron productos para los criterios seleccionados</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
