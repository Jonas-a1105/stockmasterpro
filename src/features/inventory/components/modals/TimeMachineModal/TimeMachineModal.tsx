import React, { useMemo, useState } from 'react';
import { Clock, Calendar, BarChart3, TrendingUp, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { Modal } from '@/components/shared';
import { formatPrice } from '@/utils/formatters';
import styles from './TimeMachineModal.module.css';
import { useKardexQuery } from '@/features/inventory/services/useProducts';

export const TimeMachineModal = () => {
    const modals = useStore(state => state.modals);
    const closeModal = useStore(state => state.closeModal);
    const { isOpen, product: prod } = modals?.timeMachine || {};
    const { t } = useTranslation('common');

    const { data: movementsData } = useKardexQuery(prod?.id);

    const [selectedPeriod, setSelectedPeriod] = useState<number>(0); // 0 = now, 1 = 1 day, 7 = 7 days, 30 = 30 days, 365 = 1 year

    const historicalData = useMemo(() => {
        if (!prod) return null;
        
        const currentStock = prod.stock || 0;
        const currentCost = prod.costo || 0;
        const currentPrice = prod.precio || 0;

        if (selectedPeriod === 0) {
            return {
                stock: currentStock,
                cost: currentCost,
                price: currentPrice,
                date: new Date()
            };
        }

        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() - selectedPeriod);

        // Safe movements array
        const items = Array.isArray(movementsData) ? movementsData : (movementsData?.data || []);
        
        // Sort by date descending (newest first)
        const sortedMovements = [...items].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());

        let calculatedStock = currentStock;

        // Iterate backwards through movements
        for (const mov of sortedMovements) {
            const movDate = new Date(mov.fecha);
            
            // If movement happened AFTER targetDate, we need to undo it
            if (movDate > targetDate) {
                const isEntry = ['ENTRADA', 'COMPRA', 'AJUSTE_SUMA', 'AJUSTE'].includes(mov.tipo); // Simplified check
                const isExit = ['SALIDA', 'VENTA', 'AJUSTE_RESTA'].includes(mov.tipo);
                
                if (isEntry) {
                    calculatedStock -= (mov.cantidad || 0);
                } else if (isExit) {
                    calculatedStock += (mov.cantidad || 0);
                }
            } else {
                break; // Stop going back once we pass the target date
            }
        }

        return {
            stock: Math.max(0, calculatedStock),
            cost: currentCost, // Assuming cost doesn't change wildly, or we'd need history table
            price: currentPrice,
            date: targetDate
        };
    }, [prod, movementsData, selectedPeriod]);

    if (!isOpen || !prod) return null;

    const periods = [
        { label: 'Hoy', value: 0 },
        { label: 'Ayer', value: 1 },
        { label: 'Hace 7 días', value: 7 },
        { label: 'Hace 30 días', value: 30 },
        { label: 'Hace 1 año', value: 365 }
    ];

    const currentTotalValue = (prod.stock || 0) * (prod.precio || 0);
    const historicalTotalValue = (historicalData?.stock || 0) * (historicalData?.price || 0);
    const stockDiff = (historicalData?.stock || 0) - (prod.stock || 0);
    const valueDiff = historicalTotalValue - currentTotalValue;

    return (
        <Modal
            isOpen={isOpen}
            onClose={() => closeModal('timeMachine')}
            maxWidth="max-w-4xl"
        >
            <Modal.Header
                icon={Clock}
                title="Time Machine (Auditoría Forense)"
                subtitle={`Análisis histórico de inventario para ${prod.nombre}`}
                onClose={() => closeModal('timeMachine')}
            />

            <div className={styles.container}>
                <div className={styles.timelineSidebar}>
                    <h3 className={styles.sidebarTitle}>Puntos de Control</h3>
                    <div className={styles.timeline}>
                        {periods.map((p, idx) => (
                            <button
                                key={p.value}
                                className={`${styles.timelinePoint} ${selectedPeriod === p.value ? styles.activePoint : ''}`}
                                onClick={() => setSelectedPeriod(p.value)}
                            >
                                <div className={styles.pointNode}></div>
                                <span>{p.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className={styles.mainContent}>
                    {historicalData && (
                        <>
                            <div className={styles.dateHeader}>
                                <Calendar size={20} className={styles.dateIcon} />
                                <h2>Estado del inventario al {historicalData.date.toLocaleDateString()}</h2>
                            </div>

                            <div className={styles.statsGrid}>
                                <div className={styles.statCard}>
                                    <div className={styles.statHeader}>
                                        <BarChart3 size={18} />
                                        <span>Stock Registrado</span>
                                    </div>
                                    <div className={styles.statValue}>{historicalData.stock}</div>
                                    {selectedPeriod !== 0 && (
                                        <div className={`${styles.statDiff} ${stockDiff > 0 ? styles.diffNegative : styles.diffPositive}`}>
                                            {stockDiff > 0 ? `-${Math.abs(stockDiff)} vs actual` : `+${Math.abs(stockDiff)} vs actual`}
                                        </div>
                                    )}
                                </div>

                                <div className={styles.statCard}>
                                    <div className={styles.statHeader}>
                                        <TrendingUp size={18} />
                                        <span>Valor Total</span>
                                    </div>
                                    <div className={styles.statValue}>{formatPrice(historicalTotalValue)}</div>
                                    {selectedPeriod !== 0 && (
                                        <div className={`${styles.statDiff} ${valueDiff > 0 ? styles.diffNegative : styles.diffPositive}`}>
                                            {valueDiff > 0 ? `-${formatPrice(Math.abs(valueDiff))} vs actual` : `+${formatPrice(Math.abs(valueDiff))} vs actual`}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {selectedPeriod !== 0 && stockDiff !== 0 && (
                                <div className={styles.insightBox}>
                                    <AlertTriangle size={24} className={styles.insightIcon} />
                                    <div className={styles.insightContent}>
                                        <h4>Análisis Forense</h4>
                                        <p>
                                            El sistema detecta una variación de <strong>{Math.abs(stockDiff)}</strong> unidades 
                                            entre la fecha seleccionada y hoy. Esto representa un cambio en la valoración de inventario de <strong>{formatPrice(Math.abs(valueDiff))}</strong>.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </Modal>
    );
};

