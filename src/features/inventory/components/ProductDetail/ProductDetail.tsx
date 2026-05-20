import React, { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  ArrowLeft, Edit3, History, Package, AlertTriangle, 
  TrendingUp, DollarSign, BarChart3, Tag, Printer, Clock,
  Layers, Box as BoxIcon, Info, MapPin, Building2,
  Calendar, User as UserIcon, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useProductDetailQuery, useKardexQuery } from '@/features/inventory/services/useProducts';
import { formatPrice } from '@/utils/formatters';
import { LoadingOverlay } from '@/components/shared';
import { ProductImage } from '../ProductImage/ProductImage';
import styles from './ProductDetail.module.css';

export const ProductDetail = () => {
    const { id } = useParams();
    const productId = id ? Number(id) : null;
    const navigate = useNavigate();
    const { t } = useTranslation();
    
    // UI Store for modals
    const openModal = useStore(state => state.openModal);
    
    // Data Queries
    const { data: prodResponse, isLoading, isError } = useProductDetailQuery(productId);
    const { data: movementsData } = useKardexQuery(productId);
    
    const prod = prodResponse?.data || prodResponse;

    const productMovements = useMemo(() => {
        if (!movementsData) return [];
        const items = Array.isArray(movementsData) ? movementsData : (movementsData.data || []);
        return [...items].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    }, [movementsData]);

    if (isLoading) return <LoadingOverlay isLoading={true} />;
    
    if (isError || !prod) return (
        <div className={styles.errorContainer}>
            <AlertTriangle className={styles.errorIcon} />
            <h2>{t('common.errors.not_found')}</h2>
            <button onClick={() => navigate('/inventory')} className={styles.backBtn}>
                <ArrowLeft size={16} /> {t('common.actions.back')}
            </button>
        </div>
    );

    // Stock Health Calculation
    const stockMin = prod.stockMin || 10;
    const stockMax = prod.stockMax || (stockMin * 5);
    const healthPercent = Math.min((prod.stock / stockMax) * 100, 100);
    const isCritical = prod.stock <= stockMin;
    const isOverstocked = prod.stock >= stockMax;

    // Financial calculations
    const cost = prod.costo || 0;
    const price = prod.precio || 0;
    const margin = price > 0 ? ((price - cost) / price) * 100 : 0;
    const totalValue = prod.stock * price;

    return (
        <div className={styles.shell}>
            <div className={styles.container}>
                {/* --- Hero Header --- */}
                <header className={styles.heroHeader}>
                    <div className={styles.heroMain}>
                        <button onClick={() => navigate(-1)} className={styles.backBtn}>
                            <ArrowLeft size={20} />
                        </button>
                        <div className={styles.heroImageWrapper}>
                            <ProductImage 
                                src={prod.img} 
                                category={prod.categoria} 
                                alt={prod.nombre}
                                className={styles.heroImage}
                            />
                        </div>
                        <div className={styles.heroInfo}>
                            <div className={styles.heroBadges}>
                                <span className={styles.categoryBadge}>{prod.categoria || 'General'}</span>
                                <span className={styles.skuBadge}>{prod.sku}</span>
                            </div>
                            <h1 className={styles.heroTitle}>{prod.nombre}</h1>
                            <div className={styles.heroMeta}>
                                <div className={styles.metaItem}>
                                    <MapPin size={14} />
                                    <span>{prod.ubicacion || 'Almacén Central'}</span>
                                </div>
                                <div className={styles.metaItem}>
                                    <Building2 size={14} />
                                    <span>{prod.marca || 'Marca Genérica'}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={styles.heroActions}>
                        <button 
                            onClick={() => openModal('etiqueta', prod)} 
                            className={styles.iconBtn}
                            title="Imprimir Etiqueta"
                        >
                            <Printer size={18} />
                        </button>
                        <button 
                            onClick={() => openModal('timeMachine', prod)} 
                            className={`${styles.iconBtn} ${styles.timeMachineBtn}`}
                            title="Time Machine (Auditoría Forense)"
                        >
                            <Clock size={18} />
                        </button>
                        <button 
                            onClick={() => openModal('ajuste', prod)} 
                            className={styles.iconBtn}
                            title="Ajuste de Stock"
                        >
                            <BarChart3 size={18} />
                        </button>
                        <button 
                            onClick={() => openModal('producto', prod)} 
                            className={styles.primaryBtn}
                        >
                            <Edit3 size={18} />
                            <span>{t('common.actions.edit')}</span>
                        </button>
                    </div>
                </header>

                <div className={styles.contentGrid}>
                    {/* --- Sidebar: Movements & Health --- */}
                    <aside className={styles.sidebar}>
                        {/* Health Card */}
                        <div className={styles.islandCard}>
                            <div className={styles.cardHeader}>
                                <h3 className={styles.cardTitle}>Salud de Inventario</h3>
                                {isCritical && <span className={styles.pulseBadge}>Bajo Stock</span>}
                            </div>
                            <div className={styles.healthContent}>
                                <div className={styles.progressCircleWrapper}>
                                    <svg viewBox="0 0 36 36" className={styles.progressCircle}>
                                        <path 
                                            className={styles.circleBg}
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                        <path 
                                            className={`${styles.circleFill} ${isCritical ? styles.fillRed : isOverstocked ? styles.fillAmber : styles.fillGreen}`}
                                            strokeDasharray={`${healthPercent}, 100`}
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                    </svg>
                                    <div className={styles.progressValue}>
                                        <span className={styles.percentText}>{Math.round(healthPercent)}%</span>
                                        <span className={styles.statusLabel}>{isCritical ? 'CRÍTICO' : 'ÓPTIMO'}</span>
                                    </div>
                                </div>
                                <div className={styles.stockMiniStats}>
                                    <div className={styles.miniStat}>
                                        <span>Stock Actual</span>
                                        <strong>{prod.stock}</strong>
                                    </div>
                                    <div className={styles.miniStat}>
                                        <span>Punto Reorden</span>
                                        <strong>{stockMin}</strong>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Recent History Sidebar */}
                        <div className={styles.historyIsland}>
                            <div className={styles.cardHeader}>
                                <h3 className={styles.cardTitle}>Historial Reciente</h3>
                                <History size={16} className={styles.historyIcon} />
                            </div>
                            <div className={styles.movementCardsList}>
                                {productMovements.length > 0 ? (
                                    productMovements.slice(0, 4).map((mov, i) => {
                                        const isEntry = ['ENTRADA', 'COMPRA', 'AJUSTE_SUMA'].includes(mov.tipo);
                                        return (
                                            <div key={i} className={styles.historyCard}>
                                                <div className={styles.historyHeader}>
                                                    <div className={styles.userThumb}>
                                                        <UserIcon size={14} />
                                                    </div>
                                                    <div className={styles.historyMeta}>
                                                        <span className={styles.historyUser}>{mov.usuario || 'Sistema'}</span>
                                                        <span className={styles.historyDate}>{new Date(mov.fecha).toLocaleDateString()}</span>
                                                    </div>
                                                    <div className={`${styles.historyIndicator} ${isEntry ? styles.bgGreen : styles.bgRed}`}>
                                                        {isEntry ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                                                    </div>
                                                </div>
                                                <div className={styles.historyBody}>
                                                    <span className={styles.historyType}>{mov.tipo}</span>
                                                    <span className={`${styles.historyAmount} ${isEntry ? styles.textGreen : styles.textRed}`}>
                                                        {isEntry ? '+' : ''}{mov.cantidad}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className={styles.emptyHistory}>No hay movimientos registrados</div>
                                )}
                            </div>
                            <button onClick={() => openModal('kardex', prod)} className={styles.fullHistoryBtn}>
                                Ver historial completo
                            </button>
                        </div>
                    </aside>

                    {/* --- Main Content: Bento Grid --- */}
                    <main className={styles.main}>
                        <div className={styles.bentoGrid}>
                            <div className={`${styles.bentoCard} ${styles.financeCard}`}>
                                <div className={styles.cardHeader}>
                                    <DollarSign size={18} />
                                    <span>Venta al Público</span>
                                </div>
                                <div className={styles.cardValue}>{formatPrice(price)}</div>
                                <div className={styles.cardSubText}>Utilidad estimada por unidad</div>
                            </div>

                            <div className={`${styles.bentoCard} ${styles.financeCard}`}>
                                <div className={styles.cardHeader}>
                                    <Layers size={18} />
                                    <span>Costo Adquisición</span>
                                </div>
                                <div className={styles.cardValue}>{formatPrice(cost)}</div>
                                <div className={styles.cardSubText}>Último precio de compra</div>
                            </div>

                            <div className={`${styles.bentoCard} ${styles.financeCard}`}>
                                <div className={styles.cardHeader}>
                                    <TrendingUp size={18} />
                                    <span>Margen Neto</span>
                                </div>
                                <div className={styles.cardValue}>{margin.toFixed(1)}%</div>
                                <div className={styles.cardSubText}>Basado en costo vs precio</div>
                            </div>

                            <div className={`${styles.bentoCard} ${styles.financeCard}`}>
                                <div className={styles.cardHeader}>
                                    <BoxIcon size={18} />
                                    <span>Valor del Stock</span>
                                </div>
                                <div className={styles.cardValue}>{formatPrice(totalValue)}</div>
                                <div className={styles.cardSubText}>Capital invertido actual</div>
                            </div>

                            <div className={`${styles.bentoCard} ${styles.detailsCard}`}>
                                <div className={styles.cardHeader}>
                                    <Info size={18} />
                                    <span>Ficha Técnica</span>
                                </div>
                                <div className={styles.specsList}>
                                    <div className={styles.specItem}>
                                        <span className={styles.specLabel}>Categoría</span>
                                        <span className={styles.specValue}>{prod.categoria || 'N/A'}</span>
                                    </div>
                                    <div className={styles.specItem}>
                                        <span className={styles.specLabel}>Marca</span>
                                        <span className={styles.specValue}>{prod.marca || 'Genérica'}</span>
                                    </div>
                                    <div className={styles.specItem}>
                                        <span className={styles.specLabel}>Ubicación</span>
                                        <span className={styles.specValue}>{prod.ubicacion || 'Central'}</span>
                                    </div>
                                    <div className={styles.specItem}>
                                        <span className={styles.specLabel}>Proveedor</span>
                                        <span className={styles.specValue}>{prod.proveedor || 'N/A'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className={`${styles.bentoCard} ${styles.descriptionCard}`}>
                                <div className={styles.cardHeader}>
                                    <Tag size={18} />
                                    <span>Descripción</span>
                                </div>
                                <p className={styles.descriptionText}>
                                    {prod.descripcion || 'Sin descripción disponible para este producto. Agregue una descripción para facilitar el manejo del inventario.'}
                                </p>
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
};

export default ProductDetail;