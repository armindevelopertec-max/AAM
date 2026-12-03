/**
 * Rellena el campo `code` de los documentos que lo tienen vacío.
 *
 * Uso: npx tsx scripts/backfill-document-codes.ts
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { generateDocumentCode } from '../src/common/document-code';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const quotes = await prisma.quote.findMany({
    where: { code: null },
    select: { id: true, storeId: true },
  });
  const sales = await prisma.sale.findMany({
    where: { code: null },
    select: { id: true, storeId: true },
  });

  const used = new Set<string>();

  for (const q of quotes) {
    let code = generateDocumentCode();
    while (used.has(code)) code = generateDocumentCode();
    used.add(code);
    await prisma.quote.update({ where: { id: q.id }, data: { code } });
    console.log(`Cotización ${q.id} -> ${code}`);
  }

  for (const s of sales) {
    let code = generateDocumentCode();
    while (used.has(code)) code = generateDocumentCode();
    used.add(code);
    await prisma.sale.update({ where: { id: s.id }, data: { code } });
    console.log(`Venta ${s.id} -> ${code}`);
  }

  console.log(
    `Listo: ${quotes.length} cotizaciones y ${sales.length} ventas actualizadas.`,
  );
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
