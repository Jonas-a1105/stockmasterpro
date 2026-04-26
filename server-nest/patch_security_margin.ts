import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Database Patch: margenSeguridad ---');
  
  try {
    // Check if column exists by trying to select it
    await prisma.$queryRaw`SELECT margenSeguridad FROM products LIMIT 1`;
    console.log('Column "margenSeguridad" already exists. Skipping patch.');
  } catch (error) {
    console.log('Column "margenSeguridad" missing. Adding it...');
    
    try {
      await prisma.$executeRaw`ALTER TABLE products ADD COLUMN margenSeguridad REAL DEFAULT 5`;
      console.log('Column "margenSeguridad" added successfully.');
    } catch (alterError) {
      console.error('Error adding column:', alterError);
      process.exit(1);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main();
