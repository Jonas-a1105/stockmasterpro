import React from 'react';

export const StatusBadge = ({ estado }) => {
  const getStyles = (e) => {
    switch (e) {
      case 'ESTABLE': case 'AL DIA': return 'bg-brand/10 text-brand border-brand/20';
      case 'AGOTADO': return 'bg-slate-100 text-slate-500 border-slate-200';
      case 'BAJO STOCK': case 'PENDIENTE': return 'bg-red-50 text-red-600 border border-red-100';
      default: return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  // Formatear a Title Case: "ACTIVO" -> "Activo"
  const formattedEstado = estado ? 
    estado.charAt(0).toUpperCase() + estado.slice(1).toLowerCase() : 
    estado;

  return (
    <span className={`matte-badge ${getStyles(estado)}`}>
      {formattedEstado}
    </span>
  );
};
