import db from './db.js';

// Dummy Data from useStore.js
const initialProducts = [
  {
    nombre: 'Aceite Vegetal Premium',
    sku: 'SKU-8923',
    precio: 3.50,
    precioVES: 127.75,
    costo: 2.00,
    margen: '42%',
    categoria: 'GENERAL',
    stock: 16,
    stockMin: 20,
    unidad: 'L',
    estado: 'ESTABLE',
    img: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400'
  },
  {
    nombre: 'Pan Artesanal de Masa Madre',
    sku: 'SKU-1044',
    precio: 15.00,
    precioVES: 547.50,
    costo: 8.00,
    margen: '46%',
    categoria: 'PANADERÍA',
    stock: 0,
    stockMin: 10,
    unidad: 'und',
    estado: 'AGOTADO',
    img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=400'
  }
];

const initialClients = [
  {
    nombre: 'Distribuidora Los Alpes',
    rif: 'J-12345678-0',
    email: 'contacto@alpes.com',
    telefono: '+58 412 5551234',
    direccion: 'Av. Principal Local 12, Caracas',
    saldo: 450.00,
    estado: 'PENDIENTE'
  },
  {
    nombre: 'Bodega El Samán',
    rif: 'V-09876543-1',
    email: 'elsaman@gmail.com',
    telefono: '+58 414 9998877',
    direccion: 'Calle Miranda, Maracay',
    saldo: 0.00,
    estado: 'AL DIA'
  }
];

// Seeding logic
try {
  const insertProduct = db.prepare(`
    INSERT OR IGNORE INTO products (nombre, sku, precio, precioVES, costo, margen, categoria, stock, stockMin, unidad, estado, img, variaciones, historial)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]')
  `);
  
  const insertClient = db.prepare(`
    INSERT OR IGNORE INTO clients (nombre, rif, email, telefono, direccion, saldo, estado)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  initialProducts.forEach(p => insertProduct.run(p.nombre, p.sku, p.precio, p.precioVES, p.costo, p.margen, p.categoria, p.stock, p.stockMin, p.unidad, p.estado, p.img));
  initialClients.forEach(c => insertClient.run(c.nombre, c.rif, c.email, c.telefono, c.direccion, c.saldo, c.estado));

  console.log('🌱 Database seeded successfully with initial StockMaster PRO data.');
} catch (err) {
  console.error('❌ Error seeding database:', err);
}
