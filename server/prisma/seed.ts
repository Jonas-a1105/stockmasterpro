import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Seed Initial Admin User
  const adminEmail = 'admin@stockmaster.com';
  const existingAdmin = await prisma.users.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await prisma.users.create({
      data: {
        nombre: 'Admin StockMaster',
        email: adminEmail,
        password: hashedPassword,
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
      },
    });
    console.log('👤 Initial admin user created.');
  }

  // 2. Seed Initial Suppliers
  const suppliersCount = await prisma.suppliers.count();
  if (suppliersCount === 0) {
    await prisma.suppliers.createMany({
      data: [
        { nombre: 'Distribuidora Alimentos Polar', rif: 'J-000413123', email: 'ventas@polar.com', telefono: '0212-2023311', direccion: 'Av. Los Cortijos, Caracas', categoria: 'ALIMENTOS' },
        { nombre: 'Cervecería Regional', rif: 'J-000413444', email: 'contacto@regional.com.ve', telefono: '0261-7303022', direccion: 'Maracaibo, Edo. Zulia', categoria: 'BEBIDAS' },
        { nombre: 'Nestlé Venezuela', rif: 'J-000123777', email: 'pedidos@nestle.com', telefono: '0212-2738111', direccion: 'Palo Verde, Caracas', categoria: 'ALIMENTOS' }
      ],
    });
    console.log('🌱 Initial suppliers seeded.');
  }

  // 3. Seed Default Settings
  const settingsCount = await prisma.settings.count();
  if (settingsCount === 0) {
    await prisma.settings.create({
      data: {
        id: 1,
        exchangeRateMode: 'manual',
        manualExchangeRate: 45.00,
        automaticExchangeRate: 45.00,
        notificationsEnabled: 1,
        lastUpdated: new Date().toISOString(),
      },
    });
    console.log('⚙️ Default system settings seeded.');
  }

  // 4. Seed Initial Products (from seed.js)
  const productsCount = await prisma.products.count();
  if (productsCount === 0) {
    await prisma.products.createMany({
      data: [
        {
          nombre: 'Aceite Vegetal Premium',
          sku: 'SKU-8923',
          precio: 3.50,
          precioVES: 157.5,
          costo: 2.00,
          margen: '42%',
          categoria: 'GENERAL',
          stock: 16,
          stockMin: 20,
          unidad: 'L',
          estado: 'BAJO STOCK',
          image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400',
          variaciones: '[]',
          historial: '[]'
        },
        {
          nombre: 'Pan Artesanal de Masa Madre',
          sku: 'SKU-1044',
          precio: 15.00,
          precioVES: 675.0,
          costo: 8.00,
          margen: '46%',
          categoria: 'PANADERÍA',
          stock: 0,
          stockMin: 10,
          unidad: 'und',
          estado: 'AGOTADO',
          image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=400',
          variaciones: '[]',
          historial: '[]'
        }
      ],
    });
    console.log('📦 Initial products seeded.');
  }

  console.log('✅ Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
