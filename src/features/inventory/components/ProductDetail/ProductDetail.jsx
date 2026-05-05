import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore.js';
import { formatPrice } from '@/utils/formatters.js';
import styles from './ProductDetail.module.css';

export const ProductDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { products, movements, openModal } = useStore();
    const [openAccordion, setOpenAccordion] = useState('edu');

    const prod = useMemo(() => (Array.isArray(products) ? products : []).find(p => String(p.id) === String(id)), [products, id]);
    
    const productMovements = useMemo(() => {
        return (movements || []).filter(m => String(m.product_id) === String(prod?.id))
            .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    }, [movements, prod?.id]);

    if (!prod) return <div className={styles.loading}>Loading Parity...</div>;

    const stockHealth = Math.min((prod.stock / (prod.stockMin || 10)) * 100, 100).toFixed(0);

    return (
        <div className={styles.shell}>
            
            {/* ================= CONTENEDOR PRINCIPAL (MAX 1200px) ================= */}
            <div className={styles.container}>
                
                {/* ================= Encabezado Superior ================= */}
                <header className={styles.headerLayout}>
                    <h1 className={styles.title}>Hiring</h1>
                    
                    <div className={styles.controls}>
                        {/* Barra de búsqueda */}
                        <div className={styles.searchWrapper}>
                            <svg className={styles.searchIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                            <input type="text" placeholder="Search" className={styles.searchInput}>
                            </input>
                        </div>
                        
                        {/* Botón Agregar (+) */}
                        <button onClick={() => openModal('etiqueta', prod)} className={styles.actionBtn}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                        </button>
                        
                        {/* Botón Filtro */}
                        <button onClick={() => navigate('/inventory')} className={`${styles.actionBtn} ${styles.rotate180}`}>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                        </button>
                        
                        {/* Botón Exportar */}
                        <button className={styles.exportBtn}>
                            <svg className={styles.exportIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                            Export
                        </button>
                    </div>
                </header>

                {/* ================= Área Principal (Cuerpo) ================= */}
                <div className={styles.bodyLayout}>
                    
                    {/* ================= Columna Izquierda (Lista de Candidatos) ================= */}
                    <aside className={styles.sidebarLayout}>
                        <div className={`${styles.movementList} ${styles.noScrollbar}`}>
                            
                            {/* Movement Cards (Using Latest 4 or Mock if empty) */}
                            {(productMovements.length > 0 ? productMovements.slice(0, 4) : [
                                { usuario: 'Amélie Laurent', tipo: 'ENTRADA', cantidad: 50 },
                                { usuario: 'Caitlyn King', tipo: 'VENTA', cantidad: 12 },
                                { usuario: 'Jerome Bell', tipo: 'AJUSTE', cantidad: 45 }
                            ]).map((mov, i) => {
                                const isPositive = ['ENTRADA', 'COMPRA', 'AJUSTE', 'CORRECCION_SUMA'].includes(mov.tipo);
                                const matchRate = Math.min((mov.cantidad / 50) * 100, 100).toFixed(0);
                                
                                return (
                                    <div key={i} className={styles.movementCard}>
                                        <div className={styles.movementHeader}>
                                            <div className={styles.userProfile}>
                                                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${mov.usuario || 'admin'}`} alt="User" className={styles.avatar}></img>
                                                <div>
                                                    <h3 className={styles.userName}>{mov.usuario || 'System Admin'}</h3>
                                                    <p className={styles.userRole}>{t(`common.transaction_types.${mov.tipo}`, { defaultValue: mov.tipo })}</p>
                                                </div>
                                            </div>
                                            <button className={styles.cardActionBtn}>
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 17L17 7M17 7H9M17 7V15"></path></svg>
                                            </button>
                                        </div>
                                        <div className={styles.movementFooter}>
                                            <div className={styles.matchRateWrap}>
                                                <p className={styles.matchRateLabel}>{matchRate}% Match Rate</p>
                                                <div className={styles.matchRateBar}>
                                                    <div className={styles.matchRateProgress} style={{ '--progress': `${matchRate}%`, '--bg-color': isPositive ? '#65A30D' : '#F97316' }}></div>
                                                    <div className={styles.matchRateDotted}></div>
                                                </div>
                                            </div>
                                            <div className={styles.cardActions}>
                                                <button className={styles.miniActionBtn}><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg></button>
                                                <button className={styles.miniActionBtn}><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg></button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Paginación */}
                        <div className={styles.sidebarFooter}>
                            <button className={styles.pageBtn}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>
                            <div className={styles.pagination}>
                                <button className={styles.pageNumber}>1</button>
                                <button className={styles.pageNumberActive}>2</button>
                                <button className={styles.pageNumber}>3</button>
                                <span className={styles.ellipsis}>...</span>
                                <button className={styles.pageNumber}>10</button>
                            </div>
                            <button className={`${styles.pageBtn} ${styles.pageBtnDark}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg></button>
                        </div>
                    </aside>

                    {/* ================= Panel Principal Derecho (Fondo Blanco) ================= */}
                    <main className={`${styles.mainContent} ${styles.noScrollbar}`}>
                        
                        {/* Subcolumna Izquierda del Panel Principal */}
                        <div className={styles.mainSubColLeft}>
                            {/* Imagen de Perfil */}
                            <img src={prod.img} alt={prod.nombre} className={styles.productImg}></img>
                            
                            {/* Acordeones (Líneas punteadas exactas) */}
                            <div className={styles.accordionGroup}>
                                <div onClick={() => setOpenAccordion('basic')} className={styles.accordionItem}>
                                    <div className={`${styles.accordionHeader} ${openAccordion === 'basic' ? styles.accordionHeaderActive : ''}`}>
                                        <span>Basic Information</span>
                                        <svg className={`${styles.accordionIcon} ${openAccordion === 'basic' ? styles.accordionIconActive : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                    </div>
                                </div>
                                {openAccordion === 'basic' && (
                                    <div className={styles.accordionContent}>
                                        Category: <b>{prod.categoria}</b><br />
                                        Brand: <b>{prod.marca || 'N/A'}</b>
                                    </div>
                                )}
                                
                                <div onClick={() => setOpenAccordion('edu')} className={styles.accordionItem}>
                                    <div className={`${styles.accordionHeader} ${openAccordion === 'edu' ? styles.accordionHeaderActive : ''}`}>
                                        <span>Education</span>
                                        <svg className={`${styles.accordionIcon} ${openAccordion === 'edu' ? styles.accordionIconActive : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                    </div>
                                    {openAccordion === 'edu' && (
                                        <div className={styles.eduItem}>
                                            <div className={styles.eduIcon}>S</div>
                                            <div>
                                                <h4 className={styles.eduTitle}>Sorbonne University, France</h4>
                                                <p className={styles.eduDegree}>Bachelor's Degree</p>
                                                <p className={styles.eduDate}>2011 - 2015</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                
                                <div onClick={() => setOpenAccordion('exp')} className={styles.accordionItem}>
                                    <div className={`${styles.accordionHeader} ${openAccordion === 'exp' ? styles.accordionHeaderActive : ''}`}>
                                        <span>Experience</span>
                                        <svg className={`${styles.accordionIcon} ${openAccordion === 'exp' ? styles.accordionIconActive : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                    </div>
                                </div>
                                
                                <div onClick={() => setOpenAccordion('social')} className={styles.accordionItem}>
                                    <div className={`${styles.accordionHeader} ${openAccordion === 'social' ? styles.accordionHeaderActive : ''}`}>
                                        <span>Social media</span>
                                        <svg className={`${styles.accordionIcon} ${openAccordion === 'social' ? styles.accordionIconActive : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                    </div>
                                </div>
                            </div>

                            {/* Tarjeta Job Match (Alineada abajo) */}
                            <div className={styles.matchCard}>
                                <h3 className={styles.matchTitle}>Job Match</h3>
                                <div className={styles.matchChart}>
                                    <svg className={styles.matchChartSvg} viewBox="0 0 100 40" preserveAspectRatio="none">
                                        <path d="M-5 25 Q 10 35, 15 25 T 30 20 T 40 30 T 50 25 T 60 15 T 70 35 T 85 25 T 105 15" fill="none" stroke="#2D2D2D" strokeWidth="2" strokeLinecap="round"></path>
                                    </svg>
                                </div>
                                <div className={styles.matchValueWrap}>
                                    <span className={styles.matchValue}>95%</span>
                                    <span className={styles.matchLabel}>Match Rate</span>
                                </div>
                            </div>
                                                {/* Subcolumna Derecha del Panel Principal */}
                        <div className={styles.mainSubColRight}>
                            
                            {/* Top: Info + Círculo de Progreso */}
                            <div className={styles.infoSection}>
                                <div className={styles.infoContent}>
                                    <h2 className={styles.productName}>{prod.nombre}</h2>
                                    <p className={styles.productSku}>Inventory Specialist / SKU: {prod.sku}</p>
                                    
                                    <div className={styles.tagGroup}>
                                        <span className={`${styles.tag} ${styles.tagPurple}`}>
                                            <span className={styles.tagIconC}>C</span> Category
                                        </span>
                                        <span className={`${styles.tag} ${styles.tagAmber}`}>
                                            <span className={styles.tagIconDiamond}></span> {prod.marca || 'Brand'}
                                        </span>
                                        <span className={`${styles.tag} ${styles.tagBlue}`}>
                                            <span className={styles.tagIconSt}>St</span> {prod.estado}
                                        </span>
                                    </div>
                                    
                                    <p className={styles.productDesc}>
                                        Highly optimized stock management protocols, synchronized with real-time API distribution and cloud-based warehouse logic.
                                    </p>
                                    
                                    <ul className={styles.priceList}>
                                        <li className={styles.priceItem}><strong>Buying Point:</strong> {formatPrice(prod.costo)}</li>
                                        <li className={styles.priceItem}><strong>Selling MSRP:</strong> {formatPrice(prod.precio)}</li>
                                    </ul>
                                </div>
                                
                                {/* Gráfico Circular Exacto (con fondo gris claro) */}
                                <div className={styles.scoreSection}>
                                    <div className={styles.scoreActions}>
                                        <button onClick={() => openModal('kardex', prod)} className={styles.scoreActionBtn}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 00-2 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg></button>
                                        <button onClick={() => openModal('ajuste', prod)} className={styles.scoreActionBtn}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg></button>
                                    </div>
                                    
                                    {/* Gráfico Circular Estilo Hiring (Segmentado con extremos redondeados) */}
                                    <div className={styles.scoreChartContainer}>
                                        <svg viewBox="0 0 36 36" className={styles.scoreChartSvg}>
                                            {/* Fondo / Segmento Gris (Progreso pendiente) */}
                                            <path 
                                                className={`${styles.chartSegment} ${styles.chartSegmentGrey}`} 
                                                strokeDasharray="15, 100"
                                                strokeDashoffset="-82"
                                                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                            />
                                            {/* Segmento Amarillo (Progreso actual) */}
                                            <path 
                                                className={`${styles.chartSegment} ${styles.chartSegmentYellow}`}
                                                strokeDasharray="75, 100"
                                                strokeDashoffset="0"
                                                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                            />
                                        </svg>
                                        <div className={styles.scoreContent}>
                                            <span className={styles.scoreValue}>{(stockHealth/10).toFixed(1).replace('.', ',')}</span>
                                            <span className={styles.scoreLabel}>Total score</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Middle: Barra Segmentada */}
                            <div className={styles.segmentedBarContainer}>
                                <div className={styles.segmentedBarWrapper}>
                                    <div className={styles.barLabels}>
                                        <div className={styles.barLabel} style={{ '--width': '30%' }}>Experience</div>
                                        <div className={styles.barLabel} style={{ '--width': '20%' }}>Skills</div>
                                        <div className={styles.barLabel} style={{ '--width': '26%' }}>Interview</div>
                                        <div className={styles.barLabel} style={{ '--width': '24%' }}>Testing</div>
                                    </div>
                                    <div className={styles.barMain}>
                                        <div className={`${styles.barSegment} ${styles.barSegmentYellow}`} style={{ '--width': '30%' }}>
                                            <span>{prod.stock}</span>
                                        </div>
                                        <div className={`${styles.barSegment} ${styles.barSegmentBlack}`} style={{ '--width': '20%' }}>
                                            <span>1.855</span>
                                        </div>
                                        <div className={`${styles.barSegment} ${styles.barSegmentStriped}`} style={{ '--width': '26%' }}>
                                            <div className={styles.stripeOverlay}></div>
                                            <span>3.072</span>
                                        </div>
                                        <div className={`${styles.barSegment} ${styles.barSegmentGrey}`} style={{ '--width': '24%' }}>
                                            <span>2.651</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Bottom: Gráfico de Estadísticas */}
                            <div className={styles.statsCard}>
                                <div className={styles.statsHeader}>
                                    <h3 className={styles.statsTitle}>Test Statistics</h3>
                                    <div className={styles.statsLegend}>
                                        <div className={styles.legendItem}><div className={`${styles.legendDot} ${styles.dotYellow}`}></div> Candidate</div>
                                        <div className={styles.legendItem}><div className={`${styles.legendDot} ${styles.dotGrey}`}></div> Other</div>
                                    </div>
                                </div>
                                <div className={styles.statsContent}>
                                    <div className={styles.statsYAxis}>
                                        <span>400</span><span>300</span><span>200</span><span>100</span>
                                    </div>
                                    <div className={styles.statsChartArea}>
                                        <svg className={styles.statsSvg} viewBox="0 0 400 120" preserveAspectRatio="none">
                                            <path d="M 0 60 Q 25 50, 50 70 T 100 80 T 150 50 T 200 80 T 250 70 T 300 90 T 350 70 T 400 60" fill="none" stroke="#D1D5DB" strokeWidth="1.5" strokeDasharray="5,5" strokeLinecap="round"></path>
                                            <path d="M 0 90 Q 25 110, 50 80 T 100 60 T 150 75 T 200 40 T 250 80 T 300 65 T 350 90 T 400 30" fill="none" stroke="#FCE260" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path>
                                            <line x1="200" y1="40" x2="200" y2="120" stroke="#9CA3AF" strokeWidth="1"></line>
                                            <circle cx="200" cy="40" r="3.5" fill="#FCE260" stroke="#fff" strokeWidth="1.5"></circle>
                                        </svg>
                                        <div className={styles.tooltip} style={{ '--left': '50%', '--top': '-2px' }}>
                                            294 points
                                            <div className={styles.tooltipArrow}></div>
                                        </div>
                                        <div className={styles.statsXAxis}>
                                            <span>Q1</span><span>Q2</span><span>Q3</span><span>Q4</span>
                                            <span className={styles.xAxisLabelActive}>Q5</span>
                                            <span>Q6</span><span>Q7</span><span>Q8</span><span>Q9</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
      </div>
                    </main>

                </div>
            </div>
        </div>
    );
};
