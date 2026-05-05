import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { API_BASE, authFetch } from '@/store/api.js';

/**
 * Custom hooks for Product management using React Query.
 * Senior Practice: Decouple UI from data fetching logic.
 */

// --- Fetcher Functions ---
const fetchProducts = async (params) => {
  const { category, ...rest } = params;
  const mappedParams = { ...rest };
  if (category) mappedParams.categoria = category;
  
  const query = new URLSearchParams(mappedParams).toString();
  const res = await authFetch(`${API_BASE}/api/products?${query}`);
  if (!res.ok) throw new Error('Error al cargar productos');
  return res.json();
};

export const fetchProductBySku = async (sku) => {
  const res = await authFetch(`${API_BASE}/api/products?exactSku=${encodeURIComponent(sku)}`);
  if (!res.ok) throw new Error('Error al buscar producto por SKU');
  const result = await res.json();
  return result.data && result.data.length > 0 ? result.data[0] : null;
};

const createProduct = async (productData) => {
  const res = await authFetch(`${API_BASE}/api/products`, {
    method: 'POST',
    body: productData,
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Error al crear producto');
  }
  return res.json();
};

const updateProduct = async ({ id, data }) => {
  const res = await authFetch(`${API_BASE}/api/products/${id}`, {
    method: 'PUT',
    body: data,
  });
  if (!res.ok) throw new Error('Error al actualizar producto');
  return res.json();
};

const deleteProduct = async (id) => {
  const res = await authFetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Error al eliminar producto');
  return res.json();
};

// --- Hooks ---
export const useProductsQuery = (params) => {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => fetchProducts(params),
    keepPreviousData: true,
  });
};

export const useInfiniteProductsQuery = (params) => {
  const { limit = 20, ...rest } = params;
  return useInfiniteQuery({
    queryKey: ['products', 'infinite', params],
    queryFn: ({ pageParam = 1 }) => fetchProducts({ ...rest, limit, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const { page, pages } = lastPage.pagination;
      return page < pages ? page + 1 : undefined;
    },
  });
};

export const useCreateProductMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries(['products']); // Refrescar lista automáticamente
    },
  });
};

export const useUpdateProductMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProduct,
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(['products']);
      queryClient.invalidateQueries(['product', variables.id]);
    },
  });
};

export const useDeleteProductMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries(['products']);
    },
  });
};

const adjustStock = async (adjustmentData) => {
  const { id, ...rest } = adjustmentData;
  const res = await authFetch(`${API_BASE}/api/products/adjust`, {
    method: 'POST',
    body: { ...rest, productId: Number(id) },
  });
  if (!res.ok) throw new Error('Error al ajustar stock');
  return res.json();
};

export const useAdjustStockMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adjustStock,
    onSuccess: () => {
      queryClient.invalidateQueries(['products']);
    },
  });
};
