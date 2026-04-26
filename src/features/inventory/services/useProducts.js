
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { API_BASE } from '@/store/api.js';

/**
 * Custom hooks for Product management using React Query.
 * Senior Practice: Decouple UI from data fetching logic.
 */

// --- Fetcher Functions ---
const fetchProducts = async (params) => {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/api/products?${query}`);
  if (!res.ok) throw new Error('Error al cargar productos');
  return res.json();
};

export const fetchProductBySku = async (sku) => {
  const res = await fetch(`${API_BASE}/api/products?exactSku=${encodeURIComponent(sku)}`);
  if (!res.ok) throw new Error('Error al buscar producto por SKU');
  const result = await res.json();
  return result.data && result.data.length > 0 ? result.data[0] : null;
};

const createProduct = async (productData) => {
  const res = await fetch(`${API_BASE}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productData),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Error al crear producto');
  }
  return res.json();
};

const updateProduct = async ({ id, data }) => {
  const res = await fetch(`${API_BASE}/api/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Error al actualizar producto');
  return res.json();
};

const deleteProduct = async (id) => {
  const res = await fetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE' });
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
      const { page, totalPages } = lastPage.pagination;
      return page < totalPages ? page + 1 : undefined;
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
