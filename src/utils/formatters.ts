export const formatPrice = (value: string | number | null | undefined): string => {
  if (value == null) return '$0.00';
  if (typeof value === 'string' && value.startsWith('$')) return value;
  const num = typeof value === 'number' ? value : parseFloat(value);
  if (isNaN(num)) return '$0.00';
  return `$${num.toFixed(2)}`;
};

export const formatPriceVES = (value: string | number | null | undefined): string => {
  if (value == null) return 'Bs. 0,00';
  if (typeof value === 'string' && value.startsWith('Bs')) return value;
  const num = typeof value === 'number' ? value : parseFloat(value);
  if (isNaN(num)) return 'Bs. 0,00';
  return `Bs. ${num.toFixed(2).replace('.', ',')}`;
};

export const parsePrice = (value: string | number): number => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    return parseFloat(value.replace('$', '').replace(',', '')) || 0;
  }
  return 0;
};

export const formatDateLong = (value: string | Date | null | undefined): string => {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return '-';

  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  };
  const formatted = date.toLocaleDateString('es-ES', options);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

export const formatDate = (value: string | Date | null | undefined): string => {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return '-';

  return date.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatDateTime = (value: string | Date | null | undefined): string => {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return '-';

  return date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getGreeting = (name: string = ''): string => {
  const hour = new Date().getHours();
  let greeting = 'Buenos Días';
  if (hour >= 12 && hour < 18) greeting = 'Buenas Tardes';
  if (hour >= 18 || hour < 5) greeting = 'Buenas Noches';
  return name ? `${greeting}, ${name}` : greeting;
};
