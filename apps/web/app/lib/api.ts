import { getToken } from "./auth";

export const API_URL = "/api";

export type Product = {
  id: number;
  storeId: string;
  name: string;
  sku: string;
  category: string;
  costPrice: number;
  regularPrice: number;
  precioProveedor?: number;
  price: number;
  stock: number;
  imageUrl: string | null;
  fuente?: string;
  moneda?: string;
  enStock?: boolean;
  unidad?: string;
  metros?: number;
  precioMetro?: number;
};

export type CatalogoPrecioVentaTipo = "fijo" | "porcentaje";

export type CatalogoImagen = {
  key: string;
  url: string;
  originalName: string;
  accessUrl?: string;
};

export type Client = {
  id: string;
  storeId: string;
  name: string;
  email: string | null;
  phone: string | null;
  ci: string | null;
};

export const USER_ROLES = ["root", "admin", "ventas"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type SystemUser = {
  id: string;
  storeId: string;
  name: string;
  alias: string | null;
  phone: string | null;
  email: string;
  role: UserRole;
  createdAt: string | null;
};

export type SaleItem = {
  id: string;
  productId: number | null;
  fuente: string | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  /** Precio de proveedor vigente al momento de vender */
  precioProveedor?: number;
  subtotal: number;
};

export type Sale = {
  id: string;
  storeId: string;
  number: string;
  followNumber: number | null;
  /** Código corto alfanumérico que ve el cliente (ej: "xcvg45"). */
  code: string | null;
  clientId: string | null;
  createdBy: string | null;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  createdAt: string;
};

export type QuoteItem = {
  productId: number | null;
  fuente: string | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
  /** Precio de proveedor vigente al momento de cotizar */
  precioProveedor?: number;
  subtotal: number;
};

export type QuoteStatus =
  | "borrador"
  | "enviada"
  | "aceptada"
  | "perdida"
  | "vencida";

export type Quote = {
  id: string;
  storeId: string;
  number: string;
  followNumber: number | null;
  /** Código corto alfanumérico que ve el cliente (ej: "xcvg45"). */
  code: string | null;
  clientId: string | null;
  clientName: string;
  createdBy: string | null;
  items: QuoteItem[];
  subtotal: number;
  discount: number;
  total: number;
  validDays: number;
  expiresAt: string;
  status: QuoteStatus;
  createdAt: string;
};

export type KitItem = {
  id: string;
  kitId: string;
  productId: number | null;
  fuente: string | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
  /** Precio de proveedor vigente al momento de armar el kit */
  precioProveedor?: number;
  moneda: string;
  unidad: string | null;
};

export type Kit = {
  id: string;
  storeId: string;
  name: string;
  description: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  priceOverride: number | null;
  /** Etiquetas de "tipo de lugar": hogar | negocio | exterior */
  escenarios: string[];
  items: KitItem[];
  subtotal: number;
  createdAt: string;
  updatedAt: string;
};

export type Store = {
  id: string;
  name: string;
  currency: string;
  taxRate: number;
  lowStockThreshold: number;
};

export type DashboardSummary = {
  store: Store;
  products: {
    total: number;
    lowStock: number;
    /** Productos agotados (stock 0): no se listan en "Stock bajo". */
    outOfStock: number;
    inventoryValue: number;
    stockValue: number;
  };
  clients: { total: number };
  sales: {
    total: number;
    todayCount: number;
    todayRevenue: number;
    revenue: number;
  };
  quotes: { total: number; pending: number };
  lowStockProducts: Product[];
  recentSales: Sale[];
  recentQuotes: Quote[];
};

export type ScrapedProduct = {
  _id: string;
  fuente: string;
  categoriaScrape: string;
  fechaScrape: string;
  urlOriginal: string;
  datosCrudos: {
    idExterno: number;
    nombre: string;
    nombreEditado?: boolean;
    sku: string;
    precioRegular: number;
    precioOferta: number;
    precioProveedor?: number;
    precioMetro?: number;
    unidad?: string;
    metros?: number;
    moneda: string;
    enStock: boolean;
    stockCantidad: number;
    stockTexto: string;
    marca: string;
    categorias: string[];
    tags: string[];
    descripcionCorta: string;
    descripcionLarga: string;
  };
  imagenesDescargadas: { key: string; originalUrl: string }[];
  importadoAPostgres: boolean;
  postgresProductId: number | null;
  historialPrecios: {
    fecha: string;
    precioRegular: number;
    precioOferta: number;
  }[];
  descartado: boolean;
  notas: string;
  /** Visible en el catálogo público de la web */
  visibleEnWeb?: boolean;
  /** Destacado como recomendado en la web pública */
  recomendado?: boolean;
  /** 3 beneficios en lenguaje sencillo para el visitante */
  beneficios?: string[];
};

export type ScrapingStats = {
  total: number;
  importados: number;
  descartados: number;
  pendientes: number;
  porFuente: { _id: string; count: number }[];
};

export type ScrapingRun = {
  _id: string;
  fuente: string;
  categoria: string;
  status: string;
  totalEncontrados: number;
  nuevosGuardados: number;
  imagenesDescargadas: number;
  errorMensaje: string;
  inicioEn: string;
  finEn: string | null;
};

const baseHeaders: Record<string, string> = {
  "Content-Type": "application/json",
};

/**
 * Extrae el mensaje de error de una respuesta fallida.
 *
 * El backend puede responder con JSON ({ message }) o con texto plano
 * ("Internal Server Error" cuando NestJS revienta, o el HTML de error del
 * proxy). Antes se hacia JSON.parse(body) a pelo y eso tiraba
 * "Unexpected token 'I'" al visitante, tapando el error real.
 */
function errorMessage(body: string, fallback: string): string {
  const texto = body.trim();
  if (!texto) return fallback;
  try {
    const parsed = JSON.parse(texto) as { message?: string | string[] };
    if (Array.isArray(parsed.message)) return parsed.message.join(", ");
    if (typeof parsed.message === "string" && parsed.message) return parsed.message;
  } catch {
    // No es JSON: se usa el texto plano, recortado.
  }
  // Si viene HTML (proxy o pagina de error), se muestra el status.
  if (texto.startsWith("<")) return fallback;
  return texto.length > 300 ? `${texto.slice(0, 300)}…` : texto;
}

/**
 * Mensaje para el visitante cuando el backend no responde.
 * El proxy de Next devuelve "Internal Server Error" en texto plano cuando
 * la API esta caida, asi que se traduce a algo entendible.
 */
export function friendlyError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/internal server error|bad gateway|service unavailable|gateway time-?out/i.test(raw)) {
    return "El servidor no está disponible en este momento. Intentá de nuevo en unos minutos.";
  }
  if (/failed to fetch|networkerror|load failed|econnrefused/i.test(raw)) {
    return "No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.";
  }
  return raw;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${url}`, {
    ...init,
    headers: {
      ...baseHeaders,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(errorMessage(body, res.statusText || "Error en la solicitud"));
  }
  const text = await res.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("Respuesta inválida del servidor");
  }
}

export async function getProducts(
  q?: string,
  category?: string,
): Promise<Product[]> {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  const qs = params.toString();
  return request(`/products${qs ? `?${qs}` : ""}`);
}

export async function createProduct(input: {
  name: string;
  price: number;
  regularPrice?: number;
  precioProveedor?: number;
  sku?: string;
  category?: string;
  costPrice?: number;
  stock?: number;
}): Promise<Product> {
  return request("/products", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateProduct(
  id: number,
  input: Partial<{
    name: string;
    price: number;
    regularPrice: number;
    precioProveedor: number;
    sku: string;
    category: string;
    costPrice: number;
    stock: number;
  }>,
): Promise<Product> {
  return request(`/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function adjustStock(
  id: number,
  adjustment: number,
): Promise<Product> {
  return request(`/products/${id}/stock`, {
    method: "PATCH",
    body: JSON.stringify({ adjustment }),
  });
}

export async function deleteProduct(id: number): Promise<void> {
  await request(`/products/${id}`, { method: "DELETE" });
}

export async function uploadProductImage(
  id: number,
  file: File,
): Promise<Product> {
  const token = getToken();
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}/products/${id}/image`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(errorMessage(body, res.statusText || "Error en la solicitud"));
  }
  return res.json();
}

export async function getClients(): Promise<Client[]> {
  return request("/clients");
}

export async function createClient(input: {
  name: string;
  email?: string;
  phone?: string;
  ci?: string;
}): Promise<Client> {
  return request("/clients", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateClient(
  id: string,
  input: { name: string; email: string; phone: string; ci?: string },
): Promise<Client> {
  return request(`/clients/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteClient(id: string): Promise<void> {
  await request(`/clients/${id}`, { method: "DELETE" });
}

export async function getUsers(): Promise<SystemUser[]> {
  return request("/auth/users");
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
  alias?: string;
  phone?: string;
}): Promise<SystemUser> {
  return request("/auth/users", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateUser(
  id: string,
  input: {
    name?: string;
    email?: string;
    role?: UserRole;
    alias?: string;
    phone?: string;
    password?: string;
  },
): Promise<SystemUser> {
  return request(`/auth/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteUser(id: string): Promise<void> {
  await request(`/auth/users/${id}`, { method: "DELETE" });
}

export async function getSales(): Promise<Sale[]> {
  return request("/sales");
}

export async function getSale(id: string): Promise<Sale> {
  return request(`/sales/${id}`);
}

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export async function getSalesPage(input?: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<Paginated<Sale>> {
  const params = new URLSearchParams();
  if (input?.page != null) params.set("page", String(input.page));
  if (input?.limit != null) params.set("limit", String(input.limit));
  if (input?.search != null && input.search.trim() !== "") {
    params.set("search", input.search.trim());
  }
  return request(`/sales?${params.toString()}`);
}

export type VentaProducto = {
  id: number;
  fuente: string;
  nombre: string;
  sku: string;
  marca: string;
  categoria: string;
  precioVenta: number | null;
  precioRegular: number | null;
  precioProveedor: number | null;
  moneda: string;
  stock: number | null;
  enStock: boolean;
  imagenUrl: string | null;
  unidad: string | null;
  metros: number | null;
  precioMetro: number | null;
};

export type VentaCatalogo = {
  products: VentaProducto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  categorias: string[];
};

export async function getVentaProductos(params: {
  buscar?: string;
  fuente?: string;
  categoria?: string;
  conStock?: boolean;
  page?: number;
  limit?: number;
}): Promise<VentaCatalogo> {
  const searchParams = new URLSearchParams();
  if (params.buscar) searchParams.set("buscar", params.buscar);
  if (params.fuente) searchParams.set("fuente", params.fuente);
  if (params.categoria) searchParams.set("categoria", params.categoria);
  if (params.conStock) searchParams.set("conStock", "true");
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  const qs = searchParams.toString();
  return request(`/venta/productos${qs ? `?${qs}` : ""}`);
}

export function ventaProductoToProduct(vp: VentaProducto): Product {
  return {
    id: vp.id,
    storeId: "",
    name: vp.nombre,
    sku: vp.sku,
    category: vp.categoria,
    costPrice: vp.precioRegular ?? 0,
    regularPrice: vp.precioRegular ?? 0,
    precioProveedor: vp.precioProveedor ?? 0,
    price: vp.precioVenta ?? 0,
    stock: vp.stock ?? 0,
    imageUrl: vp.imagenUrl,
    fuente: vp.fuente,
    moneda: vp.moneda,
    enStock: vp.enStock,
    unidad: vp.unidad ?? undefined,
    metros: vp.metros ?? undefined,
    precioMetro: vp.precioMetro ?? undefined,
  };
}

export async function createSale(input: {
  clientId?: string;
  discount?: number;
  items: {
    productId?: number;
    fuente?: string;
    quantity: number;
    nombre?: string;
    sku?: string;
    precio?: number;
  }[];
}): Promise<Sale> {
  return request("/sales", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function getQuotes(): Promise<Quote[]> {
  return request("/quotes");
}

export async function getQuote(id: string): Promise<Quote> {
  return request(`/quotes/${id}`);
}

export async function getQuotesPage(input?: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<Paginated<Quote>> {
  const params = new URLSearchParams();
  if (input?.page != null) params.set("page", String(input.page));
  if (input?.limit != null) params.set("limit", String(input.limit));
  if (input?.search != null && input.search.trim() !== "") {
    params.set("search", input.search.trim());
  }
  return request(`/quotes?${params.toString()}`);
}

export async function createQuote(input: {
  clientId?: string;
  clientName?: string;
  discount?: number;
  validDays?: number;
  items: {
    productId?: number;
    fuente?: string;
    quantity: number;
    nombre?: string;
    sku?: string;
    precio?: number;
  }[];
}): Promise<Quote> {
  return request("/quotes", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateQuoteStatus(
  id: string,
  status: QuoteStatus,
): Promise<Quote> {
  return request(`/quotes/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function convertQuoteToSale(
  id: string,
): Promise<{ sale: Sale; quote: Quote }> {
  return request(`/quotes/${id}/convert`, { method: "POST" });
}

/**
 * Tema activo de la web. Se lee del DOM porque el atributo `data-theme` ya
 * está aplicado por el ThemeProvider (incluso antes de hidratar).
 * Se usa para que el PDF salga con el header claro u oscuro según la pantalla.
 */
export function currentTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

export async function generateQuotePdf(
  id: string,
): Promise<{ key: string; quoteNumber: string }> {
  return request(`/quotes/${id}/pdf?theme=${currentTheme()}`, { method: "POST" });
}

export async function downloadQuotePdf(id: string): Promise<string> {
  const token = getToken();
  const res = await fetch(
    `${API_URL}/quotes/${id}/pdf?theme=${currentTheme()}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );
  if (!res.ok) {
    throw new Error("No se pudo descargar el PDF");
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function generateSalePdf(
  id: string,
): Promise<{ key: string; saleNumber: string }> {
  return request(`/sales/${id}/pdf?theme=${currentTheme()}`, { method: "POST" });
}

export async function downloadSalePdf(id: string): Promise<string> {
  const token = getToken();
  const res = await fetch(`${API_URL}/sales/${id}/pdf?theme=${currentTheme()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error("No se pudo descargar el PDF");
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadQuoteImage(
  id: string,
  format: "jpg" | "png" = "jpg",
): Promise<{ url: string; filename: string }> {
  const token = getToken();
  const res = await fetch(
    `${API_URL}/quotes/${id}/image?format=${format}&theme=${currentTheme()}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );
  if (!res.ok) {
    throw new Error("No se pudo generar la imagen");
  }
  const blob = await res.blob();
  const filename = filenameFromDisposition(res.headers.get("Content-Disposition"));
  return { url: URL.createObjectURL(blob), filename };
}

export async function downloadSaleImage(
  id: string,
  format: "jpg" | "png" = "jpg",
): Promise<{ url: string; filename: string }> {
  const token = getToken();
  const res = await fetch(
    `${API_URL}/sales/${id}/image?format=${format}&theme=${currentTheme()}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );
  if (!res.ok) {
    throw new Error("No se pudo generar la imagen");
  }
  const blob = await res.blob();
  const filename = filenameFromDisposition(res.headers.get("Content-Disposition"));
  return { url: URL.createObjectURL(blob), filename };
}

function filenameFromDisposition(header: string | null): string {
  if (!header) return "documento";
  const match = /filename="?([^";]+)"?/i.exec(header);
  return match ? match[1] : "documento";
}

export function downloadBlobAsFile(url: string, filename: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function downloadQuoteExcel(id: string): Promise<string> {
  const token = getToken();
  const res = await fetch(`${API_URL}/quotes/${id}/excel`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error("No se pudo descargar el Excel");
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadQuoteXml(id: string): Promise<string> {
  const token = getToken();
  const res = await fetch(`${API_URL}/quotes/${id}/xml`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error("No se pudo descargar el XML");
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadSaleExcel(id: string): Promise<string> {
  const token = getToken();
  const res = await fetch(`${API_URL}/sales/${id}/excel`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error("No se pudo descargar el Excel");
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadSaleXml(id: string): Promise<string> {
  const token = getToken();
  const res = await fetch(`${API_URL}/sales/${id}/xml`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error("No se pudo descargar el XML");
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

// --- Kits ---

export type KitItemInput = {
  productId?: number;
  fuente?: string;
  quantity: number;
  nombre?: string;
  sku?: string;
  precio?: number;
};

export async function getKits(): Promise<Kit[]> {
  return request("/kits");
}

export async function createKit(input: {
  name: string;
  description?: string;
  priceOverride?: number;
  escenarios?: string[];
  items: KitItemInput[];
}): Promise<Kit> {
  return request("/kits", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateKit(
  id: string,
  input: Partial<{
    name: string;
    description: string | null;
    priceOverride: number | null;
    escenarios: string[];
    items: KitItemInput[];
  }>,
): Promise<Kit> {
  return request(`/kits/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteKit(id: string): Promise<void> {
  await request(`/kits/${id}`, { method: "DELETE" });
}

export async function uploadKitImage(id: string, file: File): Promise<Kit> {
  const token = getToken();
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}/kits/${id}/image`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(errorMessage(body, res.statusText || "Error en la solicitud"));
  }
  return res.json();
}

export async function getDashboard(): Promise<DashboardSummary> {
  return request("/dashboard");
}

// --- Catalogo ---

export interface CatalogoProducto {
  id?: number;
  catalogoId?: number;
  nombre: string | null;
  descripcion: string | null;
  marca: string | null;
  modelo: string | null;
  categoria: string | null;
  canales: number | null;
  precio: number | null;
  precioVentaTipo?: CatalogoPrecioVentaTipo | null;
  precioVentaValor?: number | null;
  precioVenta?: number | null;
  moneda: string | null;
  imagenes?: CatalogoImagen[];
  imagenUrl?: string | null;
}

export interface CatalogoData {
  catalogo: {
    nombre: string;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  productos: CatalogoProducto[];
}

export async function getCatalogo(
  buscar?: string,
  marca?: string,
  categoria?: string,
  page?: number,
  limit?: number,
): Promise<CatalogoData> {
  const params = new URLSearchParams();
  if (buscar) params.set("buscar", buscar);
  if (marca) params.set("marca", marca);
  if (categoria) params.set("categoria", categoria);
  if (page) params.set("page", String(page));
  if (limit) params.set("limit", String(limit));
  const qs = params.toString();
  return request(`/catalogo${qs ? `?${qs}` : ""}`);
}

export async function importCatalogoFromJson(): Promise<{
  imported: number;
  skipped: number;
  total: number;
}> {
  return request("/catalogo/import", { method: "POST" });
}

export async function createProducto(input: Partial<{
  nombre: string;
  descripcion: string | null;
  marca: string | null;
  modelo: string | null;
  categoria: string | null;
  canales: number | null;
  precio: number | null;
  precioVentaTipo: CatalogoPrecioVentaTipo | null;
  precioVentaValor: number | null;
  moneda: string | null;
}>): Promise<CatalogoProducto> {
  return request("/catalogo/productos", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateProducto(
  id: number,
  input: Partial<{
    nombre: string | null;
    descripcion: string | null;
    marca: string | null;
    modelo: string | null;
    categoria: string | null;
    canales: number | null;
    precio: number | null;
    precioVentaTipo: CatalogoPrecioVentaTipo | null;
    precioVentaValor: number | null;
    moneda: string | null;
  }>,
): Promise<CatalogoProducto> {
  return request(`/catalogo/productos/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function uploadCatalogoImagenes(
  id: number,
  files: File[],
): Promise<CatalogoProducto> {
  const token = getToken();
  const form = new FormData();
  for (const file of files) {
    form.append("files", file);
  }
  const res = await fetch(`${API_URL}/catalogo/productos/${id}/imagenes`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(errorMessage(body, res.statusText || "Error en la solicitud"));
  }
  return res.json();
}

export async function deleteCatalogoImagen(
  id: number,
  key: string,
): Promise<CatalogoProducto> {
  const params = new URLSearchParams();
  params.set("key", key);
  return request(`/catalogo/productos/${id}/imagenes?${params.toString()}`, {
    method: "DELETE",
  });
}

export async function deleteProducto(id: number): Promise<void> {
  await request(`/catalogo/productos/${id}`, { method: "DELETE" });
}

// --- Scraping ---

export async function getScrapedProducts(params: {
  fuente?: string;
  categoria?: string;
  importado?: string;
  descartado?: string;
  conStock?: boolean;
  buscar?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: ScrapedProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const searchParams = new URLSearchParams();
  if (params.fuente) searchParams.set("fuente", params.fuente);
  if (params.categoria) searchParams.set("categoria", params.categoria);
  if (params.importado) searchParams.set("importado", params.importado);
  if (params.descartado) searchParams.set("descartado", params.descartado);
  if (params.conStock) searchParams.set("conStock", "true");
  if (params.buscar) searchParams.set("buscar", params.buscar);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  const qs = searchParams.toString();
  return request(`/scraping/products${qs ? `?${qs}` : ""}`);
}

export async function getScrapedProduct(
  id: string,
): Promise<ScrapedProduct> {
  return request(`/scraping/products/${id}`);
}

export async function createScrapedProduct(input: {
  nombre: string;
  sku?: string;
  marca?: string;
  categoria?: string;
  precioRegular?: number;
  precioOferta?: number;
  precioProveedor?: number;
  precioMetro?: number;
  unidad?: string;
  metros?: number;
  moneda?: string;
  stockCantidad?: number;
  descripcionCorta?: string;
}): Promise<ScrapedProduct> {
  return request("/scraping/manual", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function importScrapedToPostgres(
  id: string,
  overrides?: {
    name?: string;
    sku?: string;
    category?: string;
    costPrice?: number;
    regularPrice?: number;
    precioProveedor?: number;
    price?: number;
    stock?: number;
  },
): Promise<{ postgresProduct: Product; scrapedProduct: ScrapedProduct }> {
  return request(`/scraping/products/${id}/import`, {
    method: "POST",
    body: JSON.stringify(overrides ?? {}),
  });
}

export async function discardScrapedProduct(
  id: string,
  descartado: boolean,
): Promise<ScrapedProduct> {
  return request(`/scraping/products/${id}/discard`, {
    method: "PATCH",
    body: JSON.stringify({ descartado }),
  });
}

export async function updateScrapedNotes(
  id: string,
  notas: string,
): Promise<ScrapedProduct> {
  return request(`/scraping/products/${id}/notes`, {
    method: "PATCH",
    body: JSON.stringify({ notas }),
  });
}

export async function updateScrapedPrecio(
  id: string,
  data: {
    precioOferta?: number;
    precioRegular?: number;
    precioProveedor?: number;
    stockCantidad?: number;
    precioMetro?: number;
  },
): Promise<ScrapedProduct> {
  return request(`/scraping/products/${id}/precio`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function updateScrapedPublico(
  id: string,
  data: {
    visibleEnWeb?: boolean;
    recomendado?: boolean;
    beneficios?: string[];
  },
): Promise<ScrapedProduct> {
  return request(`/scraping/products/${id}/publico`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteScrapedProduct(id: string): Promise<void> {
  await request(`/scraping/products/${id}`, { method: "DELETE" });
}

export async function updateScrapedNombre(
  id: string,
  nombre: string,
): Promise<ScrapedProduct> {
  return request(`/scraping/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ nombre }),
  });
}

export async function uploadScrapedImages(
  id: string,
  files: File[],
): Promise<ScrapedProduct> {
  const token = getToken();
  const form = new FormData();
  for (const file of files) {
    form.append("files", file);
  }
  const res = await fetch(`${API_URL}/scraping/products/${id}/images`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(errorMessage(body, res.statusText || "Error en la solicitud"));
  }
  return res.json();
}

export async function deleteScrapedImage(
  id: string,
  key: string,
): Promise<ScrapedProduct> {
  const params = new URLSearchParams();
  params.set("key", key);
  return request(`/scraping/products/${id}/images?${params.toString()}`, {
    method: "DELETE",
  });
}

export async function getProductImage(
  fuente: string | null,
  idExterno: number,
): Promise<{ imageUrl: string | null }> {
  const params = new URLSearchParams();
  params.set("fuente", fuente ?? "");
  params.set("idExterno", String(idExterno));
  return request(`/venta/imagen?${params.toString()}`);
}

export async function getScrapingStats(): Promise<ScrapingStats> {
  return request("/scraping/stats");
}

export async function getScrapingRuns(): Promise<ScrapingRun[]> {
  return request("/scraping/runs");
}

export function getScrapedImageUrl(key: string): string {
  return `${API_URL}/scraping/images/${encodeURIComponent(key)}`;
}

export function getProductImageUrl(
  imageUrl: string | null,
): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith("http")) return imageUrl;
  return `${API_URL}${imageUrl}`;
}

export function getKitImageUrl(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith("http")) return imageUrl;
  return `${API_URL}${imageUrl}`;
}

export type AuditEntry = {
  id: string;
  actorId: string | null;
  actorName: string;
  action: string;
  entity: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
};

export type AuditActor = {
  actorId: string | null;
  actorName: string;
};

export type AuditResult = {
  total: number;
  page: number;
  limit: number;
  items: AuditEntry[];
  actors: AuditActor[];
};

export async function getAuditoria(params?: {
  actorId?: string;
  action?: string;
  page?: number;
  limit?: number;
}): Promise<AuditResult> {
  const query = new URLSearchParams();
  if (params?.actorId) query.set("actorId", params.actorId);
  if (params?.action) query.set("action", params.action);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const qs = query.toString();
  return request(`/auditoria${qs ? `?${qs}` : ""}`);
}

export function formatMoney(value: number, currency = "BOB"): string {
  try {
    // Sin centavos cuando el importe es entero (Bs 200 en vez de Bs 200,00),
    // pero mostrando siempre los centavos cuando sí los hay (Bs 30,50).
    return new Intl.NumberFormat("es-BO", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    const symbol = currency === "Bs." ? "Bs." : currency;
    const n = Number.isInteger(value) ? String(value) : value.toFixed(2);
    return `${n} ${symbol}`.trim();
  }
}

// --- Public API (no auth required) ---

/**
 * URL absoluta del backend para llamadas desde Server Components.
 * El proxy `/api` (next.config.ts -> localhost:3001) solo existe en el
 * navegador, por lo que en SSR hay que llamar al backend directamente.
 */
export const SERVER_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3001";

export async function getProductImageServer(
  fuente: string | null,
  idExterno: number,
): Promise<{ imageUrl: string | null }> {
  const params = new URLSearchParams();
  params.set("fuente", fuente ?? "");
  params.set("idExterno", String(idExterno));
  const res = await fetch(
    `${SERVER_API_URL}/venta/imagen?${params.toString()}`,
    { headers: { "Content-Type": "application/json" }, cache: "no-store" },
  );
  if (!res.ok) {
    throw new Error(`Error ${res.status} al obtener la imagen del producto`);
  }
  return res.json();
}

export interface PublicStoreInfo {
  name: string;
  currency: string;
  phone?: string;
  email?: string;
  address?: string;
  description?: string;
  subtitle?: string;
  /** Número internacional para enlaces de WhatsApp (wa.me). */
  whatsapp?: string;
}

export interface ContactFormInput {
  name: string;
  email: string;
  phone?: string;
  message: string;
  type: 'instalacion' | 'cotizacion' | 'otro';
}

export interface ContactFormResponse {
  success: boolean;
  message: string;
}

export async function getPublicStoreInfo(): Promise<PublicStoreInfo> {
  return request('/public/store');
}

export async function getPublicKits(): Promise<Kit[]> {
  return request('/public/kits');
}

export async function submitContactForm(input: ContactFormInput): Promise<ContactFormResponse> {
  return request('/public/contact', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// --- Catálogo técnico público (sin precios) ---

export type CatalogGroup = "camaras" | "alarmas" | "acceso" | "accesorios";

export type PublicCatalogItem = {
  id: string;
  sku: string;
  nombre: string;
  descripcion: string | null;
  marca: string | null;
  imagenUrl: string | null;
  grupo: CatalogGroup;
  recomendado: boolean;
  beneficios: string[];
  /** Origen del catálogo maestro (para resolver el producto al cotizar) */
  fuente: string;
  /** idExterno del producto en el catálogo maestro */
  productId: number;
};

export type PublicCatalog = {
  grupos: Array<{ key: CatalogGroup; label: string }>;
  items: PublicCatalogItem[];
};

export async function getPublicCatalog(
  grupo?: CatalogGroup,
): Promise<PublicCatalog> {
  const qs = grupo ? `?grupo=${encodeURIComponent(grupo)}` : "";
  return request(`/public/catalogo${qs}`);
}

// --- Carrito de cotización / solicitudes ---

export type SolicitudItemInput = {
  tipo: "kit" | "producto";
  refId: string;
  nombre: string;
  sku?: string;
  cantidad: number;
  fuente?: string;
  productId?: number;
  imagenUrl?: string;
};

export type SolicitudInput = {
  nombre: string;
  telefono: string;
  email?: string;
  tipoLugar: "hogar" | "negocio" | "exterior" | "otro";
  tieneWifi?: boolean;
  zona: string;
  mensaje?: string;
  items: SolicitudItemInput[];
};

export type Solicitud = {
  id: string;
  storeId: string;
  nombre: string;
  telefono: string;
  email: string | null;
  tipoLugar: string;
  tieneWifi: boolean | null;
  zona: string;
  mensaje: string | null;
  items: unknown;
  estado: "nueva" | "en_revision" | "cotizada" | "descartada";
  notas: string | null;
  quoteId: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function createSolicitud(
  input: SolicitudInput,
): Promise<{ id: string; message: string }> {
  return request("/public/solicitudes", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function getSolicitudes(params?: {
  estado?: string;
  search?: string;
}): Promise<Solicitud[]> {
  const search = new URLSearchParams();
  if (params?.estado) search.set("estado", params.estado);
  if (params?.search) search.set("search", params.search);
  const qs = search.toString();
  return request(`/solicitudes${qs ? `?${qs}` : ""}`);
}

export async function updateSolicitud(
  id: string,
  input: { estado?: Solicitud["estado"]; notas?: string },
): Promise<Solicitud> {
  return request(`/solicitudes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function createQuoteFromSolicitud(
  id: string,
): Promise<Quote> {
  return request(`/solicitudes/${id}/cotizacion`, { method: "POST" });
}
