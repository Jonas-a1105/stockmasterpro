import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Loader2, CheckCircle2, AlertCircle, ScanLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Tesseract from 'tesseract.js';
import { Modal } from '@/components/shared/Modal/Modal';
import { Button } from '@/components/shared/Button/Button';
import { useProductsQuery } from '@/features/inventory/services/useProducts';
import { Product } from '@/store/types';
import styles from './InvoiceScannerModal.module.css';

interface ScannedItem extends Product {
  scannedQty: number;
}

interface InvoiceScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onItemsScanned: (items: ScannedItem[]) => void;
}

export const InvoiceScannerModal = ({ isOpen, onClose, onItemsScanned }: InvoiceScannerModalProps) => {
  const { t } = useTranslation('common');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [scannedItems, setScannedItems] = useState<ScannedItem[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch products to match against OCR text (limit 1000 for local matching)
  const { data: productsData } = useProductsQuery({ limit: 1000 });
  const products = productsData?.data || [];

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async () => {
    if (!imagePreview) return;
    
    setIsProcessing(true);
    setProgress(0);
    setScannedItems([]);

    try {
      const worker = await Tesseract.createWorker({
        logger: m => {
          if (m.status === 'recognizing text') {
            setProgress(Math.round(m.progress * 100));
          }
        }
      });
      
      await worker.loadLanguage('spa+eng');
      await worker.initialize('spa+eng');
      const { data: { text } } = await worker.recognize(imagePreview);
      await worker.terminate();

      matchProducts(text);
    } catch (error) {
      console.error('Error during OCR processing:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const matchProducts = (text: string) => {
    const lines = text.split('\n').map(l => l.trim().toLowerCase()).filter(l => l.length > 3);
    const matched: ScannedItem[] = [];
    const matchedIds = new Set<number>();

    for (const line of lines) {
      // Find the best matching product
      for (const product of products) {
        if (!matchedIds.has(product.id) && line.includes(product.nombre.toLowerCase())) {
          // Try to extract quantity from the line (basic heuristic: look for numbers)
          const numbers = line.match(/\d+/g);
          const qty = numbers && numbers.length > 0 ? parseInt(numbers[0], 10) : 1;
          
          matched.push({
            ...product,
            scannedQty: qty > 0 ? qty : 1
          });
          matchedIds.add(product.id);
          break; // Move to next line
        }
      }
    }

    setScannedItems(matched);
  };

  const updateQty = (id: number, qty: number) => {
    setScannedItems(items => 
      items.map(item => item.id === id ? { ...item, scannedQty: qty } : item)
    );
  };

  const handleConfirm = () => {
    onItemsScanned(scannedItems);
    reset();
    onClose();
  };

  const reset = () => {
    setImagePreview(null);
    setScannedItems([]);
    setIsProcessing(false);
    setProgress(0);
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-2xl">
      <Modal.Header
        title="Escáner de Facturas (AI)"
        icon={ScanLine}
        onClose={onClose}
      />
      
      <Modal.Body>
        <div className={styles.container}>
          {isProcessing ? (
            <div className={styles.processingContainer}>
              <Loader2 size={48} className={styles.spin} />
              <h3 className="text-lg font-medium text-slate-800">Analizando Factura con IA...</h3>
              <p className="text-slate-500">Extrayendo productos y cantidades ({progress}%)</p>
              <div className="w-full max-w-xs bg-slate-200 rounded-full h-2.5 mt-4">
                <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
              </div>
            </div>
          ) : !imagePreview ? (
            <div 
              className={`${styles.uploadArea} ${isDragActive ? styles.uploadAreaActive : ''}`}
              onDragEnter={handleDragEnter}
              onDragOver={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={48} className={styles.uploadIcon} />
              <div>
                <p className={styles.uploadText}>Haz clic o arrastra una imagen de factura aquí</p>
                <p className={styles.uploadSubtext}>Soporta JPG, PNG (Max 5MB)</p>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileInput} 
                accept="image/*" 
                className={styles.hiddenInput} 
              />
            </div>
          ) : (
            <div className={styles.previewContainer}>
              <img src={imagePreview} alt="Factura" className={styles.imagePreview} />
              
              {scannedItems.length === 0 ? (
                <div className="flex justify-center py-2">
                  <Button onClick={processImage} icon={ScanLine} className="w-full sm:w-auto">
                    Procesar con IA
                  </Button>
                </div>
              ) : (
                <div className={styles.resultsContainer}>
                  <div className={styles.resultsHeader}>
                    <h4 className={styles.resultsTitle}>Productos Detectados</h4>
                    <span className={styles.resultsCount}>{scannedItems.length} ítems</span>
                  </div>
                  
                  <div className={styles.resultList}>
                    {scannedItems.map(item => (
                      <div key={item.id} className={styles.resultItem}>
                        <div className={styles.resultItemInfo}>
                          <span className={styles.resultItemName}>{item.nombre}</span>
                          <span className={styles.resultItemSku}>{item.sku} • Costo: ${item.costo}</span>
                        </div>
                        <div className={styles.resultItemQty}>
                          <span className="text-xs text-slate-500 font-medium">Cant:</span>
                          <input 
                            type="number" 
                            min="1" 
                            value={item.scannedQty} 
                            onChange={(e) => updateQty(item.id, parseInt(e.target.value) || 1)}
                            className={styles.qtyInput}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal.Body>
      
      <Modal.Footer className={styles.footer}>
        {scannedItems.length > 0 ? (
          <>
            <Button variant="secondary" onClick={reset} className="flex-1">
              Escanear Otra
            </Button>
            <Button onClick={handleConfirm} icon={CheckCircle2} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
              Añadir a la Orden
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose} className="w-full">
            Cancelar
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
};
