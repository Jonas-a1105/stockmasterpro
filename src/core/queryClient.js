
import { QueryClient } from '@tanstack/react-query';

/**
 * TanStack Query Client Configuration
 * Senior Practice: Robust caching, automatic retries, and data staleness management.
 */

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000, // Fresco por 10 minutos para evitar parpadeos de carga
      cacheTime: 30 * 60 * 1000, // Mantener en memoria por 30 minutos
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnMount: false, // Evita re-fetch al cambiar de ruta si los datos están en caché
    },
    mutations: {
      retry: false, // No reintentar operaciones de escritura (evita duplicados accidentales)
    },
  },
});
