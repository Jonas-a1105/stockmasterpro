import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';
import { Product } from '@/store/types';

interface ProductParams {
  search?: string;
  category?: string;
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  lowStock?: boolean;
  branchId?: number | null;
  status?: string;
}

interface ProductsResponse {
  data: Product[];
  pagination: {
    page: number;
    pages: number;
    total: number;
    limit: number;
  };
}

interface AdjustmentData {
  id: number;
  tipo: 'add' | 'remove' | 'set';
  cantidad: number;
  razon: string;
}

export const fetchProducts = async (params: ProductParams): Promise<ProductsResponse> => {
  const { category, ...rest } = params;
  const mappedParams = { ...rest };
  if (category) mappedParams.categoria = category;

  const query = new URLSearchParams(mappedParams as Record<string, string>).toString();
  const res = await authFetch(`${API_BASE}/api/products?${query}`);
  if (!res.ok) throw new Error('Error al cargar productos');
  return res.json();
};

export const fetchProductBySku = async (sku: string): Promise<Product | null> => {
  const res = await authFetch(`${API_BASE}/api/products?exactSku=${encodeURIComponent(sku)}`);
  if (!res.ok) throw new Error('Error al buscar producto por SKU');
  const result = await res.json();
  return result.data && result.data.length > 0 ? result.data[0] : null;
};

const fetchKardex = async (productId: number) => {
  const res = await authFetch(`${API_BASE}/api/movements/product/${productId}`);
  if (!res.ok) throw new Error('Error al cargar kardex del producto');
  return res.json();
};

const createProduct = async (productData: Partial<Product>) => {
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

const updateProduct = async ({ id, data }: { id: number; data: Partial<Product> }) => {
  const res = await authFetch(`${API_BASE}/api/products/${id}`, {
    method: 'PUT',
    body: data,
  });
  if (!res.ok) throw new Error('Error al actualizar producto');
  return res.json();
};

const deleteProduct = async (id: number) => {
  const res = await authFetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Error al eliminar producto');
  return res.json();
};

export const fetchProductDetail = async (id: number) => {
  const res = await authFetch(`${API_BASE}/api/products/${id}`);
  if (!res.ok) throw new Error('Error al cargar detalle del producto');
  return res.json();
};

export const useProductsQuery = (params: ProductParams) => {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => fetchProducts(params),
    placeholderData: (previousData) => previousData,
  });
};

export const useProductDetailQuery = (id: number | null) => {
  return useQuery({
    queryKey: ['product', id],
    queryFn: () => fetchProductDetail(id as number),
    enabled: !!id,
  });
};

export const useInfiniteProductsQuery = (params: ProductParams) => {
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

export const useKardexQuery = (productId: number | null) => {
  return useQuery({
    queryKey: ['kardex', productId],
    queryFn: () => fetchKardex(productId as number),
    enabled: !!productId,
  });
};

export const useCreateProductMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useUpdateProductMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProduct,
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product', variables.id] });
    },
  });
};

export const useDeleteProductMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

const adjustStock = async (adjustmentData: AdjustmentData) => {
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
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['kardex'] });
    },
  });
};
