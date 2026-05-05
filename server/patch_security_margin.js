const Database = require('better-sqlite3');
const path = require('path');

// Correct path based on .env: C:/xampp/htdocs/stockmasterpro/database/stockmaster.db
const dbPath = 'C:/xampp/htdocs/stockmasterpro/database/stockmaster.db';
const db = new Database(dbPath);

console.log('--- Database Patch (fixed path): margenSeguridad ---');

try {
  // Check if column exists
  const tableInfo = db.prepare("PRAGMA table_info(products)").all();
  const hasColumn = tableInfo.some(col => col.name === 'margenSeguridad');
  
  if (hasColumn) {
    console.log('Column "margenSeguridad" already exists. Skipping patch.');
  } else {
    console.log('Column "margenSeguridad" missing. Adding it...');
    db.prepare("ALTER TABLE products ADD COLUMN margenSeguridad REAL DEFAULT 5").run();
    console.log('Column "margenSeguridad" added successfully.');
  }
} catch (error) {
  console.error('Error adding column:', error);
  process.exit(1);
} finally {
  db.close();
}
