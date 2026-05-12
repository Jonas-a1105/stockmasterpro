import React from 'react';
import { Building2, Fingerprint, MapPin, Phone, Mail, Image as ImageIcon } from 'lucide-react';
import styles from './BusinessProfile.module.css';

interface BusinessProfileProps {
  settings: any;
  onUpdate: (updates: any) => void;
}

const BusinessProfile: React.FC<BusinessProfileProps> = ({ settings, onUpdate }) => {
  const handleChange = (field: string, value: string) => {
    onUpdate({ [field]: value });
  };

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div className={styles.cardIcon}>
          <Building2 size={20} />
        </div>
        <h3 className={styles.cardTitle}>Perfil del Negocio</h3>
      </div>

      <div className={styles.formGrid}>
        <div className={styles.inputGroup}>
          <label className={styles.labelMatte}>Nombre de la Empresa</label>
          <div className={styles.inputWrapper}>
            <Building2 className={styles.inputIcon} size={16} />
            <input
              type="text"
              value={settings.businessName || ''}
              onChange={(e) => handleChange('businessName', e.target.value)}
              placeholder="Ej. Inversiones Juanito C.A."
              className={styles.matteInput}
            />
          </div>
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.labelMatte}>RIF / Identificación Fiscal</label>
          <div className={styles.inputWrapper}>
            <Fingerprint className={styles.inputIcon} size={16} />
            <input
              type="text"
              value={settings.businessId || ''}
              onChange={(e) => handleChange('businessId', e.target.value)}
              placeholder="Ej. J-12345678-9"
              className={styles.matteInput}
            />
          </div>
        </div>

        <div className={styles.inputGroupFull}>
          <label className={styles.labelMatte}>Dirección Física</label>
          <div className={styles.inputWrapper}>
            <MapPin className={styles.inputIcon} size={16} />
            <input
              type="text"
              value={settings.businessAddress || ''}
              onChange={(e) => handleChange('businessAddress', e.target.value)}
              placeholder="Av. Principal, Edificio StockMaster, Piso 1"
              className={styles.matteInput}
            />
          </div>
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.labelMatte}>Teléfono de Contacto</label>
          <div className={styles.inputWrapper}>
            <Phone className={styles.inputIcon} size={16} />
            <input
              type="text"
              value={settings.businessPhone || ''}
              onChange={(e) => handleChange('businessPhone', e.target.value)}
              placeholder="+58 412-0000000"
              className={styles.matteInput}
            />
          </div>
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.labelMatte}>Correo Electrónico</label>
          <div className={styles.inputWrapper}>
            <Mail className={styles.inputIcon} size={16} />
            <input
              type="email"
              value={settings.businessEmail || ''}
              onChange={(e) => handleChange('businessEmail', e.target.value)}
              placeholder="contacto@empresa.com"
              className={styles.matteInput}
            />
          </div>
        </div>

        <div className={styles.inputGroupFull}>
          <label className={styles.labelMatte}>Logo del Negocio (URL)</label>
          <div className={styles.inputWrapper}>
            <ImageIcon className={styles.inputIcon} size={16} />
            <input
              type="text"
              value={settings.businessLogo || ''}
              onChange={(e) => handleChange('businessLogo', e.target.value)}
              placeholder="https://tu-sitio.com/logo.png"
              className={styles.matteInput}
            />
          </div>
          <p className={styles.helperText}>Este logo aparecerá en tus tickets y reportes PDF.</p>
        </div>
      </div>
    </div>
  );
};

export default BusinessProfile;
