import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';
import bcrypt from 'bcryptjs';
import os from 'os';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Persistent Database Path Logic ---
const getAppDataPath = () => {
  // Use APPDATA for Windows, or the appropriate folder for Unix-like systems
  const platform = os.platform();
  const appName = 'StockMasterPro';

  if (platform === 'win32') {
    return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), appName);
  } else if (platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', appName);
  } else {
    // Linux/Other
    return path.join(os.homedir(), '.local', 'share', appName);
  }
};

const dbDir = getAppDataPath();

// Ensure the directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
  console.log(`📂 Created persistent database directory at: ${dbDir}`);
}

const dbPath = path.join(dbDir, 'stockmaster.db');
console.log(`💽 Database location: ${dbPath}`);

// Initialize database
const db = new Database(dbPath);

// Create tables with professional schema
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'ADMIN',
    created_at TEXT
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    precio REAL NOT NULL,
    precioVES REAL,
    costo REAL,
    margen TEXT,
    alertaCosto INTEGER DEFAULT 0,
    categoria TEXT,
    stock INTEGER NOT NULL DEFAULT 0,
    stockMin INTEGER NOT NULL DEFAULT 0,
    unidad TEXT,
    presentacion TEXT,
    vencimiento TEXT,
    ubicacion TEXT,
    proveedor TEXT,
    contactoProveedor TEXT,
    iva TEXT,
    estado TEXT,
    img TEXT,
    variaciones TEXT, -- JSON
    historial TEXT    -- JSON
  );

  CREATE TABLE IF NOT EXISTS product_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    tipo TEXT NOT NULL, -- 'ENTRADA', 'SALIDA', 'AJUSTE'
    cantidad INTEGER NOT NULL,
    motivo TEXT,
    referencia_id INTEGER, -- sale_id or purchase_id
    usuario TEXT DEFAULT 'Admin',
    fecha TEXT NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    accion TEXT NOT NULL,
    entidad TEXT,
    detalles TEXT, -- JSON
    fecha TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    rif TEXT UNIQUE,
    email TEXT,
    telefono TEXT,
    direccion TEXT,
    saldo REAL DEFAULT 0,
    estado TEXT,
    totalCompras REAL DEFAULT 0,
    ultimaCompra TEXT
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fecha TEXT NOT NULL,
    cliente_id INTEGER,
    vendedor_id INTEGER,
    total REAL NOT NULL,
    metodoPago TEXT,
    FOREIGN KEY (cliente_id) REFERENCES clients(id),
    FOREIGN KEY (vendedor_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    cantidad INTEGER NOT NULL,
    precio_unitario REAL NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS client_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    fecha TEXT NOT NULL,
    descripcion TEXT,
    monto REAL NOT NULL,
    tipo TEXT, -- 'VENTA', 'PAGO'
    saldo_resultante REAL,
    FOREIGN KEY (client_id) REFERENCES clients(id)
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    rif TEXT UNIQUE,
    email TEXT,
    telefono TEXT,
    direccion TEXT,
    categoria TEXT,
    estado TEXT DEFAULT 'ACTIVO',
    totalSuministrado REAL DEFAULT 0,
    ultimaCompra TEXT
  );

  CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fecha TEXT NOT NULL,
    supplier_id INTEGER NOT NULL,
    total REAL NOT NULL,
    metodoPago TEXT,
    referencia TEXT,
    notas TEXT,
    estado TEXT DEFAULT 'PENDIENTE', -- PENDIENTE, COMPLETADO, CANCELADO
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    cantidad INTEGER NOT NULL,
    costo_unitario REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY (purchase_id) REFERENCES purchases(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS supplier_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER NOT NULL,
    fecha TEXT NOT NULL,
    descripcion TEXT,
    monto REAL NOT NULL,
    tipo TEXT, -- 'COMPRA', 'PAGO', 'AJUSTE'
    saldo_resultante REAL,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS exchange_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tasa REAL NOT NULL,
    fecha TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    exchangeRateMode TEXT DEFAULT 'manual', -- 'auto' or 'manual'
    manualExchangeRate REAL DEFAULT 45.00,
    automaticExchangeRate REAL DEFAULT 45.00,
    notificationsEnabled INTEGER DEFAULT 1, -- 0 or 1
    lastUpdated TEXT
  );

  -- Triggers for automated status updates (StockMaster Pro BI Standard)
  CREATE TRIGGER IF NOT EXISTS trg_product_status_insert AFTER INSERT ON products
  BEGIN
    UPDATE products SET estado = CASE 
      WHEN stock = 0 THEN 'AGOTADO'
      WHEN stock <= stockMin THEN 'BAJO STOCK'
      ELSE 'ESTABLE'
    END WHERE id = NEW.id;
  END;

  CREATE TRIGGER IF NOT EXISTS trg_product_status_update AFTER UPDATE OF stock, stockMin ON products
  BEGIN
    UPDATE products SET estado = CASE 
      WHEN stock = 0 THEN 'AGOTADO'
      WHEN stock <= stockMin THEN 'BAJO STOCK'
      ELSE 'ESTABLE'
    END WHERE id = NEW.id;
  END;

  -- Ensure all existing products have correct status
  UPDATE products SET estado = CASE 
    WHEN stock = 0 THEN 'AGOTADO'
    WHEN stock <= stockMin THEN 'BAJO STOCK'
    ELSE 'ESTABLE'
  END WHERE estado IS NULL OR estado = '';

  -- =====================================================
  -- INDEXES FOR PERFORMANCE OPTIMIZATION
  -- =====================================================
  
  -- Products indexes
  CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
  CREATE INDEX IF NOT EXISTS idx_products_categoria ON products(categoria);
  CREATE INDEX IF NOT EXISTS idx_products_estado ON products(estado);
  CREATE INDEX IF NOT EXISTS idx_products_nombre ON products(nombre);
  CREATE INDEX IF NOT EXISTS idx_products_proveedor ON products(proveedor);
  
  -- Sales indexes
  CREATE INDEX IF NOT EXISTS idx_sales_fecha ON sales(fecha);
  CREATE INDEX IF NOT EXISTS idx_sales_cliente_id ON sales(cliente_id);
  
  -- Client transactions indexes
  CREATE INDEX IF NOT EXISTS idx_client_transactions_client_id ON client_transactions(client_id);
  CREATE INDEX IF NOT EXISTS idx_client_transactions_fecha ON client_transactions(fecha);
  
  -- Purchases indexes
  CREATE INDEX IF NOT EXISTS idx_purchases_fecha ON purchases(fecha);
  CREATE INDEX IF NOT EXISTS idx_purchases_supplier_id ON purchases(supplier_id);
  CREATE INDEX IF NOT EXISTS idx_purchases_estado ON purchases(estado);
  
  -- Purchase items indexes
  CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase_id ON purchase_items(purchase_id);
  CREATE INDEX IF NOT EXISTS idx_purchase_items_product_id ON purchase_items(product_id);
  
  -- Supplier transactions indexes
  CREATE INDEX IF NOT EXISTS idx_supplier_transactions_supplier_id ON supplier_transactions(supplier_id);
  CREATE INDEX IF NOT EXISTS idx_supplier_transactions_fecha ON supplier_transactions(fecha);
  
  -- Product movements indexes
  CREATE INDEX IF NOT EXISTS idx_product_movements_product_id ON product_movements(product_id);
  CREATE INDEX IF NOT EXISTS idx_product_movements_fecha ON product_movements(fecha);
  CREATE INDEX IF NOT EXISTS idx_product_movements_tipo ON product_movements(tipo);
  
  -- Audit log indexes
  CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id);
  CREATE INDEX IF NOT EXISTS idx_audit_log_fecha ON audit_log(fecha);
  
  -- Clients indexes
  CREATE INDEX IF NOT EXISTS idx_clients_nombre ON clients(nombre);
  CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
  
  -- Suppliers indexes
  CREATE INDEX IF NOT EXISTS idx_suppliers_nombre ON suppliers(nombre);
  CREATE INDEX IF NOT EXISTS idx_suppliers_rif ON suppliers(rif);
`);

// --- Seed Initial Admin User if empty ---
const usersCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
if (usersCount.count === 0) {
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync('admin123', salt);
  
  db.prepare(`
    INSERT INTO users (nombre, email, password, role, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run('Admin StockMaster', 'admin@stockmaster.com', hashedPassword, 'ADMIN', new Date().toISOString());
  
  console.log('👤 Seeded initial admin user (admin@stockmaster.com / admin123).');
}

// --- Seed Initial Suppliers if empty ---
const suppliersCount = db.prepare('SELECT COUNT(*) as count FROM suppliers').get();
if (suppliersCount.count === 0) {
  const seedSuppliers = [
    { nombre: 'Distribuidora Alimentos Polar', rif: 'J-000413123', email: 'ventas@polar.com', telefono: '0212-2023311', direccion: 'Av. Los Cortijos, Caracas', categoria: 'ALIMENTOS' },
    { nombre: 'Cervecería Regional', rif: 'J-000413444', email: 'contacto@regional.com.ve', telefono: '0261-7303022', direccion: 'Maracaibo, Edo. Zulia', categoria: 'BEBIDAS' },
    { nombre: 'Nestlé Venezuela', rif: 'J-000123777', email: 'pedidos@nestle.com', telefono: '0212-2738111', direccion: 'Palo Verde, Caracas', categoria: 'ALIMENTOS' }
  ];

  const insert = db.prepare(`
    INSERT INTO suppliers (nombre, rif, email, telefono, direccion, categoria)
    VALUES (@nombre, @rif, @email, @telefono, @direccion, @categoria)
  `);

  for (const supplier of seedSuppliers) {
    insert.run(supplier);
  }
  console.log('🌱 Seeded initial suppliers.');
}

// --- Seed Default Settings if empty ---
const settingsCount = db.prepare('SELECT COUNT(*) as count FROM settings').get();
if (settingsCount.count === 0) {
  db.prepare(`
    INSERT INTO settings (id, exchangeRateMode, manualExchangeRate, automaticExchangeRate, notificationsEnabled, lastUpdated)
    VALUES (1, 'manual', 45.00, 45.00, 1, ?)
  `).run(new Date().toISOString());
  console.log('⚙️ Seeded default system settings.');
}

console.log('✅ SQLite Database initialized successfully.');

// --- 💉 Sample Data Injection (Verification) ---
try {
  // Update Product #1 with a Supplier name
  db.prepare("UPDATE products SET proveedor = 'Alimentos Polar', contactoProveedor = '+58 412-5550100' WHERE id = 1").run();
  
  // Ensure we have at least one transaction for client #1 if it exists
  const client = db.prepare('SELECT id FROM clients LIMIT 1').get();
  if (client) {
    db.prepare(`
      INSERT OR IGNORE INTO client_transactions (client_id, fecha, descripcion, monto, tipo)
      VALUES (?, ?, 'Saldo Inicial - Apertura de Cuenta', 0, 'SISTEMA'),
             (?, ?, 'Factura de Venta #001', 120.50, 'VENTA'),
             (?, ?, 'Pago de Factura - Transferencia', -50.00, 'PAGO')
    `).run(client.id, new Date().toISOString().split('T')[0], client.id, new Date().toISOString().split('T')[0], client.id, new Date().toISOString().split('T')[0]);
  }

  // Ensure we have at least one movement for product #1
  const product = db.prepare('SELECT id FROM products LIMIT 1').get();
  if (product) {
    db.prepare(`
      INSERT OR IGNORE INTO product_movements (product_id, tipo, cantidad, motivo, fecha)
      VALUES (?, 'ENTRADA', 100, 'Inventario Inicial', ?),
             (?, 'SALIDA', 5, 'Venta Demo', ?)
    `).run(product.id, new Date().toISOString().split('T')[0], product.id, new Date().toISOString().split('T')[0]);
  }

  // Inject sample Supplier Purchases and Items for Supplier #1
  const supplier = db.prepare('SELECT id FROM suppliers LIMIT 1').get();
  if (supplier && product) {
    // Check if purchase #1 exists
    const purchaseExists = db.prepare('SELECT id FROM purchases WHERE id = 1').get();
    if (!purchaseExists) {
      db.prepare(`
        INSERT INTO purchases (id, fecha, supplier_id, total, metodoPago, estado)
        VALUES (1, ?, ?, 250.00, 'TRANSFERENCIA', 'COMPLETADO')
      `).run(new Date().toISOString().split('T')[0], supplier.id);

      db.prepare(`
        INSERT INTO purchase_items (purchase_id, product_id, cantidad, costo_unitario, subtotal)
        VALUES (1, ?, 125, 2.00, 250.00)
      `).run(product.id);
    }
  }
} catch (e) {
  console.warn('Sample data injection skipped or failed:', e.message);
}

export default db;
