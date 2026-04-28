import db from './db.js';

const categories = ['ALIMENTOS', 'BEBIDAS', 'LIMPIEZA', 'VARIEDADES', 'PANADERÍA', 'CHARCUTERÍA'];
const units = ['und', 'kg', 'L', 'paquete'];

console.log('🚀 Iniciando inyección masiva de 1000+ productos para prueba de estrés...');

try {
  const insertProduct = db.prepare(`
    INSERT OR IGNORE INTO products (nombre, sku, precio, precioVES, costo, margen, categoria, stock, stockMin, unidad, estado, img, variaciones, historial)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]')
  `);

  const transaction = db.transaction((count) => {
    for (let i = 1; i <= count; i++) {
      const id = i.toString().padStart(4, '0');
      const nombre = `Producto de Prueba Stress #${id}`;
      const sku = `SKU-STRESS-${id}`;
      const precio = parseFloat((Math.random() * 50 + 1).toFixed(2));
      const costo = parseFloat((precio * 0.6).toFixed(2));
      const precioVES = parseFloat((precio * 45).toFixed(2));
      const margen = '40%';
      const categoria = categories[Math.floor(Math.random() * categories.length)];
      const stock = Math.floor(Math.random() * 200);
      const stockMin = 10;
      const unidad = units[Math.floor(Math.random() * units.length)];
      const estado = stock === 0 ? 'AGOTADO' : (stock <= stockMin ? 'BAJO STOCK' : 'ESTABLE');
      const img = `https://picsum.photos/seed/${id}/400`;

      insertProduct.run(nombre, sku, precio, precioVES, costo, margen, categoria, stock, stockMin, unidad, estado, img);
    }
  });

  transaction(1100); // Insertamos 1100 productos

  console.log('✅ Inyección completada. 1100 productos listos para la prueba.');
  
  const total = db.prepare('SELECT COUNT(*) as count FROM products').get();
  console.log(`📊 Total de productos en base de datos: ${total.count}`);

} catch (err) {
  console.error('❌ Error en el proceso de inyección:', err);
}
