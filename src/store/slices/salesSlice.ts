import { CartItem, Client } from '../types';

interface SalesState {
  cart: CartItem[];
  cartClient: Client | null;
  cartTotal: number;
  cartTotalVES: number;
}

export const createSalesSlice = (set: any, get: any): SalesState => ({
  cart: [],
  cartClient: null,
  cartTotal: 0,
  cartTotalVES: 0,

  addToCart: (product: CartItem, cantidad: number = 1) => {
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
        newCart = [...state.cart, { ...product, cantidad }];
      }

      const total = newCart.reduce(
        (sum, item) => sum + item.precio * item.cantidad,
        0
      );
      const rate = get().systemSettings?.tasaCambio || get().systemSettings?.manualExchangeRate || 1;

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
      const rate = get().systemSettings?.tasaCambio || get().systemSettings?.manualExchangeRate || 1;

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
      const rate = get().systemSettings?.tasaCambio || get().systemSettings?.manualExchangeRate || 1;

      return {
        cart: newCart,
        cartTotal: total,
        cartTotalVES: total * rate,
      };
    });
  },

  setCartClient: (client: Client | null) => set({ cartClient: client }),

  clearCart: () =>
    set({ cart: [], cartClient: null, cartTotal: 0, cartTotalVES: 0 }),
});
