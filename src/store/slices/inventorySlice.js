export const createInventorySlice = (set, get) => ({
  productFormDraft: null,

  setProductFormDraft: (draft) => set({ productFormDraft: draft }),
  clearProductFormDraft: () => set({ productFormDraft: null }),
});
