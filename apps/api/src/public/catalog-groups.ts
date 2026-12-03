/**
 * Agrupación del catálogo técnico público.
 *
 * La web pública (segtecam.space) muestra los equipos en cuatro grupos
 * sencillos, sin jerga: Cámaras, Alarmas y Sensores, Control de Acceso y
 * Accesorios. Este archivo es la única fuente de verdad: lo usan tanto el
 * endpoint público como el script que publica equipos (`scripts/publish-publico.ts`).
 */

export type CatalogGroup = 'camaras' | 'alarmas' | 'acceso' | 'accesorios';

export const CATALOG_GROUPS: Array<{ key: CatalogGroup; label: string }> = [
  { key: 'camaras', label: 'Cámaras' },
  { key: 'alarmas', label: 'Alarmas y Sensores' },
  { key: 'acceso', label: 'Control de Acceso' },
  { key: 'accesorios', label: 'Accesorios' },
];

/** Categorías del scraper que caen en cada grupo (comparación exacta). */
const CATEGORIAS_POR_GRUPO: Array<[string[], CatalogGroup]> = [
  [
    [
      'camaras',
      'camaras_hikvision',
      'camaras_dahua',
      'camaras_wifi',
      'camaras_ip',
    ],
    'camaras',
  ],
  [['alarma', 'alarmas', 'domotica'], 'alarmas'],
  [['acceso', 'acceso_control', 'zkteco'], 'acceso'],
];

/** Palabras clave del nombre que delatan el grupo del equipo. */
const PALABRAS_POR_GRUPO: Array<[RegExp, CatalogGroup]> = [
  [/c[aá]mara|bullet|dome|turret|ptz|domo/i, 'camaras'],
  [/alarma|sirena|detector|pir|central/i, 'alarmas'],
  [
    /control de acceso|turnstile|zkteco|huella|cerradura|llave|teclado de acceso/i,
    'acceso',
  ],
];

/**
 * Determina el grupo público de un equipo.
 *
 * Primero se usa la categoría del scraper (comparada completa: "accesorios"
 * y "accesorios_camaras" son cosas distintas) y, si no alcanza, el nombre.
 */
export function grupoDeCategoria(
  categoria: string | null | undefined,
  nombre?: string | null,
): CatalogGroup {
  const cat = (categoria ?? '').trim().toLowerCase();

  for (const [categorias, grupo] of CATEGORIAS_POR_GRUPO) {
    if (categorias.includes(cat)) return grupo;
  }

  if (nombre) {
    for (const [re, grupo] of PALABRAS_POR_GRUPO) {
      if (re.test(nombre)) return grupo;
    }
  }

  return 'accesorios';
}

/** Orden en que se muestran los grupos (lo primero, lo que más se vende). */
export const ORDEN_GRUPOS: CatalogGroup[] = [
  'camaras',
  'alarmas',
  'acceso',
  'accesorios',
];

/**
 * Nombre limpio para el visitante.
 *
 * El scraper guarda el nombre tal cual viene del proveedor: en MAYÚSCULAS y
 * con códigos dentro ("[AUDIO BIDIRECCIONAL] DVR 4 CANALES TURBOHD+1...").
 * Eso no sirve para una web pública, así que se quitan los corchetes y se
 * pasa a mayúsculas/minúsculas legibles.
 */
export function nombrePublico(nombre: string | null | undefined): string {
  if (!nombre) return '';

  let limpio = nombre
    // Quita bloques entre corchetes: [AUDIO BIDIRECCIONAL], [3K], etc.
    .replace(/\[[^\]]*\]/g, ' ')
    // Quita prefijos de modelo entre paréntesis al final: (DH-XVR1B04-I/T)
    .replace(/\s*\([^)]*\)\s*$/, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!limpio) limpio = nombre.trim();

  // Todo en mayúsculas pasa a "Sentence case" (Title Case suave).
  const esMayusculas =
    limpio === limpio.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{4,}/.test(limpio);

  if (esMayusculas) {
    limpio = limpio
      .toLowerCase()
      .replace(/(^|[\s(\-/])([a-záéíóúñ])/g, (_, sep: string, letra: string) =>
        `${sep}${letra.toUpperCase()}`,
      )
      // Siglas y unidades que deben quedar en mayúscula.
      .replace(/\b(Mp|Hd|Tvi|Ahd|Cctv|Xvr|Nvr|Dvr|PoE|Wi-?Fi|Ip|Ir|Uhd|Hdmi|Usb|Led|Amp|Vdc|Mbps|Gb)\b/g, (m) =>
        m.toUpperCase(),
      );
  }

  return limpio;
}
