import React, { useState } from 'react';
import { 
  Mail, Lock, ArrowRight, ShieldCheck, 
  User, Globe, Github, Info, Eye, EyeOff,
  Package, LayoutDashboard, ChevronRight
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { Button } from './ui/Button.jsx';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-1 .67-2.28 1.07-3.71 1.07-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.11c-.22-.67-.35-1.39-.35-2.11s.13-1.44.35-2.11V7.05H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.95l3.66-2.84z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84c.87-2.6 3.3-4.51 6.16-4.51z" />
  </svg>
);

export const Register = () => {
  const { register, isLoading, setAuthView } = useStore();
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nombre || !formData.email || !formData.password || !formData.confirmPassword) {
      setError('Por favor complete todos los campos');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }
    
    setError('');
    const res = await register(formData);
    if (!res.success) {
      setError(res.error);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] flex flex-col font-sans text-slate-800 selection:bg-brand/20">
      {/* TOP NAVIGATION BAR */}
      <nav className="absolute top-0 w-full p-6 flex justify-between items-center z-20 pointer-events-none md:pointer-events-auto">
        <div className="flex items-center gap-2 group cursor-pointer" onClick={() => setAuthView('login')}>
          <div className="w-10 h-10 rounded-system-card bg-brand text-white flex items-center justify-center shadow-lg shadow-brand/20 group-hover:scale-105 transition-transform duration-300">
            <Package size={22} strokeWidth={2.5} />
          </div>
          <span className="font-bold text-xl text-slate-900" style={{ fontFamily: '"Segoe UI", system-ui' }}>StockMaster <span className="text-brand">Pro</span></span>
        </div>
        <div className="hidden md:flex items-center gap-10 text-slate-500 matte-label">
          <a href="#" className="hover:text-brand transition-colors">Producto</a>
          <a href="#" className="hover:text-brand transition-colors">Seguridad</a>
          <a href="#" className="hover:text-brand transition-colors">Soporte</a>
        </div>
      </nav>

      <div className="flex-1 flex flex-col lg:flex-row h-screen overflow-hidden">
        
        {/* LEFT COLUMN: VISUAL BRANDING */}
        <div className="hidden lg:flex w-1/2 relative bg-slate-100 flex-col justify-center px-24 lg:px-40 xl:px-56 overflow-hidden">
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#00C07F 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
          
          <div className="relative z-10 space-y-6 max-w-xl animate-in fade-in slide-in-from-bottom-8 duration-700">
            <h1 className="text-6xl font-bold leading-[1.05] text-slate-900">
              Únase al <span className="whitespace-nowrap">futuro del</span> <br />
              <span className="text-brand relative inline-block">
                control total
                <span className="absolute -bottom-2 left-0 w-full h-1 bg-brand/20 rounded-full" />
              </span> <br />
              empresarial.
            </h1>
            <p className="text-lg text-slate-500 font-medium leading-relaxed">
              Comience su viaje con la infraestructura de gestión más robusta del mercado. Diseñada para escalar con su ambición.
            </p>

            <div className="relative mt-12 rounded-system-card overflow-hidden shadow-2xl border-4 border-white group">
              <img 
                src="/src/assets/inventory_login_visual_1775274933989.png" 
                alt="StockMaster Pro Ecosystem" 
                className="w-full aspect-square object-cover opacity-90 group-hover:scale-105 transition-transform duration-1000"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90" />
              
              <div className="absolute bottom-6 left-6 right-6 p-5 glass rounded-system-card flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300">
                <div className="w-12 h-12 rounded-system-card bg-brand/30 flex items-center justify-center text-brand">
                  <ShieldCheck size={28} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm" style={{ fontFamily: '"Segoe UI", sans-serif' }}>Infraestructura Segura</h4>
                  <p className="text-slate-600 matte-label">Protección de datos nivel bancario</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: REGISTER FORM */}
        <div className="flex-1 flex flex-col justify-center items-center p-8 lg:p-24 bg-white relative overflow-y-auto">
          <div className="w-full max-w-md space-y-8 py-12 animate-in fade-in zoom-in-95 duration-500">
            
            <header className="space-y-3">
              <h2 className="text-4xl font-bold text-slate-900">Crear cuenta</h2>
              <p className="text-[15px] font-medium text-slate-500">Complete los datos para registrar su empresa en la red</p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-4 rounded-system-card bg-red-50 border border-red-100 text-red-600 text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
                  <Info size={16} /> {error}
                </div>
              )}

              <div className="space-y-4">
                {/* Nombre */}
                <div className="space-y-1.5">
                  <label className="matte-label text-slate-400 ml-1">Nombre completo</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand transition-colors">
                      <User size={18} />
                    </div>
                    <input 
                      type="text"
                      name="nombre"
                      value={formData.nombre}
                      onChange={handleChange}
                      placeholder="Ej. Juan Pérez"
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-system-card text-sm font-semibold focus:ring-4 focus:ring-brand/10 focus:border-brand focus:bg-white outline-none transition-all"
                      style={{ fontFamily: '"Segoe UI", system-ui' }}
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="matte-label text-slate-400 ml-1">Correo corporativo</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand transition-colors">
                      <Mail size={18} />
                    </div>
                    <input 
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="admin@empresa.com"
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-system-card text-sm font-semibold focus:ring-4 focus:ring-brand/10 focus:border-brand focus:bg-white outline-none transition-all"
                      style={{ fontFamily: '"Segoe UI", system-ui' }}
                    />
                  </div>
                </div>

                {/* Grid for Passwords */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="matte-label text-slate-400 ml-1">Contraseña</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand transition-colors">
                        <Lock size={18} />
                      </div>
                      <input 
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className="w-full pl-12 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-system-card text-sm font-semibold focus:ring-4 focus:ring-brand/10 focus:border-brand focus:bg-white outline-none transition-all"
                        style={{ fontFamily: '"Segoe UI", system-ui' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand transition-colors"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="matte-label text-slate-400 ml-1">Confirmar</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand transition-colors">
                        <Lock size={18} />
                      </div>
                      <input 
                        type={showConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className="w-full pl-12 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-system-card text-sm font-semibold focus:ring-4 focus:ring-brand/10 focus:border-brand focus:bg-white outline-none transition-all"
                        style={{ fontFamily: '"Segoe UI", system-ui' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 px-1 pt-2">
                <input type="checkbox" id="terms" className="w-4 h-4 rounded border-slate-300 text-brand focus:ring-brand cursor-pointer transition-all" required />
                <label htmlFor="terms" className="text-[11px] font-bold text-slate-500 cursor-pointer select-none leading-none pt-0.5" style={{ fontFamily: '"Segoe UI", system-ui' }}>
                  Acepto los <a href="#" className="text-brand hover:underline">Términos de Servicio</a> y la <a href="#" className="text-brand hover:underline">Política de Privacidad</a> corporativa.
                </label>
              </div>

              <Button 
                type="submit"
                disabled={isLoading}
                variant="primary"
                size="lg"
                className="w-full py-4 text-sm shadow-xl shadow-slate-200 hover:shadow-brand/20 !bg-slate-900 hover:!bg-brand !border-none mt-4"
                icon={isLoading ? null : ArrowRight}
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Crear Cuenta Empresarial"
                )}
              </Button>
            </form>

            <div className="relative py-4 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100" /></div>
              <span className="relative bg-white px-6 text-slate-400 matte-label">O registrarse con</span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <Button 
                type="button"
                variant="secondary"
                className="w-full flex items-center justify-center gap-3 p-4 border border-slate-100 rounded-system-card hover:bg-slate-50 hover:border-slate-200 transition-all font-semibold text-sm shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <GoogleIcon />
                  <span>Registrarse con Google</span>
                </div>
              </Button>
            </div>

            <footer className="pt-6 text-center">
              <p className="text-sm font-bold text-slate-500" style={{ fontFamily: '"Segoe UI", system-ui' }}>
                ¿Ya tiene cuenta? <button onClick={() => setAuthView('login')} className="text-brand hover:underline underline-offset-4" style={{ fontFamily: '"Segoe UI", system-ui' }}>Iniciar Sesión</button>
              </p>
            </footer>
          </div>

        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center justify-center gap-10 text-slate-400 whitespace-nowrap opacity-60 w-full z-20 px-10 matte-label">
        <a href="#" className="hover:text-slate-900 transition-colors">Privacidad</a>
        <a href="#" className="hover:text-slate-900 transition-colors">Términos</a>
        <a href="#" className="hover:text-slate-900 transition-colors">Contáctenos</a>
      </div>
    </div>
  );
};

export default Register;
