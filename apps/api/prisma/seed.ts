import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  await prisma.sequence.deleteMany();
  await prisma.user.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.quoteItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.quote.deleteMany();
  await prisma.client.deleteMany();
  await prisma.store.deleteMany();

  const store = await prisma.store.create({
    data: {
      name: 'Tienda Principal',
      currency: 'BOB',
      taxRate: 0,
      lowStockThreshold: 5,
    },
  });

  await prisma.user.create({
    data: {
      storeId: store.id,
      name: 'Admin Demo',
      email: 'admin@demo.mx',
      passwordHash: await bcrypt.hash('admin123', 10),
      role: 'admin',
    },
  });

  await prisma.client.createMany({
    data: [
      {
        storeId: store.id,
        name: 'Ana García',
        email: 'ana.garcia@example.com',
        phone: '555-0101',
      },
      {
        storeId: store.id,
        name: 'Luis Pérez',
        email: 'luis.perez@example.com',
        phone: '555-0102',
      },
      {
        storeId: store.id,
        name: 'Mecánica Don Chuy',
        email: 'contacto@donchuy.mx',
        phone: '555-0103',
      },
    ],
  });

  console.log('Seed completado');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());