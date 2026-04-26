import { API_BASE } from '../../../store/api.js';

export const createProductSlice = (set, get) => ({
  products: [],
  productPagination: { page: 1, total: 0, totalPages: 1, limit: 50 },

  fetchProducts: async (params = {}) => {
    const currentParams = get().productPagination;
    const isFilterChange = params.search !== undefined || params.categoria !== undefined || params.status !== undefined;
    const {
      page = isFilterChange ? 1 : currentParams.page,
      limit = currentParams.limit,
      search = params.search !== undefined ? params.search : (currentParams.search || ''),
      categoria = params.categoria !== undefined ? params.categoria : (currentParams.categoria || 'todos'),
      status = params.status !== undefined ? params.status : (currentParams.status || '')
    } = params;

    try {
      const query = new URLSearchParams({ page, limit, search, categoria, status }).toString();
      const res = await fetch(`${API_BASE}/api/products?${query}`);
      const result = await res.json();

      set({
        products: result.data || [],
        productPagination: {
          ...(result.pagination || get().productPagination),
          search, categoria, status, page
        }
      });
    } catch (err) {
      console.error('Fetch products error:', err);
    }
  },

  setProductPage: (page) => {
    const { productPagination, fetchProducts } = get();
    fetchProducts({
      page, search: productPagination.search, categoria: productPagination.categoria, status: productPagination.status
    });
  },

  createProduct: async (productData) => {
    try {
      const response = await fetch(`${API_BASE}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData)
      });
      const result = await response.json();
      if (response.ok) {
        await get().init();
        set({ activeTab: 'todos' });
        get().addNotification('Producto Registrado', `${productData.nombre} ha sido añadido al inventario.`, 'success');
        return { success: true, id: result.id };
      }
      return { success: false, error: result.error || 'Error al registrar producto' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  updateProduct: async (id, productData) => {
    try {
      const response = await fetch(`${API_BASE}/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData)
      });
      if (response.ok) {
        await get().init();
        get().addNotification('Producto Actualizado', `${productData.nombre} actualizado.`, 'info');
        return { success: true };
      }
      const result = await response.json();
      return { success: false, error: result.error || 'Error al actualizar' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  deleteProduct: async (id) => {
    try {
      const response = await fetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE' });
      if (response.ok) {
        await get().init();
        get().addNotification('Producto Eliminado', 'El registro ha sido borrado.', 'info');
        return { success: true };
      }
      const result = await response.json();
      return { success: false, error: result.error || 'Error al eliminar' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  adjustStock: async (movementData) => {
    try {
      const response = await fetch(`${API_BASE}/api/products/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movementData)
      });
      if (response.ok) {
        await get().init();
        get().addNotification('Stock Ajustado', 'El movimiento se ha registrado.', 'info');
        return { success: true };
      }
      return { success: false, error: 'Error al ajustar stock' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }
});
