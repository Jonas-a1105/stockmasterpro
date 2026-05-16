import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Check, FileText, Loader, AlertCircle } from 'lucide-react';
import { useNotify } from '@/hooks/useNotify';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './OCRInvoiceModal.module.css';


interface OCRInvoiceModalProps {
  onClose: () => void;
  onConfirm: (data: any) => void;
}

export const OCRInvoiceModal: React.FC<OCRInvoiceModalProps> = ({ onClose, onConfirm }) => {
  const notify = useNotify();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [step, setStep] = useState<'UPLOAD' | 'PROCESSING' | 'REVIEW'>('UPLOAD');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<any>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      simulateOCR(file);
    }
  };

  const simulateOCR = (file: File) => {
    setStep('PROCESSING');
    
    // Simulating API call to Google Vision or AWS Textract
    setTimeout(() => {
      setExtractedData({
        supplierName: 'Distribuidora Alimentos S.A.',
        reference: 'FACT-009982',
        date: new Date().toISOString().split('T')[0],
        items: [
          { nombre: 'Harina PAN 1kg', cantidad: 48, costo_unitario: 1.10, subtotal: 52.80 },
          { nombre: 'Arroz Mary 1kg', cantidad: 24, costo_unitario: 0.90, subtotal: 21.60 },
          { nombre: 'Aceite Mazeite 1L', cantidad: 12, costo_unitario: 2.50, subtotal: 30.00 },
        ],
        total: 104.40,
        confidence: 0.92
      });
      setStep('REVIEW');
      notify.success('Documento procesado exitosamente');
    }, 3500);
  };

  const handleConfirm = () => {
    onConfirm(extractedData);
    onClose();
  };

  return (
    <Portal>
      <div className={styles.overlay} onClick={onClose}>
        <div className={styles.modal} onClick={e => e.stopPropagation()}>
          <div className={styles.header}>
            <h2><Camera size={20} /> Escáner de Facturas Inteligente (IA)</h2>
            <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
          </div>

          <div className={styles.body}>
            {step === 'UPLOAD' && (
              <div className={styles.uploadArea} onClick={() => fileInputRef.current?.click()}>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileSelect} 
                  accept="image/*,application/pdf" 
                  hidden 
                />
                <div className={styles.uploadContent}>
                  <Upload size={48} className={styles.uploadIcon} />
                  <h3>Sube o toma una foto a la factura</h3>
                  <p>El sistema usará IA para leer los productos y precios automáticamente.</p>
                  <span className={styles.uploadButton}>Seleccionar Archivo</span>
                </div>
              </div>
            )}

            {step === 'PROCESSING' && (
              <div className={styles.processingArea}>
                <div className={styles.scannerWrapper}>
                  <img src={previewUrl!} alt="Preview" className={styles.previewImage} />
                  <div className={styles.scannerLine}></div>
                </div>
                <div className={styles.processingText}>
                  <Loader size={24} className={styles.spinner} />
                  <p>Analizando documento, extrayendo texto y cruzando con el inventario...</p>
                </div>
              </div>
            )}

            {step === 'REVIEW' && extractedData && (
              <div className={styles.reviewArea}>
                <div className={styles.alertSuccess}>
                  <Check size={18} />
                  <span>Extracción completada con {Math.round(extractedData.confidence * 100)}% de precisión.</span>
                </div>
                
                <div className={styles.dataGroup}>
                  <div className={styles.formRow}>
                    <div>
                      <label>Proveedor Detectado</label>
                      <input className={styles.input} value={extractedData.supplierName} readOnly />
                    </div>
                    <div>
                      <label>Ref. Factura</label>
                      <input className={styles.input} value={extractedData.reference} readOnly />
                    </div>
                  </div>
                  
                  <h4 className={styles.tableTitle}><FileText size={16} /> Productos Detectados</h4>
                  <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th>Cant</th>
                          <th>Costo Unit.</th>
                          <th>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {extractedData.items.map((item: any, idx: number) => (
                          <tr key={idx}>
                            <td className={styles.boldCell}>{item.nombre}</td>
                            <td>{item.cantidad}</td>
                            <td>${item.costo_unitario.toFixed(2)}</td>
                            <td>${item.subtotal.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={3} style={{textAlign: 'right', fontWeight: 'bold'}}>Total:</td>
                          <td style={{fontWeight: 'bold'}}>${extractedData.total.toFixed(2)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <p className={styles.helperText}>
                    <AlertCircle size={14} /> Verifica que los datos coincidan antes de registrar la compra.
                  </p>
                </div>

                <div className={styles.actions}>
                  <button className={styles.btnSecondary} onClick={() => setStep('UPLOAD')}>
                    Volver a Escanear
                  </button>
                  <button className={styles.btnPrimary} onClick={handleConfirm}>
                    Registrar Compra y Cargar Stock
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
