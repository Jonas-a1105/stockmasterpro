import React, { useState, useRef } from 'react';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight,
  Download
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './BulkImportModal.module.css';


const BulkImportModal: React.FC = () => {
  const { modals, closeModal, addNotification } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!modals.importProducts.isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type !== 'application/json') {
        addNotification('Error', 'Solo se admiten archivos JSON por ahora', 'error');
        return;
      }
      setFile(selectedFile);
      setImportResults(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      const response = await fetch('/api/products/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      setImportResults(result);
      
      if (result.success > 0) {
        addNotification(
          'Importación Exitosa', 
          `Se importaron ${result.success} productos correctamente`, 
          'success'
        );
      }
    } catch (err) {
      addNotification('Error', 'Error al procesar el archivo: ' + err.message, 'error');
    } finally {
      setIsImporting(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      {
        nombre: "Producto Ejemplo",
        sku: "SKU-001",
        categoria: "Electrónica",
        precio: 10.5,
        stock: 100,
        stockMin: 10,
        unidad: "UND"
      }
    ];
    const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_productos.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Portal>
      <div className={styles.overlay} onClick={() => closeModal('importProducts')}>
        <div className={styles.modal} onClick={e => e.stopPropagation()}>
          <div className={styles.header}>
            <div className={styles.headerTitle}>
              <h2>Carga Masiva</h2>
              <p>Importa tu inventario desde archivos JSON</p>
            </div>
            <button className={styles.closeButton} onClick={() => closeModal('importProducts')}>
              <X size={20} />
            </button>
          </div>

          <div className={styles.content}>
            {!importResults ? (
              <div 
                className={`${styles.dropZone} ${file ? styles.active : ''}`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept=".json"
                  onChange={handleFileChange}
                />
                <div className={styles.iconWrapper}>
                  <Upload size={32} />
                </div>
                <h3>{file ? file.name : 'Selecciona o arrastra tu archivo'}</h3>
                <p>Formato admitido: JSON</p>
                <button 
                  className={styles.templateLink} 
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadTemplate();
                  }}
                >
                  <Download size={16} /> Descargar plantilla ejemplo
                </button>
              </div>
            ) : (
              <div className={styles.results}>
                <div className={styles.resultHeader}>
                  <div className={styles.stats}>
                    <div className={styles.statItem}>
                      <span className={styles.statValue}>{importResults.total}</span>
                      <span className={styles.statLabel}>Total</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={`${styles.statValue} text-green-500`}>
                        {importResults.success}
                      </span>
                      <span className={styles.statLabel}>Éxito</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={`${styles.statValue} text-red-500`}>
                        {importResults.errors.length}
                      </span>
                      <span className={styles.statLabel}>Errores</span>
                    </div>
                  </div>
                  {importResults.errors.length === 0 && (
                    <CheckCircle2 className="text-green-500" size={32} />
                  )}
                </div>

                {importResults.errors.length > 0 && (
                  <div className={styles.errorList}>
                    {importResults.errors.map((err: any, i: number) => (
                      <div key={i} className={styles.errorItem}>
                        <span>{err.item}</span>
                        <span>{err.error}</span>
                      </div>
                    ))}
                  </div>
                )}
                
                <button 
                  className="mt-4 text-blue-500 font-medium flex items-center gap-2"
                  onClick={() => {
                    setFile(null);
                    setImportResults(null);
                  }}
                >
                  Cargar otro archivo <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>

          <div className={styles.footer}>
            {!importResults && (
              <>
                <button 
                  className="px-6 py-3 rounded-xl font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  onClick={() => closeModal('importProducts')}
                >
                  Cancelar
                </button>
                <button 
                  className={styles.importButton}
                  disabled={!file || isImporting}
                  onClick={handleImport}
                >
                  {isImporting ? 'Importando...' : 'Iniciar Importación'}
                </button>
              </>
            )}
            {importResults && (
              <button 
                className={styles.importButton}
                onClick={() => closeModal('importProducts')}
              >
                Cerrar
              </button>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};

export default BulkImportModal;
