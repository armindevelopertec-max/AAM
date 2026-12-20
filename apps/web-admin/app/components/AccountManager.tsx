"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthProvider";
import { useCartStore } from "./CartStore";
import type { CartLine } from "./CartDrawer";
import Modal from "./ui/Modal";
import Pagination from "./ui/Pagination";
import PageHeader from "./ui/PageHeader";
import SearchField from "./ui/SearchField";
import { btnAmber, btnPrimary, btnSecondary } from "./ui/buttons";
import { CartIcon, EyeIcon } from "./ui/icons";
import { roleLabels } from "./users/shared";
import { formatDateTime } from "../lib/format";
import {
  formatMoney,
  getClients,
  getProductImage,
  getQuotes,
  getSales,
  getUsers,
  type Client,
  type Quote,
  type QuoteStatus,
  type Sale,
  type SystemUser,
  type UserRole,
} from "../lib/api";

const PAGE_SIZE = 10;

type AccountUser = {
  id: string;
  name: string;
  alias?: string | null;
  phone?: string | null;
  email: string;
  role: string;
};

type DocItem = {
  productId: number | null;
  fuente?: string | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  originalPrice?: number;
  precioProveedor?: number;
};

type Detail = { kind: "quote"; doc: Quote } | { kind: "sale"; doc: Sale };

const STATUS_LABELS: Record<QuoteStatus, string> = {
  borrador: "Borrador",
  enviada: "Enviada",
  aceptada: "Aceptada",
  perdida: "Perdida",
  vencida: "Vencida",
};

const STATUS_CLASSES: Record<QuoteStatus, string> = {
  borrador: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  enviada: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",
  aceptada: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
  perdida: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400",
  vencida: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
};

function StatusPill({ status }: { status: QuoteStatus }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASSES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Perfil de una cuenta con sus cotizaciones y ventas.
 * Sin `userId` muestra la sesión actual ("Mi cuenta"); con `userId` muestra la
 * ficha de otro usuario (solo root). El dueño de cada documento es
 * `createdById`, así que el filtro es el mismo que aplica la API por rol.
 * Los ítems se cargan en el carrito existente para crear cotizaciones/ventas
 * con el catálogo de siempre.
 */
export default function AccountManager({ userId }: { userId?: string }) {
  const router = useRouter();
  const { user: me, loading: authLoading } = useAuth();
  const { loadLinesToCart, openDock } = useCartStore();

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [fetchedUser, setFetchedUser] = useState<SystemUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  const [tab, setTab] = useState<"cotizaciones" | "ventas">("cotizaciones");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<Detail | null>(null);

  const meId = me?.id;
  const meRole = me?.role;
  const forbidden = Boolean(userId && me && meRole !== "root");
  const target: AccountUser | null = userId
    ? (fetchedUser ?? null)
    : (me ?? null);

  useEffect(() => {
    if (!meId || forbidden) return;
    let active = true;
    Promise.all([
      getQuotes(),
      getSales(),
      getClients(),
      userId ? getUsers() : Promise.resolve(null),
    ])
      .then(([q, s, c, users]) => {
        if (!active) return;
        setQuotes(q);
        setSales(s);
        setClients(c);
        setFetchedUser(users?.find((u) => u.id === userId) ?? null);
        setError(null);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Error desconocido");
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [meId, forbidden, userId]);

  // El dueño es siempre el usuario de la cuenta abierta. Root ve todos los
  // documentos de la tienda, así que también filtramos en su propia ficha.
  const targetId = userId ?? meId;
  const myQuotes = useMemo(
    () => quotes.filter((q) => q.createdById === targetId),
    [quotes, targetId],
  );
  const mySales = useMemo(
    () => sales.filter((s) => s.createdById === targetId),
    [sales, targetId],
  );

  const pendingCount = myQuotes.filter(
    (q) => q.status === "borrador" || q.status === "enviada",
  ).length;
  const acceptedCount = myQuotes.filter((q) => q.status === "aceptada").length;
  const billed = mySales.reduce((sum, s) => sum + s.total, 0);

  const term = search.trim().toLowerCase();
  const filteredQuotes = useMemo(
    () =>
      myQuotes.filter(
        (q) =>
          !term ||
          q.number.toLowerCase().includes(term) ||
          q.clientName.toLowerCase().includes(term) ||
          String(q.followNumber ?? "").includes(term),
      ),
    [myQuotes, term],
  );
  const filteredSales = useMemo(
    () =>
      mySales.filter((s) => {
        if (!term) return true;
        const client = clients.find((c) => c.id === s.clientId)?.name ?? "";
        return (
          s.number.toLowerCase().includes(term) ||
          client.toLowerCase().includes(term) ||
          String(s.followNumber ?? "").includes(term)
        );
      }),
    [mySales, clients, term],
  );

  const list: Array<Quote | Sale> =
    tab === "cotizaciones" ? filteredQuotes : filteredSales;
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function clientName(sale: Sale): string {
    return clients.find((c) => c.id === sale.clientId)?.name ?? "Cliente general";
  }

  async function resolveImages(lines: CartLine[]): Promise<CartLine[]> {
    return Promise.all(
      lines.map(async (line) => {
        if (line.imageUrl) return line;
        try {
          const { imageUrl } = await getProductImage(line.fuente, line.productId);
          return imageUrl ? { ...line, imageUrl } : line;
        } catch {
          return line;
        }
      }),
    );
  }

  async function loadToCart(kind: "quote" | "pos", items: DocItem[]) {
    const lines: CartLine[] = items.flatMap((item) =>
      item.productId == null
        ? []
        : [
            {
              productId: item.productId,
              fuente: item.fuente ?? "",
              moneda: "BOB",
              name: item.name,
              sku: item.sku,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              originalPrice: item.originalPrice ?? item.unitPrice,
              costPrice: 0,
              precioProveedor: item.precioProveedor ?? 0,
              imageUrl: null,
            },
          ],
    );
    const resolved = await resolveImages(lines);
    loadLinesToCart(kind, resolved);
    setDetail(null);
    openDock(kind);
    router.push(kind === "quote" ? "/admin/productos?tipo=quote" : "/admin/productos?tipo=pos");
  }

  if (authLoading) {
    return <p className="text-neutral-500 dark:text-neutral-400">Cargando…</p>;
  }
  if (!me) return null;

  if (forbidden) {
    return (
      <section className="rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950">
        <h2 className="text-lg font-semibold text-red-700 dark:text-red-300">
          Acceso restringido
        </h2>
        <p className="mt-1 text-sm text-red-700 dark:text-red-300">
          Solo el rol root puede abrir la cuenta de otros usuarios.
        </p>
        <Link
          href="/admin/mi-cuenta"
          className={`${btnPrimary} mt-4 px-4 py-2`}
        >
          Ir a mi cuenta
        </Link>
      </section>
    );
  }

  if (loadingData && !target) {
    return <p className="text-neutral-500 dark:text-neutral-400">Cargando cuenta…</p>;
  }
  if (!target) {
    return (
      <p className="text-red-600 dark:text-red-400">
        {error ?? "No se encontró el usuario solicitado."}
      </p>
    );
  }

  const roleLabel = roleLabels[target.role as UserRole] ?? target.role;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={userId ? `Cuenta de ${target.name}` : "Mi cuenta"}
        description={
          userId
            ? "Perfil, cotizaciones y seguimiento de este usuario"
            : "Tu perfil, cotizaciones y seguimiento"
        }
        accent="bg-blue-500"
      >
        <div className="flex flex-wrap gap-2">
          {userId && (
            <Link
              href="/admin/users"
              className={`${btnSecondary} px-4 py-2`}
            >
              ← Usuarios
            </Link>
          )}
          <Link
            href="/admin/productos?tipo=quote"
            className={`${btnPrimary} px-4 py-2`}
          >
            <CartIcon className="h-4 w-4" />
            Crear cotización
          </Link>
        </div>
      </PageHeader>

      {userId && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
          Las cotizaciones que crees desde el catálogo se registrarán con tu
          usuario ({me.name}), no con el de esta cuenta.
        </p>
      )}

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      {/* Perfil */}
      <section className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-lg font-semibold text-white dark:bg-white dark:text-neutral-900">
            {initials(target.name)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold">{target.name}</h2>
            <p className="truncate text-sm text-neutral-500 dark:text-neutral-400">
              {target.email}
            </p>
          </div>
          <span className="ml-auto rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-400">
            {roleLabel}
          </span>
        </div>
        <dl className="mt-5 grid gap-4 border-t border-neutral-200 pt-4 sm:grid-cols-3 dark:border-neutral-800">
          <div>
            <dt className="text-xs text-neutral-500 dark:text-neutral-400">Alias</dt>
            <dd className="text-sm font-medium">{target.alias || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500 dark:text-neutral-400">WhatsApp</dt>
            <dd className="text-sm font-medium">{target.phone || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500 dark:text-neutral-400">ID de usuario</dt>
            <dd className="truncate text-sm font-medium" title={target.id}>
              {target.id}
            </dd>
          </div>
        </dl>
      </section>

      {/* Resumen */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Cotizaciones", value: String(myQuotes.length) },
          { label: "Pendientes", value: String(pendingCount) },
          { label: "Aceptadas", value: String(acceptedCount) },
          { label: "Ventas", value: String(mySales.length) },
          { label: "Facturado", value: formatMoney(billed) },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {card.label}
            </p>
            <p className="mt-1 text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Documentos */}
      <section className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setTab("cotizaciones");
                setPage(1);
              }}
              className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                tab === "cotizaciones"
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "border border-neutral-300 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
            >
              Cotizaciones ({myQuotes.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("ventas");
                setPage(1);
              }}
              className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                tab === "ventas"
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "border border-neutral-300 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
            >
              Ventas ({mySales.length})
            </button>
          </div>
          <div className="w-full sm:w-72">
            <SearchField
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Buscar por número, folio o cliente"
            />
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            {term
              ? "Sin resultados para esa búsqueda."
              : tab === "cotizaciones"
                ? "Este usuario todavía no tiene cotizaciones."
                : "Este usuario todavía no tiene ventas."}
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-2 sm:hidden">
              {visible.map((doc) =>
                tab === "cotizaciones" ? (
                  <QuoteCard
                    key={doc.id}
                    quote={doc as Quote}
                    onDetail={() => setDetail({ kind: "quote", doc: doc as Quote })}
                    onLoad={() => void loadToCart("quote", (doc as Quote).items)}
                  />
                ) : (
                  <SaleCard
                    key={doc.id}
                    sale={doc as Sale}
                    clientName={clientName(doc as Sale)}
                    onDetail={() => setDetail({ kind: "sale", doc: doc as Sale })}
                    onLoad={() => void loadToCart("pos", (doc as Sale).items)}
                  />
                ),
              )}
            </div>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800">
                    <th className="py-2 pr-4 font-medium">Número</th>
                    <th className="py-2 pr-4 font-medium">Seguimiento</th>
                    <th className="py-2 pr-4 font-medium">Cliente</th>
                    <th className="py-2 pr-4 font-medium">Estado</th>
                    <th className="py-2 pr-4 font-medium">Total</th>
                    <th className="py-2 pr-4 font-medium">Fecha</th>
                    <th className="py-2 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((doc) =>
                    tab === "cotizaciones" ? (
                      <QuoteRow
                        key={doc.id}
                        quote={doc as Quote}
                        onDetail={() => setDetail({ kind: "quote", doc: doc as Quote })}
                        onLoad={() => void loadToCart("quote", (doc as Quote).items)}
                      />
                    ) : (
                      <SaleRow
                        key={doc.id}
                        sale={doc as Sale}
                        clientName={clientName(doc as Sale)}
                        onDetail={() => setDetail({ kind: "sale", doc: doc as Sale })}
                        onLoad={() => void loadToCart("pos", (doc as Sale).items)}
                      />
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="mt-4">
          <Pagination
            page={safePage}
            totalPages={totalPages}
            onPage={setPage}
            caption={`Mostrando ${list.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, list.length)} de ${list.length}`}
          />
        </div>
      </section>

      {detail && (
        <DetailModal
          detail={detail}
          clientName={detail.kind === "sale" ? clientName(detail.doc) : detail.doc.clientName}
          onClose={() => setDetail(null)}
          onLoad={() =>
            void loadToCart(
              detail.kind === "quote" ? "quote" : "pos",
              detail.doc.items,
            )
          }
        />
      )}
    </div>
  );
}

function QuoteCard({
  quote,
  onDetail,
  onLoad,
}: {
  quote: Quote;
  onDetail: () => void;
  onLoad: () => void;
}) {
  return (
    <article className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-800/50">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium">{quote.number}</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {quote.clientName} · Seg. {quote.followNumber ?? "—"}
          </p>
        </div>
        <StatusPill status={quote.status} />
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-neutral-200 pt-2 dark:border-neutral-700">
        <span className="text-sm font-semibold">{formatMoney(quote.total)}</span>
        <div className="flex gap-2">
          <button onClick={onDetail} className={`${btnSecondary} px-3 py-1.5`}>
            <EyeIcon className="h-3.5 w-3.5" />
            Detalle
          </button>
          <button onClick={onLoad} className={`${btnAmber} px-3 py-1.5`}>
            <CartIcon className="h-3.5 w-3.5" />
            Cargar
          </button>
        </div>
      </div>
    </article>
  );
}

function SaleCard({
  sale,
  clientName,
  onDetail,
  onLoad,
}: {
  sale: Sale;
  clientName: string;
  onDetail: () => void;
  onLoad: () => void;
}) {
  return (
    <article className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-800/50">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium">{sale.number}</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {clientName} · Seg. {sale.followNumber ?? "—"}
          </p>
        </div>
        <span className="rounded-full bg-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-700 dark:bg-gold-950 dark:text-gold-400">
          Venta
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-neutral-200 pt-2 dark:border-neutral-700">
        <span className="text-sm font-semibold">{formatMoney(sale.total)}</span>
        <div className="flex gap-2">
          <button onClick={onDetail} className={`${btnSecondary} px-3 py-1.5`}>
            <EyeIcon className="h-3.5 w-3.5" />
            Detalle
          </button>
          <button onClick={onLoad} className={`${btnAmber} px-3 py-1.5`}>
            <CartIcon className="h-3.5 w-3.5" />
            Cargar
          </button>
        </div>
      </div>
    </article>
  );
}

function QuoteRow({
  quote,
  onDetail,
  onLoad,
}: {
  quote: Quote;
  onDetail: () => void;
  onLoad: () => void;
}) {
  return (
    <tr className="border-b border-neutral-100 last:border-0 dark:border-neutral-800">
      <td className="py-3 pr-4 font-medium">{quote.number}</td>
      <td className="py-3 pr-4 text-neutral-500 dark:text-neutral-400">
        {quote.followNumber ?? "—"}
      </td>
      <td className="py-3 pr-4">{quote.clientName}</td>
      <td className="py-3 pr-4">
        <StatusPill status={quote.status} />
      </td>
      <td className="py-3 pr-4">{formatMoney(quote.total)}</td>
      <td className="py-3 pr-4 text-neutral-500 dark:text-neutral-400">
        {formatDateTime(quote.createdAt)}
      </td>
      <td className="py-3 text-right">
        <div className="flex flex-wrap justify-end gap-2">
          <button onClick={onDetail} className={`${btnSecondary} px-3 py-1.5`}>
            <EyeIcon className="h-3.5 w-3.5" />
            Ver detalle
          </button>
          <button onClick={onLoad} className={`${btnAmber} px-3 py-1.5`}>
            <CartIcon className="h-3.5 w-3.5" />
            Cargar a cotización
          </button>
        </div>
      </td>
    </tr>
  );
}

function SaleRow({
  sale,
  clientName,
  onDetail,
  onLoad,
}: {
  sale: Sale;
  clientName: string;
  onDetail: () => void;
  onLoad: () => void;
}) {
  return (
    <tr className="border-b border-neutral-100 last:border-0 dark:border-neutral-800">
      <td className="py-3 pr-4 font-medium">{sale.number}</td>
      <td className="py-3 pr-4 text-neutral-500 dark:text-neutral-400">
        {sale.followNumber ?? "—"}
      </td>
      <td className="py-3 pr-4">{clientName}</td>
      <td className="py-3 pr-4">
        <span className="rounded-full bg-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-700 dark:bg-gold-950 dark:text-gold-400">
          Venta
        </span>
      </td>
      <td className="py-3 pr-4">{formatMoney(sale.total)}</td>
      <td className="py-3 pr-4 text-neutral-500 dark:text-neutral-400">
        {formatDateTime(sale.createdAt)}
      </td>
      <td className="py-3 text-right">
        <div className="flex flex-wrap justify-end gap-2">
          <button onClick={onDetail} className={`${btnSecondary} px-3 py-1.5`}>
            <EyeIcon className="h-3.5 w-3.5" />
            Ver detalle
          </button>
          <button onClick={onLoad} className={`${btnAmber} px-3 py-1.5`}>
            <CartIcon className="h-3.5 w-3.5" />
            Cargar al POS
          </button>
        </div>
      </td>
    </tr>
  );
}

function DetailModal({
  detail,
  clientName,
  onClose,
  onLoad,
}: {
  detail: Detail;
  clientName: string;
  onClose: () => void;
  onLoad: () => void;
}) {
  const doc = detail.doc;
  const quote = detail.kind === "quote" ? (detail.doc as Quote) : null;
  const items: DocItem[] = doc.items;
  return (
    <Modal onClose={onClose} bottomOnMobile>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">
            {detail.kind === "quote" ? "Cotización" : "Venta"} {doc.number}
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {clientName} · Seguimiento {doc.followNumber ?? "—"}
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-md px-2 py-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          aria-label="Cerrar"
        >
          ✕
        </button>
      </div>

      {quote && (
        <div className="mb-4 flex flex-wrap gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          <StatusPill status={quote.status} />
          <span>Creada: {formatDateTime(quote.createdAt)}</span>
          <span>Vence: {formatDateTime(quote.expiresAt)}</span>
          <span>Código: {quote.code ?? "—"}</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th className="py-2 pr-3 font-medium">Producto</th>
              <th className="py-2 pr-3 font-medium">SKU</th>
              <th className="py-2 pr-3 text-right font-medium">Cant.</th>
              <th className="py-2 pr-3 text-right font-medium">P. unit.</th>
              <th className="py-2 text-right font-medium">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={`${item.sku}-${i}`} className="border-b border-neutral-100 dark:border-neutral-800">
                <td className="py-2 pr-3">{item.name}</td>
                <td className="py-2 pr-3 text-neutral-500 dark:text-neutral-400">{item.sku}</td>
                <td className="py-2 pr-3 text-right">{item.quantity}</td>
                <td className="py-2 pr-3 text-right">{formatMoney(item.unitPrice)}</td>
                <td className="py-2 text-right">{formatMoney(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 space-y-1 border-t border-neutral-200 pt-3 text-sm dark:border-neutral-800">
        <p className="flex justify-between">
          <span className="text-neutral-500 dark:text-neutral-400">Subtotal</span>
          <span>{formatMoney(doc.subtotal)}</span>
        </p>
        {doc.discount > 0 && (
          <p className="flex justify-between">
            <span className="text-neutral-500 dark:text-neutral-400">Descuento</span>
            <span>-{formatMoney(doc.discount)}</span>
          </p>
        )}
        <p className="flex justify-between text-base font-semibold">
          <span>Total</span>
          <span>{formatMoney(doc.total)}</span>
        </p>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          onClick={onClose}
          className={`${btnSecondary} px-4 py-2`}
        >
          Cerrar
        </button>
        <button
          onClick={onLoad}
          disabled={items.every((item) => item.productId == null)}
          className={`${btnPrimary} px-4 py-2`}
        >
          <CartIcon className="h-4 w-4" />
          {detail.kind === "quote" ? "Cargar a cotización" : "Cargar al POS"}
        </button>
      </div>
    </Modal>
  );
}
