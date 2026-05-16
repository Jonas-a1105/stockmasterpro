const Database = require('better-sqlite3');
const path = require('path');

const dbPath = 'C:/Users/Usuario/AppData/Roaming/StockMasterPro/stockmaster.db';
console.log(`🔌 Connecting to production database at: ${dbPath}`);
const db = new Database(dbPath);

const NUM_CLIENTS = 1020;
const NUM_SUPPLIERS = 1020;
const NUM_PRODUCTS = 1050;

function generateData() {
  console.log('📊 Generating mock data for 1000+ records...');
  
  // 1. Clients
  const clients = [];
  const clientNames = ['Comercializadora', 'Inversiones', 'Distribuidora', 'Empresa', 'Corporación', 'Alimentos', 'Suministros', 'Servicios', 'Agropecuaria', 'Farmacia'];
  const cities = ['Caracas', 'Valencia', 'Maracaibo', 'Barquisimeto', 'Maracay', 'San Cristóbal', 'Puerto La Cruz', 'Maturín', 'Ciudad Guayana', 'Mérida'];

  for (let i = 1; i <= NUM_CLIENTS; i++) {
    const namePrefix = clientNames[i % clientNames.length];
    const city = cities[i % cities.length];
    clients.push({
      nombre: `${namePrefix} Horizonte ${i} C.A.`,
      rif: `J-800${String(i).padStart(5, '0')}-0`,
      email: `contacto_${i}@${namePrefix.toLowerCase()}.com.ve`,
      telefono: `0414-${String(i).padStart(7, '1')}`,
      direccion: `Av. Bolívar, Local ${i}, ${city}`,
      saldo: (i % 5 === 0) ? (i * 2.5) : 0,
      limite_credito: (i % 3 === 0) ? 500 : 0,
      dias_credito: (i % 3 === 0) ? 15 : 0,
      estado: 'ACTIVO',
      created_at: new Date().toISOString(),
      totalCompras: (i * 15.5),
      ultimaCompra: new Date().toISOString(),
      tipoIdentificacion: 'RIF',
      loyalty_points: i * 10,
      loyalty_total: i * 5.0
    });
  }

  // 2. Suppliers
  const suppliers = [];
  const suppCategories = ['ALIMENTOS', 'BEBIDAS', 'LIMPIEZA', 'FARMACIA', 'FERRETERÍA', 'ELECTRÓNICA', 'TEXTIL', 'OTROS'];
  
  for (let i = 1; i <= NUM_SUPPLIERS; i++) {
    const cat = suppCategories[i % suppCategories.length];
    const city = cities[i % cities.length];
    suppliers.push({
      nombre: `Mayorista y Suministros Globales #${i} S.A.`,
      rif: `J-900${String(i).padStart(5, '0')}-0`,
      email: `ventas_${i}@proveedor${i}.com`,
      telefono: `0212-${String(i).padStart(7, '2')}`,
      direccion: `Zona Industrial ${city}, Galpón ${i}`,
      categoria: cat,
      saldo: 0,
      dias_credito: (i % 2 === 0) ? 30 : 0,
      estado: 'ACTIVO',
      created_at: new Date().toISOString(),
      totalSuministrado: (i * 120.0),
      ultimaCompra: new Date().toISOString(),
      tipoIdentificacion: 'RIF'
    });
  }

  // 3. Products
  const products = [];
  const prodCategories = ['ALIMENTOS', 'BEBIDAS', 'PANADERÍA', 'LIMPIEZA', 'FARMACIA', 'ELECTRÓNICA', 'GENERAL'];
  const units = ['und', 'kg', 'L', 'caja', 'paq'];
  const images = [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400',
    'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&q=80&w=400',
    'https://images.unsplash.com/photo-1558441718-c513e9a7e174?auto=format&fit=crop&q=80&w=400',
    'https://images.unsplash.com/photo-1526470608268-f674ce90ebd4?auto=format&fit=crop&q=80&w=400',
    'https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&q=80&w=400'
  ];

  for (let i = 1; i <= NUM_PRODUCTS; i++) {
    const cat = prodCategories[i % prodCategories.length];
    const unit = units[i % units.length];
    const img = images[i % images.length];
    const price = (Math.random() * 50 + 2).toFixed(2);
    const cost = (price * 0.6).toFixed(2);
    const priceVES = (price * 45.0).toFixed(2);
    const stock = Math.floor(Math.random() * 400 + 10);
    const stockMin = Math.floor(Math.random() * 20 + 5);

    products.push({
      nombre: `Producto Estándar de Alta Calidad #${i} (${unit})`,
      sku: `PRD-BIG-${String(i).padStart(4, '0')}`,
      precio: parseFloat(price),
      precioVES: parseFloat(priceVES),
      costo: parseFloat(cost),
      margen: '40%',
      alertaCosto: 0,
      categoria: cat,
      stock: stock,
      stockMin: stockMin,
      unidad: unit,
      presentacion: `Caja/Paquete de ${i % 12 + 1} unidades`,
      vencimiento: '2027-12-31',
      ubicacion: `Pasillo ${i % 10 + 1}, Estante ${i % 5 + 1}`,
      proveedor: `Mayorista #${i % 20 + 1}`,
      contactoProveedor: '0414-0000000',
      iva: '16%',
      estado: 'EN STOCK',
      img: img,
      variaciones: '[]',
      historial: '[]',
      cantidadMayoreo: 6,
      descripcionLarga: `Descripción detallada para el producto estándar #${i}. Ideal para ventas al mayor y detal.`,
      marca: `Marca Premium ${i % 8 + 1}`,
      margenMayoreo: 12.5,
      margenSeguridad: 5,
      precioMayoreo: parseFloat((price * 0.85).toFixed(2)),
      precioMinimo: parseFloat((cost * 1.1).toFixed(2)),
      puntoReorden: stockMin + 10,
      subcategoria: `Subcat ${cat}`,
      notifiedLowStock: 0
    });
  }

  return { clients, suppliers, products };
}

function runSeeding() {
  const { clients, suppliers, products } = generateData();

  console.log('🚀 Starting fast batch insertions...');

  const insertClient = db.prepare(`
    INSERT INTO clients (nombre, rif, email, telefono, direccion, saldo, limite_credito, dias_credito, estado, created_at, totalCompras, ultimaCompra, tipoIdentificacion, loyalty_points, loyalty_total)
    VALUES (@nombre, @rif, @email, @telefono, @direccion, @saldo, @limite_credito, @dias_credito, @estado, @created_at, @totalCompras, @ultimaCompra, @tipoIdentificacion, @loyalty_points, @loyalty_total)
  `);

  const insertSupplier = db.prepare(`
    INSERT INTO suppliers (nombre, rif, email, telefono, direccion, categoria, saldo, dias_credito, estado, created_at, totalSuministrado, ultimaCompra, tipoIdentificacion)
    VALUES (@nombre, @rif, @email, @telefono, @direccion, @categoria, @saldo, @dias_credito, @estado, @created_at, @totalSuministrado, @ultimaCompra, @tipoIdentificacion)
  `);

  const insertProduct = db.prepare(`
    INSERT INTO products (nombre, sku, precio, precioVES, costo, margen, alertaCosto, categoria, stock, stockMin, unidad, presentacion, vencimiento, ubicacion, proveedor, contactoProveedor, iva, estado, img, variaciones, historial, cantidadMayoreo, descripcionLarga, marca, margenMayoreo, margenSeguridad, precioMayoreo, precioMinimo, puntoReorden, subcategoria, notifiedLowStock)
    VALUES (@nombre, @sku, @precio, @precioVES, @costo, @margen, @alertaCosto, @categoria, @stock, @stockMin, @unidad, @presentacion, @vencimiento, @ubicacion, @proveedor, @contactoProveedor, @iva, @estado, @img, @variaciones, @historial, @cantidadMayoreo, @descripcionLarga, @marca, @margenMayoreo, @margenSeguridad, @precioMayoreo, @precioMinimo, @puntoReorden, @subcategoria, @notifiedLowStock)
  `);

  const insertClientsTx = db.transaction((list) => {
    let count = 0;
    for (const item of list) {
      try {
        insertClient.run(item);
        count++;
      } catch (err) {
        // Skip duplicate RIF if any
      }
    }
    return count;
  });

  const insertSuppliersTx = db.transaction((list) => {
    let count = 0;
    for (const item of list) {
      try {
        insertSupplier.run(item);
        count++;
      } catch (err) {
        // Skip duplicate RIF if any
      }
    }
    return count;
  });

  const insertProductsTx = db.transaction((list) => {
    let count = 0;
    for (const item of list) {
      try {
        insertProduct.run(item);
        count++;
      } catch (err) {
        // Skip duplicate SKU if any
      }
    }
    return count;
  });

  const beforeClients = db.prepare('SELECT count(*) as c FROM clients').get().c;
  const beforeSuppliers = db.prepare('SELECT count(*) as c FROM suppliers').get().c;
  const beforeProducts = db.prepare('SELECT count(*) as c FROM products').get().c;

  console.log(`Counts before insertion: Clients=${beforeClients}, Suppliers=${beforeSuppliers}, Products=${beforeProducts}`);

  const cAdded = insertClientsTx(clients);
  const sAdded = insertSuppliersTx(suppliers);
  const pAdded = insertProductsTx(products);

  const afterClients = db.prepare('SELECT count(*) as c FROM clients').get().c;
  const afterSuppliers = db.prepare('SELECT count(*) as c FROM suppliers').get().c;
  const afterProducts = db.prepare('SELECT count(*) as c FROM products').get().c;

  console.log(`\n🎉 Seeding completed successfully!`);
  console.log(`📈 New Total Counts:`);
  console.log(`   👥 Clients: ${afterClients} (+${cAdded} added)`);
  console.log(`   🏢 Suppliers: ${afterSuppliers} (+${sAdded} added)`);
  console.log(`   📦 Products: ${afterProducts} (+${pAdded} added)`);
}

try {
  runSeeding();
} catch (error) {
  console.error('Error during seeding:', error);
} finally {
  db.close();
}
