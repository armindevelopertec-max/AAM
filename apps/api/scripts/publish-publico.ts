/**
 * Publica equipos del catálogo maestro en el catálogo técnico público.
 *
 * La web pública (segtecam.space) NO muestra precios: muestra el equipo, tres
 * beneficios en lenguaje sencillo y la ficha técnica. Para que el catálogo
 * no arranque vacío, este script elige una selección curada por categoría y
 * arma los beneficios a partir de la descripción del catálogo maestro.
 *
 * Uso:
 *   cd apps/api
 *   npx tsx scripts/publish-publico.ts            # publica la selección
 *   npx tsx scripts/publish-publico.ts --dry-run  # solo muestra qué haría
 *   npx tsx scripts/publish-publico.ts --reset    # oculta todo (deja vacío)
 */
import 'dotenv/config';
import mongoose from 'mongoose';

const MONGO_URI =
  process.env.MONGO_URI ?? 'mongodb://pos:pos@localhost:27017/pos_crm?authSource=admin';

/** Cuántos equipos se publican por grupo del catálogo público. */
const LIMITE_POR_GRUPO: Record<string, number> = {
  camaras: 8,
  alarmas: 6,
  acceso: 6,
  accesorios: 12,
};

/** Palabras clave del nombre que delatan la categoría del equipo. */
const PALABRAS_CATEGORIA: Array<[RegExp, string]> = [
  [/c[aá]mara|bullet|dome|turret|ptz|domo/i, 'camaras'],
  [/alarma|sirena|detector|pir|central/i, 'alarmas'],
  [/control de acceso|turnstile|zkteco|huella|cerradura|llave|teclado de acceso/i, 'acceso'],
];

/** Palabras que nunca deben publicarse (no son equipos vendibles al público). */
const EXCLUIDOS =
  /(fuente|adaptador|cable utp|conector|canaleta|cinta|bolsa|antena|\bmouse|teclado\b|hdmi|extensor|balum|video balum|bracket|soporte|caja ciega|sobreponer|caja de conexiones|protectora|cortapico|cortacircuit|gabinete|caja de alarma|\bplaca|etiqueta|kit de)/i;

function grupoDe(nombre: string, categoriaScrape: string): string {
  const cat = (categoriaScrape ?? '').toLowerCase();
  // Ojo: "accesorios_camaras" también empieza por "accesorios", así que la
  // categoría se compara completa y no por prefijo suelto.
  if (/^camaras?(_|$)/.test(cat)) return 'camaras';
  if (/^alarmas?(_|$)/.test(cat)) return 'alarmas';
  if (/^domotica(_|$)/.test(cat)) return 'alarmas';
  if (/^acceso(_|$)/.test(cat)) return 'acceso';

  for (const [re, grupo] of PALABRAS_CATEGORIA) {
    if (re.test(nombre)) return grupo;
  }
  return 'accesorios';
}

/** Beneficios en lenguaje sencillo a partir de la descripción del catálogo. */
function beneficiosDe(nombre: string, descripcion?: string | null): string[] {
  const fuente = (descripcion ?? '').split('|').map((l) => l.trim());
  const lineas = fuente.filter((l) => l.length > 10 && l.length <= 80);

  const beneficios = lineas.slice(0, 3).map((l) => limpiar(l));
  if (beneficios.length > 0) return beneficios;

  // Sin descripción usable: se arma con datos del propio nombre.
  const esCamara = /c[aá]mara|bullet|dome|turret|ptz/i.test(nombre);
  const porNombre: string[] = [];

  if (/ip6[67]/i.test(nombre)) porNombre.push('Resistente a la lluvia y al polvo');
  const nocturna = esCamara ? nombre.match(/ir\s*(\d{1,2})\s*m/i) : null;
  if (nocturna) porNombre.push(`Visión nocturna hasta ${nocturna[1]} m`);
  if (/audio|mic\b|micrófono/i.test(nombre)) {
    porNombre.push('Micrófono y audio bidireccional');
  }
  if (/poe/i.test(nombre)) porNombre.push('Alimentación por cable de red (PoE)');
  if (/wi-?fi/i.test(nombre)) porNombre.push('Conexión Wi-Fi, sin cableado');
  if (/dvr|xvr|nvr|grabador/i.test(nombre)) {
    porNombre.push('Grabador con visionado en vivo y grabación 24/7');
  }
  if (/disco duro|\bwd\b|\bseagate\b/i.test(nombre)) {
    porNombre.push('Almacenamiento local de imágenes');
  }
  if (/smart|inteligente/i.test(nombre)) porNombre.push('Control desde el celular');
  if (/inal[aá]mbric/i.test(nombre)) {
    porNombre.push('Instalación rápida, sin cableado eléctrico');
  }
  return porNombre.slice(0, 3);
}

function limpiar(texto: string): string {
  return texto
    .replace(/^[-•*]\s*/, '')
    .replace(/\s+/g, ' ')
    .replace(/[.;,]$/, '')
    .trim();
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const reset = args.includes('--reset');

  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('No se pudo conectar con MongoDB');
  const col = db.collection('scraped_products');

  if (reset) {
    const res = await col.updateMany({}, { $set: { visibleEnWeb: false } });
    console.log(`Ocultados ${res.modifiedCount} equipos del catálogo público.`);
    await mongoose.disconnect();
    return;
  }

  const total = await col.countDocuments({ descartado: { $ne: true } });
  console.log(`Catálogo maestro: ${total} equipos disponibles.\n`);

  const porGrupo = new Map<string, any[]>();

  const cursor = col.find({ descartado: { $ne: true } });
  for await (const doc of cursor) {
    const nombre: string = doc.datosCrudos?.nombre ?? '';
    const sku: string = doc.datosCrudos?.sku ?? '';
    // Sin nombre real (solo el código) no hay nada que mostrar al visitante.
    if (!nombre || nombre === sku || EXCLUIDOS.test(nombre)) continue;

    const grupo = grupoDe(nombre, doc.categoriaScrape ?? '');
    const lista = porGrupo.get(grupo) ?? [];

    // Con imagen y en stock primero: son los equipos que mejor vendo.
    const puntaje =
      (doc.imagenesDescargadas?.length ? 2 : 0) +
      (doc.datosCrudos?.enStock ? 1 : 0) +
      (doc.beneficios?.length ? 1 : 0);

    lista.push({ doc, nombre, grupo, puntaje });
    porGrupo.set(grupo, lista);
  }

  let publicados = 0;
  for (const [grupo, limite] of Object.entries(LIMITE_POR_GRUPO)) {
    const candidatos = (porGrupo.get(grupo) ?? [])
      .sort((a, b) => b.puntaje - a.puntaje)
      .slice(0, limite);

    console.log(`\n${grupo.toUpperCase()} (${candidatos.length} equipos)`);

    for (const { doc, nombre, puntaje } of candidatos) {
      const beneficios = beneficiosDe(
        nombre,
        doc.datosCrudos?.descripcionCorta ?? doc.datosCrudos?.descripcionLarga,
      );
      const recomendado = puntaje >= 3;

      console.log(
        `  - ${nombre.slice(0, 62).padEnd(62)} ${doc.datosCrudos?.sku ?? ''} ${
          recomendado ? "[recomendado]" : ""
        }`,
      );
      if (beneficios.length) console.log(`      · ${beneficios.join(' · ')}`);

      if (!dryRun) {
        await col.updateOne(
          { _id: doc._id },
          {
            $set: {
              visibleEnWeb: true,
              recomendado,
              beneficios,
            },
          },
        );
      }
      publicados++;
    }
  }

  console.log(
    `\n${dryRun ? 'Simulación: ' : ''}${publicados} equipos publicados en el catálogo público.`,
  );
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
