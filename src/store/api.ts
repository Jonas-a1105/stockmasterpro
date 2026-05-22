import { useStore } from './useStore';

export const API_BASE =
  (import.meta as any).env?.PROD || (window as any).__TAURI_INTERNALS__
    ? 'http://127.0.0.1:3001'
    : '';

interface FetchOptions extends Omit<RequestInit, 'body'> {
  skipAuthCheck?: boolean;
  body?: any;
}

export const authFetch = async (
  url: string,
  options: FetchOptions = {}
): Promise<Response> => {
  // 1. Wait for hydration before proceeding
  if (!(useStore.getState() as any)._hasHydrated) {
    await new Promise((resolve) => {
      let isResolved = false;
      
      const finish = () => {
        if (!isResolved) {
          isResolved = true;
          unsub();
          resolve(true);
        }
      };

      const unsub = useStore.subscribe((state: any) => {
        if (state._hasHydrated) {
          finish();
        }
      });
      
      // Safety check
      if ((useStore.getState() as any)._hasHydrated) {
        finish();
      }

      // Timeout after 1.5 seconds to avoid hanging forever
      setTimeout(() => {
        finish();
      }, 1500);
    });
  }

  const token = useStore.getState().token;
  const { skipAuthCheck = false, ...fetchOptions } = options;

  const headers: HeadersInit = {
    ...fetchOptions.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (
    !(fetchOptions.body instanceof FormData) &&
    fetchOptions.body &&
    typeof fetchOptions.body === 'object'
  ) {
    headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(fetchOptions.body);
  } else if (
    typeof fetchOptions.body === 'string' &&
    !headers['Content-Type']
  ) {
    // If body is already a string, assume it's JSON unless Content-Type is set
    headers['Content-Type'] = 'application/json';
  }

  const finalOptions: RequestInit = {
    ...fetchOptions,
    headers,
  };

  const response = await fetch(url, finalOptions);

  if (response.status === 401 && !skipAuthCheck) {
    const currentState = useStore.getState();
    if ((currentState as any)._hasHydrated) {
      currentState.logout();
      throw new Error('Sesión expirada. Por favor, inicie sesión de nuevo.');
    }
  }

  return response;
};

