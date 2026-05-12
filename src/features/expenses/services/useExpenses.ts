import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';
import { Expense } from '@/store/types';

const fetchExpenses = async () => {
  const res = await authFetch(`${API_BASE}/api/expenses`);
  if (!res.ok) throw new Error('Error al cargar gastos');
  return res.json();
};

const createExpense = async (expenseData: Partial<Expense>) => {
  const res = await authFetch(`${API_BASE}/api/expenses`, {
    method: 'POST',
    body: expenseData,
  });
  if (!res.ok) throw new Error('Error al registrar gasto');
  return res.json();
};

const deleteExpense = async (id: number) => {
  const res = await authFetch(`${API_BASE}/api/expenses/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Error al eliminar gasto');
  return res.json();
};

export const useExpensesQuery = () => {
  return useQuery({
    queryKey: ['expenses'],
    queryFn: fetchExpenses,
  });
};

export const useCreateExpenseMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-report'] });
    },
  });
};

export const useDeleteExpenseMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-report'] });
    },
  });
};
