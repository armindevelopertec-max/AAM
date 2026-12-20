/**
 * Corrige `datosCrudos.nombre` de los productos scrapeados cuyo nombre es
 * solo el código/modelo (igual al SKU o sin palabras legibles): compone un
 * nombre presentable (marca + descripción/categoría + código) con
 * `nombrePresentable` y lo marca como editado, para que un re-scrape no
 * lo pise de vuelta con el código pelado.
 *
 * Uso:
 *   npx tsx scripts/fix-product-names.ts           aplica los cambios
 *   npx tsx scripts/fix-product-names.ts --dry     solo muestra, no escribe
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import {
  isCodeOnlyName,
  nombrePresentable,
} from '../src/common/product-name';

type ScrapedDoc = {
  _id: mongoose.Types.ObjectId;
  fuente: string;
  categoriaScrape: string;
  datosCrudos?: {
    nombre?: string;
    sku?: string;
    marca?: string;
    descripcionCorta?: string;
  };
};

async function main() {
  const dry = process.argv.includes('--dry');
  await mongoose.connect(
    process.env.MONGO_URI ??
      'mongodb://pos:pos@localhost:27017/pos_crm?authSource=admin',
  );
  const col = mongoose.connection
    .db!.collection<ScrapedDoc>('scrapedproducts');
  const docs = await col.find({}).toArray();

  let fixed = 0;
  for (const doc of docs) {
    const d = doc.datosCrudos;
    if (!isCodeOnlyName(d?.nombre, d?.sku)) continue;
    const nuevo = nombrePresentable({
      nombre: d?.nombre,
      sku: d?.sku,
      marca: d?.marca,
      categoriaScrape: doc.categoriaScrape,
      descripcionCorta: d?.descripcionCorta,
    });
    if (nuevo === (d?.nombre ?? '').trim()) continue;
    console.log(`${doc.fuente} ${d?.sku}: "${d?.nombre}" -> "${nuevo}"`);
    fixed++;
    if (!dry) {
      await col.updateOne(
        { _id: doc._id },
        {
          $set: {
            'datosCrudos.nombre': nuevo,
            'datosCrudos.nombreEditado': true,
          },
        },
      );
    }
  }
  console.log(
    `Listo: ${fixed} nombres ${dry ? 'detectados (dry-run, sin cambios)' : 'actualizados'} de ${docs.length} productos.`,
  );
  await mongoose.disconnect();
}

void main();
