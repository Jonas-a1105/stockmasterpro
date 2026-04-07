import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import db from './db.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// --- Middleware Debug ---
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// 🏥 Health Check
app.get('/api/health', (req, res) => res.json({ status: 'ok', routes: ['purchases', 'products', 'clients', 'settings', 'auth', 'movements'] }));

// --- Utility Helpers ---
const logAudit = (userId, accion, entidad, detalles) => {
  try {
    db.prepare(`
      INSERT INTO audit_log (user_id, accion, entidad, detalles, fecha)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, accion, entidad, JSON.stringify(detalles), new Date().toISOString().split('T')[0]);
  } catch (err) {
    console.error('❌ Audit Log Error:', err.message);
  }
};

const logMovement = (productId, tipo, cantidad, motivo, referenciaId) => {
  try {
    db.prepare(`
      INSERT INTO product_movements (product_id, tipo, cantidad, motivo, referencia_id, fecha)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(productId, tipo, cantidad, motivo, referenciaId, new Date().toISOString().split('T')[0]);
  } catch (err) {
    console.error('❌ Movement Log Error:', err.message);
  }
};

// 🔐 Authentication
app.post('/api/auth/register', (req, res) => {
  const { nombre, email, password, role } = req.body;
  try {
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password, salt);

    const info = db.prepare(`
      INSERT INTO users (nombre, email, password, role, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(nombre, email, hashedPassword, role || 'ADMIN', new Date().toISOString().split('T')[0]);

    logAudit(info.lastInsertRowid, 'REGISTRO', 'USUARIO', { email, nombre });
    res.json({ success: true, id: info.lastInsertRowid });
  } catch (err) {
    res.status(400).json({ success: false, error: 'El correo ya está registrado o datos inválidos' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Usuario no encontrado' });
    }

    const validPassword = bcrypt.compareSync(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ success: false, error: 'Contraseña incorrecta' });
    }

    const { password: _, ...userWithoutPassword } = user;
    logAudit(user.id, 'LOGIN', 'SESION', { email });
    res.json({ success: true, user: userWithoutPassword });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ⚙️ System Settings
app.get('/api/settings/fetch-rate', async (req, res) => {
  console.log('📡 Fetching exchange rate via proxy...');

  // Lista de proveedores en orden de prioridad
  const providers = [
    {
      name: 'DolarApi (Oficial)',
      url: 'https://ve.dolarapi.com/v1/dolares/oficial',
      parse: (data) => data?.promedio || data?.venta
    },
    {
      name: 'DolarApi (Paralelo)',
      url: 'https://ve.dolarapi.com/v1/dolares/paralelo',
      parse: (data) => data?.promedio || data?.venta
    }
  ];

  for (const provider of providers) {
    try {
      console.log(`🔍 Trying provider: ${provider.name}...`);
      const response = await fetch(provider.url, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(5000)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const rawRate = provider.parse(data);

      // Sanitizar tasa (manejar comas como decimales si vienen como string)
      const rate = typeof rawRate === 'string'
        ? Number(rawRate.replace(',', '.'))
        : Number(rawRate);

      if (rate && !isNaN(rate)) {
        console.log(`✅ Rate successfully fetched for ${provider.name}: ${rate}`);
        return res.json({ success: true, rate: rate, provider: provider.name });
      }
    } catch (err) {
      console.warn(`⚠️ Failed provider ${provider.name}: ${err.message}`);
    }
  }

  res.status(503).json({
    success: false,
    error: 'No se pudo obtener la tasa de ningún proveedor en este momento.'
  });
});

app.get('/api/settings', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    if (settings) {
      settings.notificationsEnabled = !!settings.notificationsEnabled;
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/settings', (req, res) => {
  const { exchangeRateMode, manualExchangeRate, automaticExchangeRate, notificationsEnabled } = req.body;

  console.log('📥 Recepcíon de Ajustes:', { exchangeRateMode, manualExchangeRate, automaticExchangeRate, notificationsEnabled });

  if (!exchangeRateMode) {
    return res.status(400).json({ error: 'Falta exchangeRateMode' });
  }

  try {
    const runTransaction = db.transaction(() => {
      // 1. Update Settings
      const result = db.prepare(`
        UPDATE settings 
        SET exchangeRateMode = ?, 
            manualExchangeRate = ?, 
            automaticExchangeRate = ?,
            notificationsEnabled = ?,
            lastUpdated = ?
        WHERE id = 1
      `).run(
        exchangeRateMode,
        Number(manualExchangeRate) || 0,
        Number(automaticExchangeRate) || 0,
        notificationsEnabled ? 1 : 0,
        new Date().toISOString()
      );

      console.log('✅ Resultado DB Settings:', result);

      // 2. Mass Update of all Product Prices in VES
      const currentRate = exchangeRateMode === 'auto' ? Number(automaticExchangeRate) : Number(manualExchangeRate);

      if (currentRate && currentRate > 0) {
        const prodResult = db.prepare('UPDATE products SET precioVES = precio * ?').run(currentRate);
        console.log(`✅ Precios actualizados masivamente (${prodResult.changes} productos) con tasa: ${currentRate}`);
      } else {
        console.warn('⚠️ Tasa de cambio inválida o cero, omitiendo actualización de productos.');
      }

      return true;
    });

    runTransaction();
    res.json({ success: true });
  } catch (err) {
    console.error('❌ CRITICAL Settings Update Error:', err);
    res.status(500).json({ error: 'Error del servidor: ' + err.message });
  }
});

// 📦 Purchases (Stock Supply Orders) - MOVED UP
app.get('/api/purchases', (req, res) => {
  console.log('Matched GET /api/purchases');
  try {
    const orders = db.prepare(`
      SELECT p.*, s.nombre AS supplierNombre
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      ORDER BY p.id DESC
    `).all();

    const getItems = db.prepare(`
      SELECT pi.*, pr.nombre AS productNombre, pr.sku
      FROM purchase_items pi
      LEFT JOIN products pr ON pi.product_id = pr.id
      WHERE pi.purchase_id = ?
    `);

    const rendered = orders.map(order => ({
      ...order,
      items: getItems.all(order.id)
    }));

    res.json(rendered);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/purchases/supplier/:id', (req, res) => {
  const { id } = req.params;
  console.log(`Matched GET /api/purchases/supplier/${id}`);
  try {
    const orders = db.prepare(`
      SELECT p.*, s.nombre AS supplierNombre
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.supplier_id = ?
      ORDER BY p.id DESC
    `).all(id);

    const getItems = db.prepare(`
      SELECT pi.*, pr.nombre AS productNombre, pr.sku
      FROM purchase_items pi
      LEFT JOIN products pr ON pi.product_id = pr.id
      WHERE pi.purchase_id = ?
    `);

    const rendered = orders.map(order => ({
      ...order,
      items: getItems.all(order.id)
    }));

    res.json(rendered);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/purchases', (req, res) => {
  const { supplierId, items, total, metodoPago, referencia, notas } = req.body;
  console.log('Matched POST /api/purchases', { supplierId, itemsCount: items?.length, total });
  const fecha = new Date().toISOString().split('T')[0];

  try {
    const runTransaction = db.transaction(() => {
      console.log('--- Starting Purchase Transaction ---');
      const purchaseInfo = db.prepare(`
        INSERT INTO purchases (fecha, supplier_id, total, metodoPago, referencia, notas, estado)
        VALUES (?, ?, ?, ?, ?, ?, 'COMPLETADO')
      `).run(fecha, supplierId, total, metodoPago, referencia, notas);

      const purchaseId = purchaseInfo.lastInsertRowid;
      console.log(`Created purchase ID: ${purchaseId}`);

      for (const item of items) {
        console.log(`Updating product stock: ID=${item.id}, Qty=+${item.cantidad}`);
        db.prepare(`
          INSERT INTO purchase_items (purchase_id, product_id, cantidad, costo_unitario, subtotal)
          VALUES (?, ?, ?, ?, ?)
        `).run(purchaseId, item.id, item.cantidad, item.costo, item.cantidad * item.costo);

        db.prepare('UPDATE products SET stock = stock + ?, costo = ? WHERE id = ?')
          .run(item.cantidad, item.costo, item.id);
      }

      console.log(`Updating supplier totals: ID=${supplierId}, Total=${total}`);
      db.prepare('UPDATE suppliers SET totalSuministrado = totalSuministrado + ?, ultimaCompra = ? WHERE id = ?')
        .run(total, fecha, supplierId);

      db.prepare(`
        INSERT INTO supplier_transactions (supplier_id, fecha, descripcion, monto, tipo)
        VALUES (?, ?, ?, ?, 'COMPRA')
      `).run(supplierId, fecha, `Orden de Compra #${purchaseId}`, total);

      // Log Movements
      for (const item of items) {
        logMovement(item.id, 'ENTRADA', item.cantidad, `Compra #${purchaseId}`, purchaseId);
      }

      logAudit(null, 'COMPRA', 'INVENTARIO', { purchaseId, total, itemsCount: items.length });

      console.log('--- Purchase Transaction Successful ---');
      return purchaseId;
    });

    const resultId = runTransaction();
    res.json({ success: true, id: resultId });
  } catch (err) {
    console.error('❌ CRITICAL Purchase Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});


// --- API Endpoints ---

// 📦 Products - Specific actions first
app.post('/api/products/adjust', (req, res) => {
  console.log('✅ Matched POST /api/products/adjust');
  const { productId, tipo, cantidad, motivo } = req.body;
  if (!productId || !tipo || cantidad === undefined) {
    return res.status(400).json({ error: 'Datos incompletos' });
  }
  try {
    const runTransaction = db.transaction(() => {
      const adjustVal = tipo === 'ENTRADA' ? cantidad : -cantidad;
      db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(adjustVal, productId);
      logMovement(productId, tipo, cantidad, motivo, null);
      logAudit(null, 'AJUSTE_STOCK', 'PRODUCTO', { id: productId, tipo, cantidad, motivo });
      return true;
    });
    runTransaction();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 📋 Products - Basic CRUD
app.get('/api/products', (req, res) => {
  console.log('✅ Matched GET /api/products');
  try {
    const products = db.prepare('SELECT * FROM products').all();
    const parsed = products.map(p => {
      // Sincronización proactiva de estado si es NULL
      let finalEstado = p.estado;
      if (!finalEstado) {
        if (p.stock === 0) finalEstado = 'AGOTADO';
        else if (p.stock <= p.stockMin) finalEstado = 'BAJO STOCK';
        else finalEstado = 'ESTABLE';
      }

      return {
        ...p,
        estado: finalEstado,
        variaciones: (p.variaciones && p.variaciones !== "") ? JSON.parse(p.variaciones) : [],
        historial: (p.historial && p.historial !== "") ? JSON.parse(p.historial) : []
      };
    });
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', (req, res) => {
  const {
    nombre, codigo: sku, categoria, cantidad: stock, unidad,
    costoUnitario: costo, porcentaje: margen, precioVenta: precio,
    stockMin, ubicacion, vencimiento, presentacion, proveedor,
    contactoProveedor, iva, img
  } = req.body;

  try {
    // Get current rate from DB to avoid hardcoded constants
    const settings = db.prepare('SELECT exchangeRateMode, manualExchangeRate, automaticExchangeRate FROM settings WHERE id = 1').get();
    const currentRate = settings.exchangeRateMode === 'auto' ? settings.automaticExchangeRate : settings.manualExchangeRate;

    // Calcular estado inicial
    const initialStock = stock || 0;
    const initialStockMin = stockMin || 0;
    const calculatedEstado = initialStock === 0 ? 'AGOTADO' : initialStock <= initialStockMin ? 'BAJO STOCK' : 'ESTABLE';

    const info = db.prepare(`
      INSERT INTO products (
        nombre, sku, categoria, stock, unidad, costo, margen, precio,
        stockMin, ubicacion, vencimiento, presentacion, proveedor,
        contactoProveedor, iva, img, precioVES, estado
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      nombre, sku, categoria, initialStock, unidad, costo || 0, margen || 0, precio || 0,
      initialStockMin, ubicacion, vencimiento, presentacion, proveedor,
      contactoProveedor, iva, img || 'https://images.unsplash.com/photo-1586769852044-692d6e3703f0?q=80&w=200&auto=format&fit=crop',
      (precio || 0) * currentRate,
      calculatedEstado
    );
    res.json({ id: info.lastInsertRowid, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const {
    nombre, codigo: sku, categoria, cantidad: stock, unidad,
    costoUnitario: costo, porcentaje: margen, precioVenta: precio,
    stockMin, ubicacion, vencimiento, presentacion, proveedor,
    contactoProveedor, iva, img
  } = req.body;

  try {
    // Get current rate from DB
    const settings = db.prepare('SELECT exchangeRateMode, manualExchangeRate, automaticExchangeRate FROM settings WHERE id = 1').get();
    const currentRate = settings.exchangeRateMode === 'auto' ? settings.automaticExchangeRate : settings.manualExchangeRate;

    // Calcular estado actualizado
    const currentStock = stock || 0;
    const currentStockMin = stockMin || 0;
    const calculatedEstado = currentStock === 0 ? 'AGOTADO' : currentStock <= currentStockMin ? 'BAJO STOCK' : 'ESTABLE';

    db.prepare(`
      UPDATE products 
      SET nombre = ?, sku = ?, categoria = ?, stock = ?, unidad = ?, 
          costo = ?, margen = ?, precio = ?, stockMin = ?, ubicacion = ?, 
          vencimiento = ?, presentacion = ?, proveedor = ?, 
          contactoProveedor = ?, iva = ?, img = ?, precioVES = ?, estado = ?
      WHERE id = ?
    `).run(
      nombre, sku, categoria, currentStock, unidad, costo || 0, margen || 0, precio || 0,
      currentStockMin, ubicacion, vencimiento, presentacion, proveedor,
      contactoProveedor, iva, img, (precio || 0) * currentRate, calculatedEstado, id
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  try {
    const product = db.prepare('SELECT nombre FROM products WHERE id = ?').get(id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    logAudit(null, 'ELIMINACION', 'PRODUCTO', { id, nombre: product?.nombre });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'No se puede eliminar el producto. ' + err.message });
  }
});

// 👥 Clients
app.post('/api/clients', (req, res) => {
  console.log('✅ Matched POST /api/clients');
  const { nombre, rif, email, telefono, direccion } = req.body;
  try {
    const info = db.prepare(`
      INSERT INTO clients (nombre, rif, email, telefono, direccion, estado)
      VALUES (?, ?, ?, ?, ?, 'AL DIA')
    `).run(nombre, rif, email, telefono, direccion);
    logAudit(null, 'CREACION', 'CLIENTE', { id: info.lastInsertRowid, nombre });
    res.json({ id: info.lastInsertRowid, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/clients', (req, res) => {
  console.log('✅ Matched GET /api/clients');
  try {
    const clients = db.prepare('SELECT * FROM clients').all();
    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/clients/:id', (req, res) => {
  const { id } = req.params;
  const { nombre, rif, email, telefono, direccion, estado } = req.body;
  try {
    db.prepare(`
      UPDATE clients 
      SET nombre = ?, rif = ?, email = ?, telefono = ?, direccion = ?, estado = ?
      WHERE id = ?
    `).run(nombre, rif, email, telefono, direccion, estado, id);
    logAudit(null, 'ACTUALIZACION', 'CLIENTE', { id, nombre });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/clients/:id', (req, res) => {
  const { id } = req.params;
  try {
    db.prepare('DELETE FROM clients WHERE id = ?').run(id);
    logAudit(null, 'ELIMINACION', 'CLIENTE', { id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/clients/:id/payments', (req, res) => {
  const { id } = req.params;
  const { monto, metodoPago, referencia, notas } = req.body;
  const fecha = new Date().toISOString().split('T')[0];

  try {
    const transaction = db.transaction(() => {
      // 1. Record the transaction
      db.prepare(`
        INSERT INTO client_transactions (client_id, fecha, descripcion, monto, tipo)
        VALUES (?, ?, ?, ?, 'PAGO')
      `).run(id, fecha, `Abono de pago - ${metodoPago}${referencia ? ' (Ref: ' + referencia + ')' : ''}`, monto);

      // 2. Update client balance
      db.prepare('UPDATE clients SET saldo = saldo - ? WHERE id = ?')
        .run(monto, id);

      logAudit(null, 'PAGO_CLIENTE', 'FINANZAS', { clientId: id, monto, metodoPago });
      return true;
    });

    transaction();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/clients/:id/transactions', (req, res) => {
  const { id } = req.params;
  try {
    const transactions = db.prepare('SELECT * FROM client_transactions WHERE client_id = ? ORDER BY id DESC').all(id);
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🚛 Suppliers
app.get('/api/suppliers', (req, res) => {
  try {
    const suppliers = db.prepare('SELECT * FROM suppliers').all();
    res.json(suppliers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/suppliers', (req, res) => {
  const { nombre, rif, email, telefono, direccion, categoria } = req.body;
  try {
    const info = db.prepare(`
      INSERT INTO suppliers (nombre, rif, email, telefono, direccion, categoria)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(nombre, rif, email, telefono, direccion, categoria);
    res.json({ id: info.lastInsertRowid, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/suppliers/:id', (req, res) => {
  const { id } = req.params;
  const { nombre, rif, email, telefono, direccion, categoria, estado } = req.body;
  try {
    db.prepare(`
      UPDATE suppliers 
      SET nombre = ?, rif = ?, email = ?, telefono = ?, direccion = ?, categoria = ?, estado = ?
      WHERE id = ?
    `).run(nombre, rif, email, telefono, direccion, categoria, estado, id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/suppliers/:id', (req, res) => {
  const { id } = req.params;
  try {
    db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/suppliers/:id/payments', (req, res) => {
  const { id } = req.params;
  const { monto, metodoPago, referencia, notas } = req.body;
  const fecha = new Date().toISOString().split('T')[0];

  try {
    const transaction = db.transaction(() => {
      // 1. Record the transaction
      db.prepare(`
        INSERT INTO supplier_transactions (supplier_id, fecha, descripcion, monto, tipo)
        VALUES (?, ?, ?, ?, 'PAGO')
      `).run(id, fecha, `Pago a proveedor - ${metodoPago}${referencia ? ' (Ref: ' + referencia + ')' : ''}`, monto);

      // Note: suppliers table usually tracks totalSuministrado, but we can log the payment
      logAudit(null, 'PAGO_PROVEEDOR', 'FINANZAS', { supplierId: id, monto, metodoPago });
      return true;
    });

    transaction();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/suppliers/:id/transactions', (req, res) => {
  const { id } = req.params;
  try {
    const transactions = db.prepare('SELECT * FROM supplier_transactions WHERE supplier_id = ? ORDER BY id DESC').all(id);
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 💰 Sales (The "PRO" Transactional Logic)
app.get('/api/sales', (req, res) => {
  try {
    const sales = db.prepare(`
      SELECT s.*, c.nombre AS clienteNombre
      FROM sales s
      LEFT JOIN clients c ON s.cliente_id = c.id
      ORDER BY s.id DESC
      LIMIT 150
    `).all();
    
    // Fetch items for each sale
    const getItems = db.prepare(`
      SELECT si.*, p.nombre AS productoNombre, p.sku, p.img, p.categoria 
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      WHERE si.sale_id = ?
    `);

    for (const sale of sales) {
      sale.items = getItems.all(sale.id);
    }

    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales', (req, res) => {
  const { cart, total, clientId, metodoPago } = req.body;
  const fecha = new Date().toISOString().split('T')[0];

  try {
    const transaction = db.transaction(() => {
      // 0. Stock validation before anything
      for (const item of cart) {
        const product = db.prepare('SELECT stock FROM products WHERE id = ?').get(item.id);
        if (!product || product.stock < item.quantity) {
          throw new Error(`Stock insuficiente para el producto ID: ${item.id}`);
        }
      }

      // 1. Record Sale Header
      const saleInfo = db.prepare(`
        INSERT INTO sales (fecha, cliente_id, total, metodoPago)
        VALUES (?, ?, ?, ?)
      `).run(fecha, clientId, total, metodoPago);

      const saleId = saleInfo.lastInsertRowid;

      // 2. Record Items and Update Stock
      for (const item of cart) {
        db.prepare(`
          INSERT INTO sale_items (sale_id, product_id, cantidad, precio_unitario)
          VALUES (?, ?, ?, ?)
        `).run(saleId, item.id, item.quantity, item.precio_unitario);

        db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?')
          .run(item.quantity, item.id);
      }

      // 3. Record Client Transaction
      if (clientId) {
        db.prepare(`
          INSERT INTO client_transactions (client_id, fecha, descripcion, monto, tipo)
          VALUES (?, ?, ?, ?, ?)
        `).run(clientId, fecha, `Factura #${saleId}`, total, 'VENTA');

        if (metodoPago === 'CRÉDITO') {
          db.prepare('UPDATE clients SET saldo = saldo + ? WHERE id = ?')
            .run(total, clientId);
        }
      }

      // Log Movements
      for (const item of cart) {
        logMovement(item.id, 'SALIDA', item.quantity, `Venta #${saleId}`, saleId);
      }

      logAudit(null, 'VENTA', 'TRANSACCION', { saleId, total, itemsCount: cart.length });

      return saleId;
    });

    const resultId = transaction();
    res.json({ success: true, saleId: resultId });
  } catch (err) {
    console.error('Sale transaction failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 📊 Purchases
app.get('/api/purchases', (req, res) => {
  try {
    const purchases = db.prepare(`
      SELECT p.*, s.nombre AS supplierNombre
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      ORDER BY p.id DESC
      LIMIT 100
    `).all();

    const getItems = db.prepare(`
      SELECT pi.*, pr.nombre AS productoNombre, pr.sku
      FROM purchase_items pi
      JOIN products pr ON pi.product_id = pr.id
      WHERE pi.purchase_id = ?
    `);

    for (const purchase of purchases) {
      purchase.items = getItems.all(purchase.id);
    }

    res.json(purchases);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ⚙️ Settings
app.get('/api/settings', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    if (settings) {
      // Map 0/1 back to boolean for the frontend
      settings.notificationsEnabled = !!settings.notificationsEnabled;
    }
    res.json(settings || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/settings', (req, res) => {
  const { exchangeRateMode, manualExchangeRate, automaticExchangeRate, notificationsEnabled } = req.body;
  try {
    db.prepare(`
      UPDATE settings 
      SET exchangeRateMode = ?, 
          manualExchangeRate = ?, 
          notificationsEnabled = ?,
          lastUpdated = ?
      WHERE id = 1
    `).run(exchangeRateMode, manualExchangeRate, notificationsEnabled ? 1 : 0, new Date().toISOString());
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 📊 Movements (Unified Kardex)
app.get('/api/movements', (req, res) => {
  try {
    const movements = db.prepare(`
      SELECT m.*, p.nombre AS productoNombre, p.sku, p.img, p.categoria
      FROM product_movements m
      LEFT JOIN products p ON m.product_id = p.id
      ORDER BY m.id DESC
      LIMIT 100
    `).all();
    res.json(movements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/movements/product/:id', (req, res) => {
  const { id } = req.params;
  try {
    const movements = db.prepare(`
      SELECT m.*, p.nombre AS productoNombre
      FROM product_movements m
      LEFT JOIN products p ON m.product_id = p.id
      WHERE m.product_id = ?
      ORDER BY m.id DESC
      LIMIT 50
    `).all(id);
    res.json(movements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// 👥 Client Transactions
app.get('/api/clients/:id/transactions', (req, res) => {
  const { id } = req.params;
  try {
    const transactions = db.prepare(`
      SELECT * FROM client_transactions 
      WHERE client_id = ? 
      ORDER BY id DESC 
      LIMIT 50
    `).all(id);
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🚚 Supplier Purchases
app.get('/api/purchases/supplier/:id', (req, res) => {
  const { id } = req.params;
  try {
    const purchases = db.prepare(`
      SELECT * FROM purchases 
      WHERE supplier_id = ? 
      ORDER BY id DESC 
      LIMIT 50
    `).all(id);
    
    // Enrich with items for the UI table
    const enrichedPurchases = purchases.map(p => {
      const items = db.prepare(`
        SELECT pi.*, p.nombre as productNombre
        FROM purchase_items pi
        LEFT JOIN products p ON pi.product_id = p.id
        WHERE pi.purchase_id = ?
      `).all(p.id);
      return { ...p, items };
    });
    
    res.json(enrichedPurchases);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🚚 Specific Supplier Info
app.get('/api/suppliers/:id', (req, res) => {
  const { id } = req.params;
  try {
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
    if (!supplier) return res.status(404).json({ error: 'Supplier not found' });
    res.json(supplier);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// 📊 Dashboard Stats
app.get('/api/stats', (req, res) => {
  try {
    const totalSales = db.prepare('SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total FROM sales').get();
    const todaySales = db.prepare(`SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total FROM sales WHERE fecha = ?`).get(new Date().toISOString().split('T')[0]);
    const topProducts = db.prepare(`
      SELECT p.nombre, p.img, SUM(si.cantidad) as totalVendido, SUM(si.cantidad * si.precio_unitario) as totalIngreso
      FROM sale_items si
      LEFT JOIN products p ON si.product_id = p.id
      GROUP BY si.product_id
      ORDER BY totalVendido DESC
      LIMIT 5
    `).all();

    res.json({
      totalSales: totalSales.count,
      totalRevenue: totalSales.total,
      todaySales: todaySales.count,
      todayRevenue: todaySales.total,
      topProducts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 📈 Reports & Business Intelligence
app.get('/api/reports', (req, res) => {
  try {
    // 1. Current & Previous Month Dates for Growth Calculation
    const today = new Date();
    const currentMonthStr = today.toISOString().slice(0, 7); // YYYY-MM
    const lastMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonthStr = lastMonthDate.toISOString().slice(0, 7); // YYYY-MM

    // 2. Financial Overview & Counts
    const stats = db.prepare(`
      SELECT 
        COALESCE(SUM(total), 0) as totalRevenue,
        COUNT(id) as totalSalesCount,
        COALESCE(AVG(total), 0) as avgOrderValue
      FROM sales
    `).get();

    const currentMonthRevenue = db.prepare("SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE fecha LIKE ?").get(`${currentMonthStr}%`).total;
    const lastMonthRevenue = db.prepare("SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE fecha LIKE ?").get(`${lastMonthStr}%`).total;

    let revenueGrowth = 0;
    if (lastMonthRevenue > 0) {
      revenueGrowth = ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100;
    } else if (currentMonthRevenue > 0) {
      revenueGrowth = 100;
    }

    const purchasesTotal = db.prepare('SELECT COALESCE(SUM(total), 0) as total FROM purchases').get().total;
    const totalPurchasesCount = db.prepare('SELECT COUNT(*) as count FROM purchases').get().count;
    const inventoryValue = db.prepare('SELECT COALESCE(SUM(stock * costo), 0) as total FROM products').get().total;

    // 3. Sales by Category
    const categoryDistribution = db.prepare(`
      SELECT p.categoria as name, SUM(si.cantidad * si.precio_unitario) as value
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      GROUP BY p.categoria
      ORDER BY value DESC
    `).all();

    // 4. Top 5 Customers by Revenue
    const topClients = db.prepare(`
      SELECT c.nombre, SUM(s.total) as totalCompras, COUNT(s.id) as numPedidos
      FROM sales s
      JOIN clients c ON s.cliente_id = c.id
      GROUP BY s.cliente_id
      ORDER BY totalCompras DESC
      LIMIT 10
    `).all();

    // 5. Business Intelligence Trends (Last 6 Months Guaranteed)
    const trendsList = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthStr = d.toISOString().slice(0, 7); // YYYY-MM
      const label = d.toLocaleDateString('es-ES', { month: 'short' }).toUpperCase();

      const salesMonth = db.prepare("SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE fecha LIKE ?").get(`${monthStr}%`).total;
      const purchasesMonth = db.prepare("SELECT COALESCE(SUM(total), 0) as total FROM purchases WHERE fecha LIKE ?").get(`${monthStr}%`).total;

      trendsList.push({
        mes: label,
        sales: salesMonth,
        purchases: purchasesMonth,
        profit: salesMonth - purchasesMonth
      });
    }

    // 6. Inventory Health (Low Stock)
    const inventoryHealth = db.prepare(`
      SELECT nombre, sku, stock, stockMin, unidad, categoria
      FROM products
      WHERE stock <= stockMin
      ORDER BY stock ASC
      LIMIT 20
    `).all();

    // 7. FIFO Batch Analysis (Get products with their last 2 acquisition batches)
    const productsForFifo = db.prepare('SELECT id, nombre, sku, stock, costo, unidad FROM products WHERE stock > 0 LIMIT 50').all();
    const getBatches = db.prepare(`
      SELECT pi.cantidad, pi.costo_unitario, p.fecha
      FROM purchase_items pi
      JOIN purchases p ON pi.purchase_id = p.id
      WHERE pi.product_id = ?
      ORDER BY p.id DESC
      LIMIT 2
    `);

    const fifoAnalysis = productsForFifo.map(p => ({
      ...p,
      valuation: p.stock * (p.costo || 0),
      batches: getBatches.all(p.id).map(b => ({
        cantidad: b.cantidad,
        costo_unitario: b.costo_unitario,
        fecha: b.fecha
      }))
    }));

    // 8. Sales by Payment Method
    const salesByPaymentMethod = db.prepare(`
      SELECT metodoPago as name, SUM(total) as value
      FROM sales
      GROUP BY metodoPago
      ORDER BY value DESC
    `).all();

    // 9. Top Selling Products (Volume)
    const topSellingProducts = db.prepare(`
      SELECT p.nombre, p.sku, SUM(si.cantidad) as totalSold, SUM(si.cantidad * si.precio_unitario) as totalRevenue
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      GROUP BY si.product_id
      ORDER BY totalSold DESC
      LIMIT 10
    `).all();

    // 10. Top Suppliers (Volume)
    const topSuppliers = db.prepare(`
      SELECT s.nombre, SUM(p.total) as totalPurchased, COUNT(p.id) as numOrders
      FROM purchases p
      JOIN suppliers s ON p.supplier_id = s.id
      GROUP BY p.supplier_id
      ORDER BY totalPurchased DESC
      LIMIT 10
    `).all();

    // 11. Advanced Movement Ledger (Bank-Style)
    const movementLedger = db.prepare(`
      SELECT 
        m.id, 
        m.tipo, 
        m.cantidad, 
        m.motivo, 
        m.referencia_id, 
        m.fecha,
        p.nombre as productoNombre,
        p.sku,
        p.costo as costoUnitario,
        p.precio as precioVenta,
        p.img
      FROM product_movements m
      JOIN products p ON m.product_id = p.id
      ORDER BY m.id DESC
      LIMIT 150
    `).all();

    res.json({
      overview: {
        totalSales: stats.totalRevenue,
        totalSalesCount: stats.totalSalesCount,
        avgOrderValue: stats.avgOrderValue,
        revenueGrowth: revenueGrowth.toFixed(1),
        totalPurchases: purchasesTotal,
        totalPurchasesCount,
        netProfit: stats.totalRevenue - purchasesTotal,
        profitMargin: stats.totalRevenue > 0 ? (((stats.totalRevenue - purchasesTotal) / stats.totalRevenue) * 100).toFixed(1) : 0,
        inventoryValue: inventoryValue
      },
      categoryDistribution: categoryDistribution.length > 0 ? categoryDistribution : [{ name: 'Sin Categoría', value: 0 }],
      topClients,
      trends: trendsList,
      inventoryHealth: inventoryHealth || [],
      fifoAnalysis: fifoAnalysis || [],
      movementLedger: movementLedger || [],
      salesByPaymentMethod: salesByPaymentMethod || [],
      topSellingProducts: topSellingProducts || [],
      topSuppliers: topSuppliers || []
    });

  } catch (err) {
    console.error('❌ Reports Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// --- Final 404 Catch-all ---
app.use((req, res) => {
  console.log(`❌ 404 - No route matched for ${req.method} ${req.url}`);
  res.status(404).send(`Cannot ${req.method} ${req.url} - (StockMaster Backend)`);
});

// ⏰ Automatización de Divisa en Segundo Plano
const SYNC_INTERVAL = 3600000; // 1 Hora

async function runAutoExchangeRateSync() {
  try {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    if (settings && settings.exchangeRateMode === 'auto') {
      console.log('🔄 CronJob: Iniciando sincronización de tasa en segundo plano...');

      const response = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
      if (response.ok) {
        const data = await response.json();
        const rawRate = data?.promedio || data?.venta;

        // Sanitizar tasa
        const rate = typeof rawRate === 'string'
          ? Number(rawRate.replace(',', '.'))
          : Number(rawRate);

        if (rate && !isNaN(rate)) {
          const runUpdate = db.transaction(() => {
            db.prepare('UPDATE settings SET automaticExchangeRate = ?, lastUpdated = ? WHERE id = 1')
              .run(rate, new Date().toISOString());
            db.prepare('UPDATE products SET precioVES = precio * ?').run(rate);
            return true;
          });
          runUpdate();
          console.log(`🌍 CronJob: Tasa automática sincronizada en DB y aplicada al Inventario: ${rate}`);
        }
      }
    }
  } catch (err) {
    console.error('❌ CronJob Sync Error:', err.message);
  }
}

// Iniciar cada hora
setInterval(runAutoExchangeRateSync, SYNC_INTERVAL);
// Primera ejecución diferida por 5 segundos
setTimeout(runAutoExchangeRateSync, 5000);

app.listen(PORT, () => {
  console.log(`🚀 StockMaster PRO Server running at http://localhost:${PORT}`);
});
