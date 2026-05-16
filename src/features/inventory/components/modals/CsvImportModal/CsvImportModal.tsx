import React, { useCallback, useRef, useState } from 'react';
import { X, Upload, FileText, Download, AlertTriangle, CheckCircle2, ChevronRight, ChevronLeft, Loader2 } from 'lucide-react';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './CsvImportModal.module.css';


interface CsvRow {
  row: number;
  sku: string;
  nombre: string;
  precio: string;
  stock: string;
  stockMin: string;
  categoria: string;
  unidad: string;
  costo: string;
  proveedor: string;
  _errors: string[];
}

interface ImportResult {
  total: number;
  created: number;
  updated: number;
  errors: { row: number; sku: string; error: string }[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const REQUIRED_FIELDS = ['sku', 'nombre', 'precio'];
const TEMPLATE_HEADERS = ['sku', 'nombre', 'precio', 'stock', 'stockMin', 'categoria', 'unidad', 'costo', 'proveedor'];

function parseCsv(text: string): CsvRow[] {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  return lines.slice(1).map((line, i) => {
    const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const obj: any = { row: i + 2, _errors: [] };
    headers.forEach((h, idx) => { obj[h] = values[idx] || ''; });
    REQUIRED_FIELDS.forEach(f => {
      if (!obj[f]) obj._errors.push(`${f} requerido`);
    });
    if (obj.precio && isNaN(parseFloat(obj.precio))) obj._errors.push('precio inválido');
    if (obj.stock && isNaN(parseInt(obj.stock))) obj._errors.push('stock inválido');
    return obj as CsvRow;
  });
}

function downloadTemplate() {
  const csvContent = [TEMPLATE_HEADERS.join(','),
    'SKU001,Producto Ejemplo,25.00,100,5,General,UND,15.00,Mi Proveedor',
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'plantilla_productos.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export const CsvImportModal: React.FC<Props> = ({ isOpen, onClose, onSuccess }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv')) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = parseCsv(text);
      setRows(parsed);
      setStep(2);
    };
    reader.readAsText(file, 'utf-8');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const validRows = rows.filter(r => r._errors.length === 0);
      const res = await fetch('/api/products/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: validRows }),
      });
      const data = await res.json();
      setResult(data);
      setStep(3);
    } catch (err) {
      setResult({ total: 0, created: 0, updated: 0, errors: [{ row: 0, sku: '', error: 'Error de conexión' }] });
      setStep(3);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setRows([]);
    setFileName('');
    setResult(null);
    onClose();
    if (result && (result.created > 0 || result.updated > 0)) onSuccess();
  };

  if (!isOpen) return null;

  const validRows = rows.filter(r => r._errors.length === 0);
  const errorRows = rows.filter(r => r._errors.length > 0);

  return (
    <Portal>
      <div className={styles.overlay} onClick={e => e.target === e.currentTarget && handleClose()}>
        <div className={styles.modal}>
          {/* Header */}
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <FileText size={20} />
              <h2>Importar Productos CSV</h2>
            </div>
            <button className={styles.closeBtn} onClick={handleClose}><X size={18} /></button>
          </div>

          {/* Stepper */}
          <div className={styles.stepper}>
            {['Subir Archivo', 'Verificar Datos', 'Resultado'].map((label, idx) => (
              <React.Fragment key={label}>
                <div className={`${styles.step} ${step > idx + 1 ? styles.done : ''} ${step === idx + 1 ? styles.active : ''}`}>
                  <div className={styles.stepNum}>{step > idx + 1 ? <CheckCircle2 size={14} /> : idx + 1}</div>
                  <span>{label}</span>
                </div>
                {idx < 2 && <div className={`${styles.stepLine} ${step > idx + 1 ? styles.done : ''}`} />}
              </React.Fragment>
            ))}
          </div>

          {/* Body */}
          <div className={styles.body}>
            {step === 1 && (
              <div className={styles.uploadStep}>
                <div
                  className={`${styles.dropzone} ${dragOver ? styles.dragOver : ''}`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={40} />
                  <p>Arrastra tu archivo CSV aquí</p>
                  <span>o haz clic para seleccionar</span>
                  <input ref={fileInputRef} type="file" accept=".csv" hidden onChange={e => e.target.files && processFile(e.target.files[0])} />
                </div>
                <button className={styles.templateBtn} onClick={downloadTemplate}>
                  <Download size={16} /> Descargar Plantilla CSV
                </button>
                <div className={styles.formatInfo}>
                  <strong>Columnas requeridas:</strong> <code>sku</code>, <code>nombre</code>, <code>precio</code><br/>
                  <strong>Opcionales:</strong> stock, stockMin, categoria, unidad, costo, proveedor
                </div>
              </div>
            )}

            {step === 2 && (
              <div className={styles.previewStep}>
                <div className={styles.previewStats}>
                  <div className={styles.statChip + ' ' + styles.total}>{rows.length} filas detectadas</div>
                  <div className={styles.statChip + ' ' + styles.valid}>✅ {validRows.length} válidas</div>
                  {errorRows.length > 0 && <div className={styles.statChip + ' ' + styles.error}>⚠️ {errorRows.length} con errores</div>}
                  <span className={styles.fileName}><FileText size={14} /> {fileName}</span>
                </div>
                <div className={styles.tableWrapper}>
                  <table className={styles.previewTable}>
                    <thead>
                      <tr>
                        <th>Fila</th><th>SKU</th><th>Nombre</th><th>Precio</th><th>Stock</th><th>Categoría</th><th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, 100).map(row => (
                        <tr key={row.row} className={row._errors.length > 0 ? styles.errorRow : styles.validRow}>
                          <td>{row.row}</td>
                          <td><code>{row.sku}</code></td>
                          <td>{row.nombre}</td>
                          <td>${row.precio}</td>
                          <td>{row.stock || '0'}</td>
                          <td>{row.categoria || 'General'}</td>
                          <td>
                            {row._errors.length === 0
                              ? <span className={styles.badge + ' ' + styles.ok}>✓ OK</span>
                              : <span className={styles.badge + ' ' + styles.err} title={row._errors.join(', ')}>⚠ {row._errors[0]}</span>
                            }
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {rows.length > 100 && <p className={styles.truncNotice}>Mostrando primeras 100 de {rows.length} filas</p>}
              </div>
            )}

            {step === 3 && result && (
              <div className={styles.resultStep}>
                <div className={`${styles.resultIcon} ${result.created + result.updated > 0 ? styles.success : styles.fail}`}>
                  {result.created + result.updated > 0 ? <CheckCircle2 size={48} /> : <AlertTriangle size={48} />}
                </div>
                <h3>{result.created + result.updated > 0 ? '¡Importación Exitosa!' : 'Sin cambios'}</h3>
                <div className={styles.resultCards}>
                  <div className={styles.resultCard}><span>{result.created}</span><label>Creados</label></div>
                  <div className={styles.resultCard}><span>{result.updated}</span><label>Actualizados</label></div>
                  <div className={`${styles.resultCard} ${result.errors?.length > 0 ? styles.errorCard : ''}`}>
                    <span>{result.errors?.length || 0}</span><label>Errores</label>
                  </div>
                </div>
                {result.errors?.length > 0 && (
                  <div className={styles.errorList}>
                    <h4>Errores detallados:</h4>
                    {result.errors.map((e, i) => (
                      <div key={i} className={styles.errorItem}>
                        <span>Fila {e.row} | SKU: {e.sku || '—'}</span>
                        <span className={styles.errorMsg}>{e.error}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className={styles.footer}>
            {step === 1 && (
              <button className={styles.btnSecondary} onClick={handleClose}>Cancelar</button>
            )}
            {step === 2 && (
              <>
                <button className={styles.btnSecondary} onClick={() => setStep(1)}>
                  <ChevronLeft size={16} /> Volver
                </button>
                <button className={styles.btnPrimary} onClick={handleConfirm} disabled={validRows.length === 0 || loading}>
                  {loading ? <Loader2 size={16} className={styles.spin} /> : <ChevronRight size={16} />}
                  {loading ? 'Importando...' : `Importar ${validRows.length} productos`}
                </button>
              </>
            )}
            {step === 3 && (
              <button className={styles.btnPrimary} onClick={handleClose}>Cerrar</button>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
