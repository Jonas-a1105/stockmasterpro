import React, { useState } from 'react';
import { 
  Mail, Lock, ArrowRight, ShieldCheck, 
  User, Globe, Github, Info, Eye, EyeOff,
  LayoutDashboard, ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { useNotify } from '@/hooks/useNotify';
import { Button } from '@/components/shared/Button/Button';
import styles from './Register.module.css';
import { Logo } from '@/components/shared/Logo/Logo';

interface FormData {
  nombre: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-1 .67-2.28 1.07-3.71 1.07-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.11c-.22-.67-.35-1.39-.35-2.11s.13-1.44.35-2.11V7.05H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.95l3.66-2.84z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84c.87-2.6 3.3-4.51 6.16-4.51z" />
  </svg>
);

export const Register = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const notify = useNotify();
  const register = useStore(state => state.register);
  const isLoading = useStore(state => state.isLoading);
  const [formData, setFormData] = useState<FormData>({
    nombre: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre || !formData.email || !formData.password || !formData.confirmPassword) {
      notify.alert('auth.errors.error_title', 'auth.errors.missing_fields');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      notify.alert('auth.errors.error_title', 'auth.errors.password_mismatch');
      return;
    }
    
    const res = await register(formData);
    if (res.success) {
      navigate('/dashboard');
    } else {
      notify.alert('auth.errors.error_title', res.error || 'auth.errors.invalid_credentials');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className={styles.container}>
      <nav className={styles.nav}>
        <div className={styles.navBrand} onClick={() => navigate('/login')}>
          <Logo variant="inline" size="sm" />
        </div>
        <div className={styles.navLinks}>
          <a href="#" className={styles.navLink}>{t('auth.footer_links.privacy')}</a>
          <a href="#" className={styles.navLink}>{t('auth.footer_links.terms')}</a>
          <a href="#" className={styles.navLink}>{t('auth.footer_links.help')}</a>
        </div>
      </nav>

      <div className={styles.main}>
        
        <div className={styles.leftCol}>
          <div className={styles.dotsPattern} />
          <div className={styles.leftContent}>
            <h1 className={styles.leftTitle}>
              {t('auth.register.title_lg_1')} <span className="whitespace-nowrap">{t('auth.register.title_lg_2')}</span> <br />
              <span className={styles.titleHighlight}>
                {t('auth.register.title_lg_3')}
              </span>
            </h1>
            <p className={styles.leftDesc}>
              {t('auth.register.description_lg')}
            </p>

            <div className={styles.imageCard}>
              <img 
                src="/src/assets/login_visual_premium.png" 
                alt="StockMaster Pro Ecosystem" 
                className={styles.imageCardImg}
              />
              <div className={styles.imageCardOverlay} />
               
              <div className={styles.statusCard}>
                <div className={styles.statusIcon}>
                  <ShieldCheck size={28} />
                </div>
                <div>
                  <h4 className={styles.statusTitle}>{t('auth.register.security_card_title')}</h4>
                  <p className={styles.statusText}>{t('auth.register.security_card_text')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.rightCol}>
          <div className={styles.formContainer}>
            
            <header className={styles.formHeader}>
              <div className={styles.formLogoMobile}>
                <Logo variant="stacked" size="md" />
              </div>
              <h2 className={styles.formTitle}>{t('auth.register.title')}</h2>
              <p className={styles.formSubtitle}>{t('auth.register.subtitle')}</p>
            </header>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.formFields}>
                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>{t('auth.register.name_label')}</label>
                  <div className={styles.inputWrapper}>
                    <div className={styles.inputIcon}>
                      <User size={18} />
                    </div>
                    <input 
                      type="text"
                      name="nombre"
                      value={formData.nombre}
                      onChange={handleChange}
                      placeholder={t('auth.register.name_placeholder', 'Ej. Juan Pérez')}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>{t('auth.login.email_label')}</label>
                  <div className={styles.inputWrapper}>
                    <div className={styles.inputIcon}>
                      <Mail size={18} />
                    </div>
                    <input 
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder={t('auth.login.email_placeholder', 'admin@empresa.com')}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.passwordGrid}>
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>{t('auth.login.password_label')}</label>
                    <div className={styles.inputWrapper}>
                      <div className={styles.inputIcon}>
                        <Lock size={18} />
                      </div>
                      <input 
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder={t('auth.login.password_placeholder', 'Password')}
                        className={`${styles.input} ${styles.passwordInput}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={styles.togglePassword}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>{t('auth.register.confirm_password_label') || 'Confirmar'}</label>
                    <div className={styles.inputWrapper}>
                      <div className={styles.inputIcon}>
                        <Lock size={18} />
                      </div>
                      <input 
                        type={showConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className={`${styles.input} ${styles.passwordInput}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className={styles.togglePassword}
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.checkboxRow}>
                <input type="checkbox" id="terms" className={styles.checkbox} required />
                <label htmlFor="terms" className={styles.checkLabel}>
                  {t('auth.register.terms')}
                </label>
              </div>

              <Button 
                type="submit"
                disabled={isLoading}
                variant="primary"
                size="lg"
                className={styles.submitBtn}
                icon={isLoading ? undefined : ArrowRight}
              >
                {isLoading ? (
                  <div className={styles.spinner} />
                ) : (
                  t('auth.register.submit')
                )}
              </Button>
            </form>

            <div className={styles.orDivider}>
              <span className={styles.orText}>{t('auth.register.or_register_with') || t('auth.or_continue_with')}</span>
            </div>

            <div className={styles.socialGrid}>
              <Button 
                type="button"
                variant="secondary"
                className={styles.socialBtn}
              >
                <div className={styles.socialLabel}>
                  <GoogleIcon />
                  <span>{t('auth.register.google_btn')}</span>
                </div>
              </Button>
            </div>

            <footer className={styles.footer}>
              <p className={styles.footerText}>
                {t('auth.register.already_have_account')} <button type="button" onClick={() => navigate('/login')} className={styles.footerLink}>{t('auth.register.login_link')}</button>
              </p>
            </footer>
          </div>

          <div className={styles.bottomLinks}>
            <a href="#" className={styles.bottomLink}>{t('auth.footer_links.privacy')}</a>
            <a href="#" className={styles.bottomLink}>{t('auth.footer_links.terms')}</a>
            <a href="#" className={styles.bottomLink}>{t('auth.footer_links.help')}</a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;