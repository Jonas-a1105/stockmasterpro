import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Check, X, AlertTriangle, PackageSearch } from 'lucide-react';
import { useProductsQuery, useAdjustStockMutation } from '../../services/useProducts';
import { useNotify } from '@/hooks/useNotify';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './VoiceAuditModal.module.css';


interface VoiceAuditModalProps {
  onClose: () => void;
}

export const VoiceAuditModal: React.FC<VoiceAuditModalProps> = ({ onClose }) => {
  const { data } = useProductsQuery({ limit: 1000 });
  const products = data?.data || [];
  const adjustStockMutation = useAdjustStockMutation();
  const notify = useNotify();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('Diga el nombre del producto seguido de la cantidad. Ej: "Harina PAN 24 unidades"');
  const [matchedProduct, setMatchedProduct] = useState<any>(null);
  const [detectedQty, setDetectedQty] = useState<number | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Initialize Web Speech API
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setFeedbackMsg('Tu navegador no soporta reconocimiento de voz.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'es-ES';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      const current = event.resultIndex;
      const result = event.results[current][0].transcript;
      setTranscript(result);
    };

    recognition.onend = () => {
      setIsListening(false);
      processTranscript(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
      setFeedbackMsg('Error al escuchar. Inténtalo de nuevo.');
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [transcript]);

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setTranscript('');
      setMatchedProduct(null);
      setDetectedQty(null);
      setFeedbackMsg('Escuchando...');
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const processTranscript = (text: string) => {
    if (!text) {
      setFeedbackMsg('No se escuchó nada. Intenta nuevamente.');
      return;
    }

    setFeedbackMsg(`Procesando: "${text}"...`);

    // Basic regex to find numbers (quantities)
    const qtyMatch = text.match(/\d+/);
    const qty = qtyMatch ? parseInt(qtyMatch[0], 10) : null;

    // Remove numbers and filler words to find product name
    const cleanedText = text
      .toLowerCase()
      .replace(/\d+/g, '')
      .replace(/unidades/g, '')
      .replace(/unidad/g, '')
      .replace(/kilos/g, '')
      .replace(/kilo/g, '')
      .replace(/hay/g, '')
      .replace(/tengo/g, '')
      .trim();

    if (!cleanedText) {
      setFeedbackMsg('No pude identificar el nombre del producto.');
      return;
    }

    // Find best match in products
    let bestMatch = null;
    let maxMatchScore = 0;

    products.forEach(p => {
      const pName = p.nombre.toLowerCase();
      if (pName.includes(cleanedText) || cleanedText.includes(pName)) {
        bestMatch = p;
        maxMatchScore = 1;
      }
    });

    if (bestMatch && qty !== null) {
      setMatchedProduct(bestMatch);
      setDetectedQty(qty);
      setFeedbackMsg('Producto identificado. ¿Deseas aplicar el ajuste?');
    } else if (bestMatch) {
      setMatchedProduct(bestMatch);
      setFeedbackMsg('Producto encontrado, pero no escuché la cantidad.');
    } else {
      setFeedbackMsg(`No encontré ningún producto que coincida con "${cleanedText}".`);
    }
  };

  const handleConfirm = async () => {
    if (!matchedProduct || detectedQty === null) return;

    try {
      await adjustStockMutation.mutateAsync({
        id: matchedProduct.id,
        cantidad: detectedQty,
        tipo: 'set',
        razon: 'Ajuste por Auditoría de Voz',
      });
      
      notify.success(`${matchedProduct.nombre} ajustado a ${detectedQty}`);
      setTranscript('');
      setMatchedProduct(null);
      setDetectedQty(null);
      setFeedbackMsg('Ajuste exitoso. Puedes dictar otro producto.');
    } catch (e) {
      notify.error('Error al aplicar el ajuste de stock');
    }
  };

  return (
    <Portal>
      <div className={styles.overlay} onClick={onClose}>
        <div className={styles.modal} onClick={e => e.stopPropagation()}>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>

          <div className={styles.header}>
            <h2>Auditoría por Voz (Ciega)</h2>
            <p>Dicta el producto y la cantidad física en estantería.</p>
          </div>

          <div className={styles.content}>
            <div className={styles.micSection}>
              <button
                className={`${styles.micButton} ${isListening ? styles.listening : ''}`}
                onClick={toggleListen}
              >
                {isListening ? <Mic size={48} /> : <MicOff size={48} />}
              </button>
              <div className={styles.statusText}>{feedbackMsg}</div>
            </div>

            {transcript && (
              <div className={styles.transcriptBox}>
                <p>"{transcript}"</p>
              </div>
            )}

            {matchedProduct && (
              <div className={styles.matchCard}>
                <div className={styles.matchIcon}>
                  <PackageSearch size={32} />
                </div>
                <div className={styles.matchDetails}>
                  <h3>{matchedProduct.nombre}</h3>
                  <p>SKU: {matchedProduct.sku}</p>
                  <div className={styles.stockComparison}>
                    <div className={styles.stockInfo}>
                      <span>Stock Actual:</span>
                      <strong>{matchedProduct.stock}</strong>
                    </div>
                    {detectedQty !== null && (
                      <div className={styles.stockInfo}>
                        <span>Nuevo Stock:</span>
                        <strong className={detectedQty !== matchedProduct.stock ? styles.diffWarning : styles.diffOk}>
                          {detectedQty}
                        </strong>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {matchedProduct && detectedQty !== null && (
              <div className={styles.actions}>
                <button className={styles.confirmBtn} onClick={handleConfirm} disabled={adjustStockMutation.isPending}>
                  <Check size={18} /> {adjustStockMutation.isPending ? 'Guardando...' : 'Confirmar Ajuste'}
                </button>
                <button className={styles.retryBtn} onClick={() => { setMatchedProduct(null); setTranscript(''); toggleListen(); }}>
                  Reintentar
                </button>
              </div>
            )}
            
            {matchedProduct && detectedQty === null && (
              <div className={styles.warningAlert}>
                <AlertTriangle size={18} /> Por favor, vuelve a dictar incluyendo la cantidad.
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
