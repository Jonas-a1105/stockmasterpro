import React, { useState } from 'react';
import { Bell, X, Check, Mail, Info, AlertTriangle } from 'lucide-react';
import { useStore } from '../store/useStore.js';

export const NotificationSystem = () => {
  const notifications = useStore(state => state.notifications);
  const markAsRead = useStore(state => state.markNotificationAsRead);
  const markAllAsRead = useStore(state => state.markAllNotificationsAsRead);

  const [isModalOpen, setIsModalOpen] = useState(false);

  // Derivamos las notificaciones no leídas
  const unreadNotifs = notifications.filter(n => !n.read);

  // Iconos por tipo de notificación
  const getIcon = (type) => {
    switch(type) {
      case 'mail': return <Mail className="w-5 h-5 text-slate-500" />;
      case 'alert': return <AlertTriangle className="w-5 h-5 text-rose-500" />;
      default: return <Info className="w-5 h-5 text-brand" />;
    }
  };

  // Color de borde por tipo de notificación para el borde lateral
  const getBorderColor = (type) => {
    switch(type) {
      case 'mail': return 'border-l-slate-400';
      case 'alert': return 'border-l-rose-400';
      default: return 'border-l-brand';
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end pointer-events-none">
      
      {/* PILA DE NOTIFICACIONES (Estáticas, una detrás de otra hacia arriba) */}
      <div className={`absolute bottom-20 right-0 w-72 transition-all duration-300 ${isModalOpen ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}>
        {unreadNotifs.slice(0, 4).map((notif, index) => {
          const translateY = -(index * 22);
          const scale = 1 - (index * 0.05);
          const opacity = 1 - (index * 0.1);
          
          return (
            <div
              key={notif.id}
              onClick={(e) => {
                if(index === 0) {
                  markAsRead(notif.id);
                  e.stopPropagation();
                }
              }}
              className={`
                absolute bottom-0 right-0 w-full bg-white rounded-system-card shadow-2xl border border-slate-200 border-l-4 ${getBorderColor(notif.type)} p-4 
                transition-all duration-300 ease-out pointer-events-auto
                ${index === 0 ? 'cursor-pointer hover:bg-slate-50 shadow-brand/10' : 'pointer-events-none'}
              `}
              style={{
                transform: `translateY(${translateY}px) scale(${scale})`,
                opacity: opacity,
                zIndex: 50 - index,
                transformOrigin: 'bottom center'
              }}
              title={index === 0 ? "Click para marcar como leída" : ""}
            >
              <div className="flex gap-3 items-start">
                <div className="bg-slate-50 p-2 rounded-system-card shrink-0">
                  {getIcon(notif.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-slate-800 truncate matte-label">{notif.title}</h4>
                  <p className="text-slate-500 matte-label mt-0.5 line-clamp-2 leading-tight font-medium">{notif.message}</p>
                </div>
                {index === 0 && (
                  <div className="text-slate-300 p-1 shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL PRINCIPAL */}
      <div 
        className={`
          absolute bottom-0 right-0 w-84 sm:w-[26rem] bg-white rounded-system-card shadow-2xl border border-slate-200 
          overflow-hidden transform origin-bottom-right transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]
          pointer-events-auto
          ${isModalOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'}
        `}
        style={{ zIndex: 110 }}
      >
        {/* Cabecera del Modal */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50 gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-bold text-base text-slate-900 whitespace-nowrap">
              Notificaciones
            </h3>
            {unreadNotifs.length > 0 && (
              <span className="bg-emerald-100 text-emerald-800 py-1 px-2 rounded-system-card whitespace-nowrap leading-none border border-emerald-200/50 shrink-0 matte-label">
                {unreadNotifs.length} nuevas
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {unreadNotifs.length > 0 && (
              <button 
                onClick={markAllAsRead}
                className="text-emerald-700 hover:text-emerald-900 hover:bg-emerald-100 px-2.5 py-2 rounded-system-card transition-all whitespace-nowrap leading-none border border-emerald-200/50 matte-label"
              >
                Leer todas
              </button>
            )}
            <button 
              onClick={() => setIsModalOpen(false)}
              className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-system-card transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Lista de Notificaciones en el Modal */}
        <div className="max-h-[60vh] overflow-y-auto p-3 custom-scrollbar bg-white">
          {notifications.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bell className="w-8 h-8 text-slate-200" />
              </div>
              <p className="text-slate-300 matte-label">Bandeja vacía</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <div 
                key={notif.id} 
                className={`
                  p-4 mb-2 rounded-system-card flex gap-4 items-start transition-all relative group
                  ${notif.read ? 'bg-white border border-transparent' : 'bg-slate-50 border border-slate-200'}
                `}
              >
                <div className={`p-2.5 rounded-system-card mt-0.5 transition-shadow ${notif.read ? 'bg-slate-50' : 'bg-white shadow-sm'}`}>
                  {getIcon(notif.type)}
                </div>
                <div className="flex-1 pr-6 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className={`text-sm ${notif.read ? 'font-semibold text-slate-400' : 'font-bold text-slate-800'}`}>
                      {notif.title}
                    </h4>
                    <span className="matte-label text-slate-300 whitespace-nowrap">{notif.time}</span>
                  </div>
                  <p className={`matte-label mt-1 leading-relaxed ${notif.read ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                    {notif.message}
                  </p>
                </div>
                
                {/* Botón rápido para marcar como leída dentro del modal */}
                {!notif.read && (
                  <button 
                    onClick={() => markAsRead(notif.id)}
                    className="absolute right-3 top-4 opacity-0 group-hover:opacity-100 transition-all p-2 bg-white shadow-xl shadow-brand/10 text-brand rounded-system-card hover:scale-110 active:scale-95"
                    title="Marcar como leída"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
                {/* Indicador visual de no leída */}
                {!notif.read && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-3/4 bg-brand rounded-r-full shadow-[0_0_8px_rgba(var(--brand-rgb),0.5)]"></div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* BOTÓN O ICONO PRINCIPAL (FAB) */}
      <button
        onClick={() => setIsModalOpen(true)}
        className={`
          relative flex items-center justify-center w-12 h-12 rounded-full shadow-2xl transition-all duration-500 origin-center
          focus:outline-none z-[120] pointer-events-auto
          ${isModalOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100 bg-brand hover:bg-brand-dark hover:shadow-brand/20 hover:scale-110 active:scale-90 shadow-xl'}
        `}
      >
        <Bell className={`w-5.5 h-5.5 text-white transition-transform duration-300 ${unreadNotifs.length > 0 ? 'animate-[wiggle_1s_ease-in-out_infinite]' : ''}`} />

        {/* Badge */}
        {unreadNotifs.length > 0 && (
          <span className="absolute -top-1 -right-1 flex h-6 w-6">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex rounded-full h-6 w-6 bg-rose-500 matte-label text-white items-center justify-center border-2 border-white shadow-sm ring-4 ring-brand/10">
              {unreadNotifs.length > 9 ? '9+' : unreadNotifs.length}
            </span>
          </span>
        )}
      </button>

      {/* Estilos personalizados */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes wiggle {
          0%, 100% { transform: rotate(-12deg); }
          50% { transform: rotate(12deg); }
        }
        
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #f1f5f9;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #e2e8f0;
        }
      `}} />
    </div>
  );
};
