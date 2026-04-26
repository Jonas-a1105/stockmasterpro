import { Injectable, OnModuleInit, InternalServerErrorException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    const dbPath = PrismaService.getPersistentDbPath();
    
    super({
      adapter: new PrismaBetterSqlite3({
        url: dbPath,
      }),
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
    } catch (error) {
      throw new InternalServerErrorException('No se pudo conectar a la base de datos persistente');
    }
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
      dbDir = path.join(os.homedir(), 'Library', 'Application Support', appName);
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

