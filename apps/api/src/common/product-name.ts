/**
 * Nombre legible para mostrar de un producto del catálogo.
 *
 * Problema: el scraper a veces guarda como "nombre" solo el modelo/código
 * del equipo ("DH-XVR5104HS-I3", igual al SKU). Eso en POS/cotizaciones se
 * lee como un código, no como un producto. El SKU sigue siendo el código;
 * el nombre debe decir qué es: marca + descripción/categoría + modelo.
 *
 * Ej.: nombre "DH-XVR5104HS-I3" (marca dahua, desc "GRABADOR PENTAHIBRIDO
 * DE 4CH *...") → "Dahua Grabador pentahíbrido de 4ch DH-XVR5104HS-I3".
 */

const CATEGORY_LABELS: Record<string, string> = {
  xvr: 'Grabador XVR',
  dvr: 'Grabador DVR',
  nvr: 'Grabador NVR',
  camaras: 'Cámara',
  camara: 'Cámara',
  alarmas: 'Alarma',
  alarma: 'Alarma',
  acceso: 'Control de acceso',
  'control de acceso': 'Control de acceso',
  discos: 'Disco duro',
  disco: 'Disco duro',
  'discos duros': 'Disco duro',
  cables: 'Cable',
  cableado: 'Cable',
  energia: 'Energía',
  routers: 'Router',
  router: 'Router',
  switches: 'Switch',
  switch: 'Switch',
  computadoras: 'Computadora',
  domotica: 'Domótica',
  gadgets: 'Gadget',
  outlet: 'Outlet',
  accesorios: 'Accesorio',
  accesorio: 'Accesorio',
};

const BRAND_LABELS: Record<string, string> = {
  hikvision: 'Hikvision',
  dahua: 'Dahua',
  imou: 'Imou',
  unv: 'Uniview',
  uniview: 'Uniview',
  ezviz: 'Ezviz',
  'tp-link': 'TP-Link',
  tplink: 'TP-Link',
  huawei: 'Huawei',
  xiaomi: 'Xiaomi',
  seagate: 'Seagate',
  'western digital': 'WD',
  wd: 'WD',
};

/** ¿El nombre es solo un código/modelo (sin palabras legibles)? */
export function isCodeOnlyName(
  nombre: string | null | undefined,
  sku?: string | null,
): boolean {
  const n = (nombre ?? '').trim();
  if (!n) return true;
  const s = (sku ?? '').trim();
  if (s && n.toLowerCase() === s.toLowerCase()) return true;
  // Sin espacios, con dígitos: parece modelo ("DH-XVR5104HS-I3"), no nombre.
  return !/\s/.test(n) && /[0-9]/.test(n) && n.length <= 40;
}

function sentenceCase(texto: string): string {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  const esMayusculas =
    limpio === limpio.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{4,}/.test(limpio);
  if (!esMayusculas) return limpio;
  return limpio
    .toLowerCase()
    .replace(/(^|[\s(\-/])([a-záéíóúñ])/g, (_, sep: string, letra: string) =>
      `${sep}${letra.toUpperCase()}`,
    )
    .replace(
      /\b(Mp|Hd|Tvi|Ahd|Cctv|Xvr|Nvr|Dvr|PoE|Wi-?Fi|Ip|Ir|Uhd|Hdmi|Usb|Led|Amp|Vdc|Mbps|Gb|Hdd|Ptz|Ai)\b/g,
      (m) => m.toUpperCase(),
    );
}

function marcaBonita(marca?: string | null): string {
  const m = (marca ?? '').trim();
  if (!m) return '';
  return BRAND_LABELS[m.toLowerCase()] ?? m.charAt(0).toUpperCase() + m.slice(1).toLowerCase();
}

/** Primer tramo legible de la descripción (hasta el primer separador). */
function descripcionLegible(descripcion?: string | null): string {
  if (!descripcion) return '';
  let primerTramo = descripcion
    .split(/[|•*\n]/)[0]
    .replace(/\s*Código:.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Sin esto, el "nombre" arrastra media ficha técnica ("... //2unds X Caja").
  if (primerTramo.length > 56) {
    const cortado = primerTramo.slice(0, 56);
    primerTramo = cortado.slice(0, cortado.lastIndexOf(' ')).trim();
  }
  return primerTramo.length >= 12 ? sentenceCase(primerTramo) : '';
}

function categoriaLegible(categoria?: string | null): string {
  const c = (categoria ?? '').trim().toLowerCase();
  if (!c) return '';
  return CATEGORY_LABELS[c] ?? sentenceCase(categoria ?? '');
}

export function nombrePresentable(input: {
  nombre?: string | null;
  sku?: string | null;
  marca?: string | null;
  categoriaScrape?: string | null;
  descripcionCorta?: string | null;
}): string {
  const nombre = (input.nombre ?? '').trim();
  if (!isCodeOnlyName(nombre, input.sku)) {
    return nombre.replace(/\s+/g, ' ');
  }

  const base =
    descripcionLegible(input.descripcionCorta) ||
    categoriaLegible(input.categoriaScrape);

  // Token de modelo a mostrar al final: el nombre-código si lo hay y es
  // "largo" (descarta SKUs internos cortos como "0165").
  const nombreEsCodigo = nombre && !/\s/.test(nombre) && nombre.length >= 4;
  const skuUtil = (input.sku ?? '').trim();
  const codigo = nombreEsCodigo
    ? nombre
    : skuUtil.length >= 4
      ? skuUtil
      : '';

  const marca = marcaBonita(input.marca);
  const partes: string[] = [];
  if (base) {
    if (marca && !base.toLowerCase().startsWith(marca.toLowerCase())) {
      partes.push(marca);
    }
    partes.push(base);
  } else if (marca) {
    partes.push(marca);
  }
  if (codigo && !base.toLowerCase().includes(codigo.toLowerCase())) {
    partes.push(codigo);
  }

  const compuesto = partes.join(' ').replace(/\s+/g, ' ').trim();
  if (!compuesto) return nombre || skuUtil || 'Producto';
  if (compuesto.length <= 90) return compuesto;
  const cortado = compuesto.slice(0, 90);
  return `${cortado.slice(0, cortado.lastIndexOf(' ')).trim()}…`;
}

/** SKU canónico para comparar equipos entre tiendas: mayúsculas, sin el
 * prefijo de marca DH-/DHI- (una tienda lo omite: "DH-XVR1B04-I/T" en una,
 * "XVR1B04-I/T" en la otra, es el mismo equipo). Devuelve null si el SKU es
 * corto o solo numérico (códigos internos tipo "0165"): esos no agrupan. */
export function canonicalSkuKey(sku: string | null | undefined): string | null {
  let s = (sku ?? '').trim().toUpperCase().replace(/\s+/g, '-');
  if (s.startsWith('DHI-')) s = s.slice(4);
  else if (s.startsWith('DH-')) s = s.slice(3);
  s = s.replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
  return s.length >= 4 && /[A-Z]/.test(s) ? s : null;
}

function withoutAudioSegment(canonical: string): string {
  return canonical.replace(/-A-(?=[0-9])/g, '-');
}

const BRAND_WORDS =
  /\b(DAHUA|HIKVISION|IMOU|UNV|UNIVIEW|EZVIZ|HUAWEI|XIAOMI|SEAGATE|WESTERN\s*DIGITAL|WD|TP-LINK|TPLINK)\b/g;

/** Nombre sin modelo ni marca, para comparar si dos fichas hablan de lo mismo. */
function nameCoreKey(input: {
  nombre?: string | null;
  sku?: string | null;
}): string {
  const sku = (input.sku ?? '').trim().toUpperCase();
  const base = canonicalSkuKey(input.sku) ?? '';
  let s = (input.nombre ?? '').toUpperCase();
  for (const token of new Set([sku, base, withoutAudioSegment(base)])) {
    if (token) s = s.split(token).join(' ');
  }
  s = s
    .replace(BRAND_WORDS, ' ')
    .replace(/[^A-ZÁÉÍÓÚÑ0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length >= 8 ? s : '';
}

type EquipmentFields = {
  sku?: string | null;
  nombre?: string | null;
};

/**
 * ¿Dos fichas son el mismo equipo? Sí si comparten SKU canónico, o si sus
 * SKUs solo difieren en el segmento "-A-" (audio) **y** además el nombre
 * normalizado coincide (si una dice "CON AUDIO" y la otra no, son variantes
 * distintas y no se fusionan).
 */
export function sameEquipment(
  a: EquipmentFields,
  b: EquipmentFields,
): boolean {
  const ka = canonicalSkuKey(a.sku);
  const kb = canonicalSkuKey(b.sku);
  if (!ka || !kb) return false;
  if (ka === kb) return true;
  if (withoutAudioSegment(ka) !== withoutAudioSegment(kb)) return false;
  const na = nameCoreKey(a);
  return na.length > 0 && na === nameCoreKey(b);
}

/** Agrupa ítems que representan el mismo equipo (unión por sameEquipment). */
export function groupByEquipment<T>(
  items: T[],
  fields: (item: T) => EquipmentFields,
): T[][] {
  const parent = items.map((_, i) => i);
  const find = (x: number): number => {
    let root = x;
    while (parent[root] !== root) root = parent[root];
    while (parent[x] !== root) {
      const next = parent[x];
      parent[x] = root;
      x = next;
    }
    return root;
  };
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (sameEquipment(fields(items[i]), fields(items[j]))) {
        parent[find(i)] = find(j);
      }
    }
  }
  const groups = new Map<number, T[]>();
  items.forEach((item, i) => {
    const root = find(i);
    const group = groups.get(root);
    if (group) group.push(item);
    else groups.set(root, [item]);
  });
  return [...groups.values()];
}
