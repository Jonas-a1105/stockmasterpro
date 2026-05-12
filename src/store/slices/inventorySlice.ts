import { Product } from '../types';

export type ProductFormSection = 'principal' | 'prices' | 'stock' | 'image' | 'wholesale';

interface InventoryState {
  productFormDraft: Product | null;
  productFormExpandedSection: ProductFormSection;
  setProductFormDraft: (draft: Product | null) => void;
  setProductFormExpandedSection: (section: ProductFormSection) => void;
  clearProductFormDraft: () => void;
}

export const createInventorySlice = (set: any, get: any): InventoryState => ({
  productFormDraft: null,
  productFormExpandedSection: 'principal',

  setProductFormDraft: (draft: Product | null) => set({ productFormDraft: draft }),
  setProductFormExpandedSection: (section: ProductFormSection) => set({ productFormExpandedSection: section }),
  clearProductFormDraft: () => set({ productFormDraft: null }),
});

