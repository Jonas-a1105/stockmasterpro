import { useStore } from './useStore';

export const API_BASE =
  import.meta.env.PROD || window.__TAURI_INTERNALS__
    ? 'http://127.0.0.1:3001'
    : '';

interface FetchOptions extends RequestInit {
  skipAuthCheck?: boolean;
}

export const authFetch = async (
  url: string,
  options: FetchOptions = {}
): Promise<Response> => {
  // 1. Wait for hydration before proceeding
  if (!(useStore.getState() as any)._hasHydrated) {
    await new Promise((resolve) => {
      const unsub = useStore.subscribe((state: any) => {
        if (state._hasHydrated) {
          unsub();
          resolve(true);
        }
      });
      // Safety check
      if ((useStore.getState() as any)._hasHydrated) {
        unsub();
        resolve(true);
      }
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

