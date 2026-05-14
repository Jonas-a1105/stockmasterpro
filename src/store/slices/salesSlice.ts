import { CartItem, Client, HeldSale } from '../types';

interface SalesState {
  cart: CartItem[];
  cartClient: Client | null;
  cartTotal: number;
  cartTotalVES: number;
  activePendingSaleId: number | null;
  
  addToCart: (product: any, cantidad?: number) => void;
  removeFromCart: (productId: number) => void;
  updateCartQuantity: (productId: number, cantidad: number) => void;
  setCartClient: (client: Client | null) => void;
  clearCart: () => void;
  setActivePendingSaleId: (id: number | null) => void;
  setCartFromPending: (cartItems: any[], client: Client | null, id: number) => void;
}

export const createSalesSlice = (set: any, get: any): SalesState => ({
  cart: [],
  cartClient: null,
  cartTotal: 0,
  cartTotalVES: 0,
  activePendingSaleId: null,

  addToCart: (product: any, cantidad: number = 1) => {
    set((state: SalesState) => {
      const existing = state.cart.find((item) => item.id === product.id);
      let newCart: CartItem[];

      if (existing) {
        newCart = state.cart.map((item) =>
          item.id === product.id
            ? { ...item, cantidad: item.cantidad + cantidad }
            : item
        );
      } else {
        newCart = [...state.cart, { 
          id: product.id,
          nombre: product.nombre,
          precio: product.precio,
          cantidad: cantidad,
          sku: product.sku,
          categoria: product.categoria,
          img: product.img || product.image
        }];
      }

      const total = newCart.reduce(
        (sum, item) => sum + item.precio * item.cantidad,
        0
      );
      const rate = get().systemSettings?.automaticExchangeRate || get().systemSettings?.manualExchangeRate || 1;

      return {
        cart: newCart,
        cartTotal: total,
        cartTotalVES: total * rate,
      };
    });
  },

  removeFromCart: (productId: number) => {
    set((state: SalesState) => {
      const newCart = state.cart.filter((item) => item.id !== productId);
      const total = newCart.reduce(
        (sum, item) => sum + item.precio * item.cantidad,
        0
      );
      const rate = get().systemSettings?.automaticExchangeRate || get().systemSettings?.manualExchangeRate || 1;

      return {
        cart: newCart,
        cartTotal: total,
        cartTotalVES: total * rate,
      };
    });
  },

  updateCartQuantity: (productId: number, cantidad: number) => {
    if (cantidad <= 0) return get().removeFromCart(productId);

    set((state: SalesState) => {
      const newCart = state.cart.map((item) =>
        item.id === productId ? { ...item, cantidad } : item
      );
      const total = newCart.reduce(
        (sum, item) => sum + item.precio * item.cantidad,
        0
      );
      const rate = get().systemSettings?.automaticExchangeRate || get().systemSettings?.manualExchangeRate || 1;

      return {
        cart: newCart,
        cartTotal: total,
        cartTotalVES: total * rate,
      };
    });
  },

  setCartClient: (client: Client | null) => set({ cartClient: client }),

  clearCart: () =>
    set({ cart: [], cartClient: null, cartTotal: 0, cartTotalVES: 0, activePendingSaleId: null }),

  setActivePendingSaleId: (id: number | null) => set({ activePendingSaleId: id }),

  setCartFromPending: (cartItems: any[], client: Client | null, id: number) => {
    const total = cartItems.reduce(
      (sum, item) => sum + item.precio * item.cantidad,
      0
    );
    const rate = get().systemSettings?.automaticExchangeRate || get().systemSettings?.manualExchangeRate || 1;
    
    set({
      cart: cartItems,
      cartClient: client,
      cartTotal: total,
      cartTotalVES: total * rate,
      activePendingSaleId: id,
    });
  },

});
