import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const dbPath = PrismaService.getPersistentDbPath();

    // In Prisma 7, we use the adapter explicitly for SQLite with dynamic paths
    const adapter = new PrismaBetterSqlite3({
      url: dbPath,
    });

    super({
      adapter,
      log: ['error', 'warn'],
    });

    this.logger.log(`Prisma initialized with database at: ${dbPath}`);
  }

  async onModuleInit() {
    try {
      await this.$connect();
      // Optimización de SQLite para concurrencia
      await this.$executeRawUnsafe('PRAGMA journal_mode = WAL;');
      await this.$executeRawUnsafe('PRAGMA busy_timeout = 5000;');
      this.logger.log('Connected to SQLite database (WAL mode enabled)');
    } catch (error) {
      this.logger.error('Failed to connect to database', error.stack);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Genera la ruta absoluta para el archivo SQLite según el Sistema Operativo.
   * Réplica exacta de la lógica de db.js para compatibilidad de datos.
   */
  private static getPersistentDbPath(): string {
    const platform = os.platform();
    const appName = 'StockMasterPro';
    let dbDir: string;

    if (platform === 'win32') {
      dbDir = path.join(
        process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'),
        appName,
      );
    } else if (platform === 'darwin') {
      dbDir = path.join(
        os.homedir(),
        'Library',
        'Application Support',
        appName,
      );
    } else {
      // Linux / Unix
      dbDir = path.join(os.homedir(), '.local', 'share', appName);
    }

    // Asegurar que el directorio existe
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    return path.join(dbDir, 'stockmaster.db');
  }
}
