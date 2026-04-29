import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';

const dbPath = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'StockMasterPro', 'stockmaster.db');
const db = new Database(dbPath);

const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all();
console.log('Indices creados:', indexes.length);
indexes.forEach(i => console.log('  -', i.name));

db.close();