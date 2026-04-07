/**
 * Format a numeric or string value as a USD price string.
 * Handles both legacy string format ("$3.50") and numeric format (3.5).
 */
export const formatPrice = (value) => {
  if (value == null) return '$0.00';
  if (typeof value === 'string' && value.startsWith('$')) return value;
  const num = typeof value === 'number' ? value : parseFloat(value);
  if (isNaN(num)) return '$0.00';
  return `$${num.toFixed(2)}`;
};

/**
 * Format a numeric or string value as a VES price string.
 */
export const formatPriceVES = (value) => {
  if (value == null) return 'Bs. 0,00';
  if (typeof value === 'string' && value.startsWith('Bs')) return value;
  const num = typeof value === 'number' ? value : parseFloat(value);
  if (isNaN(num)) return 'Bs. 0,00';
  return `Bs. ${num.toFixed(2).replace('.', ',')}`;
};

/**
 * Parse a price value (string or number) to a float.
 */
export const parsePrice = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    return parseFloat(value.replace('$', '').replace(',', '')) || 0;
  }
  return 0;
};

/**
 * Format a date in a long, localized string (e.g., "Domingo, 5 de Abril").
 */
export const formatDateLong = (date = new Date()) => {
  const options = { weekday: 'long', day: 'numeric', month: 'long' };
  const formatted = date.toLocaleDateString('es-ES', options);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

/**
 * Get a localized greeting based on the current time and user name.
 */
export const getGreeting = (name = '') => {
  const hour = new Date().getHours();
  let greeting = 'Buenos Días';
  if (hour >= 12 && hour < 18) greeting = 'Buenas Tardes';
  if (hour >= 18 || hour < 5) greeting = 'Buenas Noches';
  return name ? `${greeting}, ${name}` : greeting;
};
