import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';

interface AuditData {
  usuario: string;
  notes?: string;
  blindAudit?: boolean;
}

interface AddItemData {
  auditId: number;
  productId: number;
  stockFisico: number;
}

const startAudit = async (data: AuditData) => {
  const res = await authFetch(`${API_BASE}/api/inventory-audit/start`, {
    method: 'POST',
    body: data,
  });
  if (!res.ok) throw new Error('Error al iniciar auditoría');
  return res.json();
};

const fetchActiveAudit = async () => {
  const res = await authFetch(`${API_BASE}/api/inventory-audit/active`);
  if (!res.ok) throw new Error('Error al obtener auditoría activa');
  return res.json();
};

const addItemToAudit = async ({ auditId, productId, stockFisico }: AddItemData) => {
  const res = await authFetch(`${API_BASE}/api/inventory-audit/${auditId}/item`, {
    method: 'POST',
    body: { productId, stockFisico },
  });
  if (!res.ok) throw new Error('Error al agregar ítem a auditoría');
  return res.json();
};

const finishAudit = async (id: number) => {
  const res = await authFetch(`${API_BASE}/api/inventory-audit/${id}/finish`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Error al finalizar auditoría');
  return res.json();
};

const fetchAuditHistory = async () => {
  const res = await authFetch(`${API_BASE}/api/inventory-audit/history`);
  if (!res.ok) throw new Error('Error al cargar historial de auditorías');
  return res.json();
};

export const useStartAuditMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startAudit,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['inventory-audit', 'active'] }),
  });
};

export const useActiveAuditQuery = () => {
  return useQuery({
    queryKey: ['inventory-audit', 'active'],
    queryFn: fetchActiveAudit,
  });
};

export const useAddItemToAuditMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addItemToAudit,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['inventory-audit', 'active'] }),
  });
};

export const useFinishAuditMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: finishAudit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-audit'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['kardex'] });
    },
  });
};

export const useAuditHistoryQuery = () => {
  return useQuery({
    queryKey: ['inventory-audit', 'history'],
    queryFn: fetchAuditHistory,
  });
};

const fetchTimeMachine = async (targetDate: string) => {
  const res = await authFetch(`${API_BASE}/api/inventory-audit/time-machine?targetDate=${encodeURIComponent(targetDate)}`);
  if (!res.ok) throw new Error('Error al reconstruir inventario en el tiempo');
  return res.json();
};

export const useTimeMachineQuery = (targetDate: string, enabled = false) => {
  return useQuery({
    queryKey: ['inventory-audit', 'time-machine', targetDate],
    queryFn: () => fetchTimeMachine(targetDate),
    enabled: enabled && !!targetDate,
  });
};
