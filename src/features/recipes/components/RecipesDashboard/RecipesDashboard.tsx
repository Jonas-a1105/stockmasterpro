import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ChefHat, Plus, Play, AlertTriangle, CheckCircle, X,
  Beaker, Search, Trash2, MinusCircle, PlusCircle
} from 'lucide-react';
import { authFetch } from '@/services/authFetch';
import { API_BASE } from '@/config/api';
import { useNotify } from '@/hooks/useNotify';
import styles from './RecipesDashboard.module.css';

interface Product { id: number; nombre: string; sku: string; stock: number; }
interface RecipeIngredient {
  id: number; ingredientId: number; quantity: number;
  ingredient: { id: number; nombre: string; sku: string; stock: number };
}
interface Recipe {
  id: number; name: string; description?: string; createdAt: string;
  finalProduct: { id: number; nombre: string; sku: string; stock: number };
  ingredients: RecipeIngredient[];
}

// ===========================
// Modal: Producir
// ===========================
function ProduceModal({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [quantity, setQuantity] = useState(1);

  const capacityQuery = useQuery({
    queryKey: ['recipe-capacity', recipe.id],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/recipes/${recipe.id}/capacity`);
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  const produceMutation = useMutation({
    mutationFn: async () => {
      const res = await authFetch(`${API_BASE}/api/recipes/${recipe.id}/produce`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      return res.json();
    },
    onSuccess: (data) => {
      notify.success(data.message);
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      onClose();
    },
    onError: (e: Error) => notify.error(e.message),
  });

  const maxProduction = capacityQuery.data?.maxProduction ?? 0;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}><Play size={16} /> Producir — {recipe.name}</h3>
          <button className={styles.closeBtn} onClick={onClose}><X size={16} /></button>
        </div>
        <div className={styles.modalBody}>
          <div className={styles.capacityInfo}>
            <p className={styles.capacityLabel}>Capacidad máxima con stock actual</p>
            <p className={styles.capacityValue} style={{ color: maxProduction > 0 ? '#10b981' : '#ef4444' }}>
              {capacityQuery.isLoading ? '...' : maxProduction} unidades
            </p>
          </div>

          {capacityQuery.data?.ingredients && (
            <div className={styles.ingList}>
              {capacityQuery.data.ingredients.map((ing: any) => (
                <div key={ing.ingredientId} className={styles.ingRow}>
                  <span className={styles.ingName}>{ing.ingredientName}</span>
                  <span className={styles.ingStock} style={{ color: ing.maxUnits === 0 ? '#ef4444' : 'var(--text-muted)' }}>
                    Stock: {ing.available} (necesita {ing.required * quantity} por producción)
                  </span>
                </div>
              ))}
            </div>
          )}

          <label className={styles.label}>Cantidad a producir</label>
          <div className={styles.qtyControls}>
            <button className={styles.qtyBtn} onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
            <span className={styles.qtyValue}>{quantity}</span>
            <button className={styles.qtyBtn} onClick={() => setQuantity(q => Math.min(maxProduction, q + 1))}>+</button>
          </div>

          <button
            className={styles.produceBtn}
            onClick={() => produceMutation.mutate()}
            disabled={produceMutation.isPending || quantity > maxProduction || maxProduction === 0}
          >
            {produceMutation.isPending ? 'Produciendo...' : `Confirmar Producción de ${quantity} u.`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ===========================
// Modal: Crear Receta
// ===========================
interface IngredientLine { ingredientId: number; ingredientName: string; quantity: number; }

function CreateRecipeModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [finalProductSearch, setFinalProductSearch] = useState('');
  const [finalProductId, setFinalProductId] = useState<number | null>(null);
  const [finalProductName, setFinalProductName] = useState('');
  const [ingredients, setIngredients] = useState<IngredientLine[]>([]);
  const [ingSearch, setIngSearch] = useState('');
  const [showIngSearch, setShowIngSearch] = useState(false);

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['products-list-recipe'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/products?limit=300`);
      return res.json();
    },
  });

  const filteredFinal = products.filter(p =>
    p.nombre.toLowerCase().includes(finalProductSearch.toLowerCase()) || p.sku.toLowerCase().includes(finalProductSearch.toLowerCase())
  );

  const filteredIng = products.filter(p =>
    (p.nombre.toLowerCase().includes(ingSearch.toLowerCase()) || p.sku.toLowerCase().includes(ingSearch.toLowerCase())) &&
    p.id !== finalProductId && !ingredients.find(i => i.ingredientId === p.id)
  );

  const addIngredient = (product: Product) => {
    setIngredients(prev => [...prev, { ingredientId: product.id, ingredientName: product.nombre, quantity: 1 }]);
    setIngSearch('');
    setShowIngSearch(false);
  };

  const updateQty = (index: number, qty: number) => {
    setIngredients(prev => prev.map((ing, i) => i === index ? { ...ing, quantity: Math.max(0.01, qty) } : ing));
  };

  const removeIngredient = (index: number) => {
    setIngredients(prev => prev.filter((_, i) => i !== index));
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error('El nombre es requerido');
      if (!finalProductId) throw new Error('Selecciona el producto final');
      if (ingredients.length === 0) throw new Error('Agrega al menos un ingrediente');
      const res = await authFetch(`${API_BASE}/api/recipes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: description || undefined,
          finalProductId,
          ingredients: ingredients.map(i => ({ ingredientId: i.ingredientId, quantity: i.quantity })),
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Error al crear receta'); }
      return res.json();
    },
    onSuccess: () => {
      notify.success('Receta creada exitosamente');
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      onClose();
    },
    onError: (e: Error) => notify.error(e.message),
  });

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} style={{ maxWidth: '580px' }} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}><ChefHat size={18} /> Nueva Receta / BOM</h3>
          <button className={styles.closeBtn} onClick={onClose}><X size={16} /></button>
        </div>
        <div className={styles.modalBody}>
          {/* Nombre */}
          <div className={styles.createFormGroup}>
            <label className={styles.createLabel}>Nombre de la Receta *</label>
            <input className={styles.createInput} value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Pan Artesanal 500g" />
          </div>

          {/* Descripción */}
          <div className={styles.createFormGroup}>
            <label className={styles.createLabel}>Descripción</label>
            <input className={styles.createInput} value={description} onChange={e => setDescription(e.target.value)} placeholder="Descripción opcional..." />
          </div>

          {/* Producto Final */}
          <div className={styles.createFormGroup}>
            <label className={styles.createLabel}>Producto Final (que se produce) *</label>
            {!finalProductId ? (
              <>
                <div className={styles.createSearchWrap}>
                  <Search size={14} className={styles.createSearchIcon} />
                  <input
                    className={styles.createSearchInput}
                    placeholder="Buscar producto final..."
                    value={finalProductSearch}
                    onChange={e => setFinalProductSearch(e.target.value)}
                  />
                </div>
                {finalProductSearch && (
                  <div className={styles.createProductList}>
                    {filteredFinal.slice(0, 20).map(p => (
                      <div key={p.id} className={styles.createProductItem} onClick={() => { setFinalProductId(p.id); setFinalProductName(p.nombre); setFinalProductSearch(''); }}>
                        <span className={styles.createProductName}>{p.nombre}</span>
                        <span className={styles.createProductSku}>{p.sku} · Stock: {p.stock}</span>
                      </div>
                    ))}
                    {filteredFinal.length === 0 && <div className={styles.createNoResult}>Sin resultados</div>}
                  </div>
                )}
              </>
            ) : (
              <div className={styles.createSelectedBadge}>
                <CheckCircle size={14} style={{ color: '#10b981' }} />
                <span>{finalProductName}</span>
                <button className={styles.createClearBtn} onClick={() => { setFinalProductId(null); setFinalProductName(''); }}><X size={12} /></button>
              </div>
            )}
          </div>

          {/* Ingredientes */}
          <div className={styles.createFormGroup}>
            <label className={styles.createLabel}>Ingredientes / Materias Primas *</label>

            {ingredients.length > 0 && (
              <div className={styles.createIngList}>
                {ingredients.map((ing, idx) => (
                  <div key={idx} className={styles.createIngRow}>
                    <span className={styles.createIngName}>{ing.ingredientName}</span>
                    <div className={styles.createIngQtyWrap}>
                      <button className={styles.createQtyBtn} onClick={() => updateQty(idx, ing.quantity - 1)}><MinusCircle size={14} /></button>
                      <input
                        className={styles.createQtyInput}
                        type="number" step="0.01" min="0.01"
                        value={ing.quantity}
                        onChange={e => updateQty(idx, parseFloat(e.target.value) || 0)}
                      />
                      <button className={styles.createQtyBtn} onClick={() => updateQty(idx, ing.quantity + 1)}><PlusCircle size={14} /></button>
                    </div>
                    <button className={styles.createRemoveBtn} onClick={() => removeIngredient(idx)}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}

            <div className={styles.createSearchWrap} style={{ marginTop: '0.5rem' }}>
              <Search size={14} className={styles.createSearchIcon} />
              <input
                className={styles.createSearchInput}
                placeholder="Agregar ingrediente..."
                value={ingSearch}
                onChange={e => { setIngSearch(e.target.value); setShowIngSearch(true); }}
                onFocus={() => setShowIngSearch(true)}
              />
            </div>
            {showIngSearch && ingSearch && (
              <div className={styles.createProductList}>
                {filteredIng.slice(0, 20).map(p => (
                  <div key={p.id} className={styles.createProductItem} onClick={() => addIngredient(p)}>
                    <span className={styles.createProductName}>{p.nombre}</span>
                    <span className={styles.createProductSku}>{p.sku} · Stock: {p.stock}</span>
                  </div>
                ))}
                {filteredIng.length === 0 && <div className={styles.createNoResult}>Sin resultados</div>}
              </div>
            )}
          </div>

          <button className={styles.createSubmitBtn} onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creando Receta...' : 'Crear Receta'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ===========================
// Dashboard Principal
// ===========================
export default function RecipesDashboard() {
  const [selected, setSelected] = useState<Recipe | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const queryClient = useQueryClient();
  const notify = useNotify();

  const { data: recipes = [], isLoading } = useQuery<Recipe[]>({
    queryKey: ['recipes'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/recipes`);
      if (!res.ok) throw new Error('Error al cargar recetas');
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`${API_BASE}/api/recipes/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar');
    },
    onSuccess: () => { notify.success('Receta eliminada'); queryClient.invalidateQueries({ queryKey: ['recipes'] }); },
    onError: (e: Error) => notify.error(e.message),
  });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}><ChefHat size={22} /> Producción &amp; Recetas (BOM)</h1>
          <p className={styles.subtitle}>Control de materias primas y fabricación de productos</p>
        </div>
        <button className={styles.createNewBtn} onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Nueva Receta
        </button>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <Beaker size={20} className={styles.statIcon} />
          <div><p className={styles.statValue}>{recipes.length}</p><p className={styles.statLabel}>Recetas Registradas</p></div>
        </div>
        <div className={styles.statCard}>
          <CheckCircle size={20} className={styles.statIcon} style={{ color: '#10b981' }} />
          <div>
            <p className={styles.statValue}>{recipes.filter(r => r.ingredients.every(i => i.ingredient.stock >= i.quantity)).length}</p>
            <p className={styles.statLabel}>Con Stock Completo</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <AlertTriangle size={20} className={styles.statIcon} style={{ color: '#f59e0b' }} />
          <div>
            <p className={styles.statValue}>{recipes.filter(r => r.ingredients.some(i => i.ingredient.stock < i.quantity)).length}</p>
            <p className={styles.statLabel}>Con Insumos Bajos</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className={styles.loading}>Cargando recetas...</div>
      ) : recipes.length === 0 ? (
        <div className={styles.empty}>
          <ChefHat size={48} className={styles.emptyIcon} />
          <p>No hay recetas registradas</p>
          <button className={styles.createNewBtn} onClick={() => setShowCreate(true)}>
            <Plus size={14} /> Crear primera receta
          </button>
        </div>
      ) : (
        <div className={styles.recipesGrid}>
          {recipes.map(recipe => {
            const canProduce = recipe.ingredients.every(i => i.ingredient.stock >= i.quantity);
            return (
              <div key={recipe.id} className={styles.recipeCard}>
                <div className={styles.recipeCardHeader}>
                  <div>
                    <h3 className={styles.recipeName}>{recipe.name}</h3>
                    <p className={styles.recipeProd}>→ Produce: <strong>{recipe.finalProduct.nombre}</strong></p>
                  </div>
                  {canProduce
                    ? <CheckCircle size={20} className={styles.okIcon} />
                    : <AlertTriangle size={20} className={styles.warnIcon} />}
                </div>
                {recipe.description && <p className={styles.recipeDesc}>{recipe.description}</p>}
                <div className={styles.ingredientsList}>
                  <p className={styles.ingredientsLabel}>Ingredientes:</p>
                  {recipe.ingredients.map(ing => {
                    const sufficient = ing.ingredient.stock >= ing.quantity;
                    return (
                      <div key={ing.id} className={styles.ingredientRow}>
                        <span className={styles.ingName}>{ing.ingredient.nombre}</span>
                        <span className={styles.ingQty} style={{ color: sufficient ? 'var(--text-muted)' : '#ef4444' }}>
                          {ing.quantity} u. (stock: {ing.ingredient.stock})
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className={styles.recipeCardFooter}>
                  <span className={styles.finalStock}>Stock final: {recipe.finalProduct.stock} u.</span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      className={`${styles.produceCardBtn} ${!canProduce ? styles.produceBtnDisabled : ''}`}
                      onClick={() => canProduce && setSelected(recipe)}
                      disabled={!canProduce}
                    >
                      <Play size={14} /> Producir
                    </button>
                    <button
                      className={styles.deleteRecipeBtn}
                      onClick={() => { if (confirm(`¿Eliminar receta "${recipe.name}"?`)) deleteMutation.mutate(recipe.id); }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selected && <ProduceModal recipe={selected} onClose={() => setSelected(null)} />}
      {showCreate && <CreateRecipeModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
