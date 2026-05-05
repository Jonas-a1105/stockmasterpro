export const createSalesSlice = (set, get) => ({
  cart: [],
  cartClient: null,
  cartTotal: 0,
  cartTotalVES: 0,

  addToCart: (product, cantidad = 1) => {
    set((state) => {
      const existing = state.cart.find(item => item.id === product.id);
      let newCart;
      
      if (existing) {
        newCart = state.cart.map(item =>
          item.id === product.id ? { ...item, cantidad: item.cantidad + cantidad } : item
        );
      } else {
        newCart = [...state.cart, { ...product, cantidad }];
      }

      const total = newCart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
      const rate = get().systemSettings?.tasaCambio || 1;
      
      return { 
        cart: newCart, 
        cartTotal: total,
        cartTotalVES: total * rate
      };
    });
  },

  removeFromCart: (productId) => {
    set((state) => {
      const newCart = state.cart.filter(item => item.id !== productId);
      const total = newCart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
      const rate = get().systemSettings?.tasaCambio || 1;
      
      return { 
        cart: newCart, 
        cartTotal: total,
        cartTotalVES: total * rate
      };
    });
  },

  updateCartQuantity: (productId, cantidad) => {
    if (cantidad <= 0) return get().removeFromCart(productId);
    
    set((state) => {
      const newCart = state.cart.map(item =>
        item.id === productId ? { ...item, cantidad } : item
      );
      const total = newCart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
      const rate = get().systemSettings?.tasaCambio || 1;
      
      return { 
        cart: newCart, 
        cartTotal: total,
        cartTotalVES: total * rate
      };
    });
  },

  setCartClient: (client) => set({ cartClient: client }),

  clearCart: () => set({ cart: [], cartClient: null, cartTotal: 0, cartTotalVES: 0 }),
});
