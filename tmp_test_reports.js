import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(path.join(__dirname, '../stockmaster.db'));

try {
    const salesTotal = db.prepare('SELECT COALESCE(SUM(total), 0) as total FROM sales').get().total;
    console.log('Sales Total:', salesTotal);

    const purchasesTotal = db.prepare('SELECT COALESCE(SUM(total), 0) as total FROM purchases').get().total;
    console.log('Purchases Total:', purchasesTotal);

    const inventoryValue = db.prepare('SELECT COALESCE(SUM(stock * costo), 0) as total FROM products').get().total;
    console.log('Inventory Value:', inventoryValue);

    const categoryDistribution = db.prepare(`
      SELECT p.categoria as name, SUM(si.cantidad * si.precio_unitario) as value
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      GROUP BY p.categoria
      ORDER BY value DESC
    `).all();
    console.log('Category Distribution:', categoryDistribution.length);

    const salesTrends = db.prepare(`
      SELECT 
        substr(fecha, 4, 7) as month, 
        SUM(total) as total
      FROM sales
      GROUP BY month
      ORDER BY substr(fecha, 7, 4) DESC, substr(fecha, 4, 2) DESC
      LIMIT 6
    `).all();
    console.log('Sales Trends:', salesTrends);

} catch (err) {
    console.error('❌ SQL Error:', err.message);
}
