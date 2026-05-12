export interface CartItem {
  id: number;
  nombre: string;
  precio: number;
  cantidad: number;
  sku?: string;
  img?: string;
  iva?: string;
  precioMayoreo?: number;
  cantidadMayoreo?: number;
}

export interface Client {
  id: number;
  nombre: string;
  rif: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  limiteCredito?: number;
  diasCredito?: number;
}

export interface User {
  id: number;
  nombre: string;
  email: string;
  username?: string;
  rol?: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning' | 'alert';
  read: boolean;
  time: string;
  timestamp: Date;
}

export interface SystemSettings {
  exchangeRateMode: 'manual' | 'auto';
  manualExchangeRate: number;
  automaticExchangeRate: number;
  notificationsEnabled: boolean;
  theme: 'dark' | 'light';
  inventoryLayout: 'bento' | 'grid' | 'list';
  taxRate: number;
  businessName: string;
  businessId: string;
  businessAddress: string;
  businessPhone: string;
  businessEmail: string;
  businessLogo: string;
  ticketMessage: string;
  ticketFooter: string;
  showLogoOnTicket: boolean;
  showUSDOnTicket: boolean;
  lastUpdated: string | null;
}

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'relaunching'
  | 'error'
  | 'up-to-date';

export interface UpdateState {
  status: UpdateStatus;
  manifest: unknown;
  progress: number;
  speed: number;
  downloaded: number;
  total: number;
  error: string | null;
}

export interface CashSession {
  id: number;
  userId: number;
  openedAt: string;
  closedAt?: string;
  initialAmount: number;
  finalAmount?: number;
  expectedAmount?: number;
  difference?: number;
  notes?: string;
  status: 'open' | 'closed';
  movements?: CashMovement[];
}

export interface CashMovement {
  id: number;
  sessionId: number;
  type: 'IN' | 'OUT';
  amount: number;
  description: string;
  createdAt: string;
}

export interface ModalState {
  isOpen: boolean;
  mode?: 'create' | 'edit' | 'view';
  product?: Product | null;
  client?: Client | null;
  supplier?: Supplier | null;
  expense?: Expense | null;
  session?: CashSession | null;
}

export interface Product {
  id: number;
  nombre: string;
  sku: string;
  categoria: string;
  subcategoria?: string;
  marca?: string;
  descripcionLarga?: string;
  precio: number;
  costo?: number;
  stock: number;
  stockMin?: number;
  puntoReorden?: number;
  unidad: string;
  img?: string;
  vencimiento?: string | null;
  ubicacion?: string;
  proveedor?: string;
  iva: string;
  precioMinimo?: number;
  margenSeguridad?: number;
  precioMayoreo?: number;
  cantidadMayoreo?: number;
  margenMayoreo?: number;
}

export interface Supplier {
  id: number;
  nombre: string;
  rif: string;
  tipoIdentificacion: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  diasCredito?: number;
}

export interface Expense {
  id?: number;
  descripcion: string;
  monto: number;
  categoria: string;
  fecha: string;
  metodoPago: string;
  notas?: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  token?: string;
  error?: string;
}
