import { useStore } from './useStore.js';

export const API_BASE = import.meta.env.PROD || window.__TAURI_INTERNALS__ ? 'http://127.0.0.1:3001' : '';

/**
 * Enhanced Fetch Wrapper with Auth
 */
export const authFetch = async (url, options = {}) => {
  const token = useStore.getState().token;
  const { skipAuthCheck = false, ...fetchOptions } = options;
  
  const headers = {
    ...fetchOptions.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Handle FormData vs JSON automatically
  if (!(fetchOptions.body instanceof FormData) && fetchOptions.body && typeof fetchOptions.body === 'object') {
    headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(fetchOptions.body);
  }

  const finalOptions = {
    ...fetchOptions,
    headers
  };

  const response = await fetch(url, finalOptions);

  // If 401 and not skipping auth check (e.g., login route shouldn't auto-logout if wrong password)
  if (response.status === 401 && !skipAuthCheck) {
    // Session expired or invalid
    useStore.getState().logout();
    throw new Error('Sesión expirada. Por favor, inicie sesión de nuevo.');
  }

  return response;
};
