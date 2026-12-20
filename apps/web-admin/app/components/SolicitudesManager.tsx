"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import Modal from "./ui/Modal";
import {
  createQuoteFromSolicitud,
  getSolicitudes,
  updateSolicitud,
  type Solicitud,
} from "../lib/api";

const ESTADOS: Array<{ value: Solicitud["estado"]; label: string }> = [
  { value: "nueva", label: "Nueva" },
  { value: "en_revision", label: "En revisión" },
  { value: "cotizada", label: "Cotizada" },
  { value: "descartada", label: "Descartada" },
];

const TIPO_LUGAR: Record<string, string> = {
  hogar: "Hogar / departamento",
  negocio: "Tienda u oficina",
  exterior: "Galpón / exterior / condominio",
  otro: "Otro",
};

type ItemSnapshot = {
  tipo: "kit" | "producto";
  refId: string;
  nombre: string;
  sku?: string;
  cantidad: number;
};

export default function SolicitudesManager() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const forbidden = Boolean(user && user.role !== "root");
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<string>("");
  const [search, setSearch] = useState("");
  const [seleccion, setSeleccion] = useState<Solicitud | null>(null);
  const [notas, setNotas] = useState("");
  const [buscando, setBuscando] = useState(false);

  const cargar = useCallback(async () => {
    if (forbidden) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getSolicitudes({
        estado: filtro || undefined,
        search: search.trim() || undefined,
      });
      setSolicitudes(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar solicitudes");
    } finally {
      setLoading(false);
    }
  }, [filtro, search, forbidden]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const abrir = (s: Solicitud) => {
    setSeleccion(s);
    setNotas(s.notas ?? "");
  };

  const guardarEstado = async (
    id: string,
    estado: Solicitud["estado"],
    nuevasNotas?: string,
  ) => {
    try {
      const updated = await updateSolicitud(id, {
        estado,
        ...(nuevasNotas !== undefined ? { notas: nuevasNotas } : {}),
      });
      setSolicitudes((current) =>
        current.map((s) => (s.id === id ? updated : s)),
      );
      setSeleccion((current) => (current && current.id === id ? updated : current));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar");
    }
  };

  const cotizar = async (id: string) => {
    setBuscando(true);
    setError(null);
    try {
      const quote = await createQuoteFromSolicitud(id);
      router.push(`/admin/productos?tipo=quote`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear la cotización");
    } finally {
      setBuscando(false);
    }
  };

  if (authLoading) {
    return <p className="text-neutral-500 dark:text-neutral-400">Cargando…</p>;
  }
  if (forbidden) {
    return (
      <section className="rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950">
        <h2 className="text-lg font-semibold text-red-700 dark:text-red-300">
          Acceso restringido
        </h2>
        <p className="mt-1 text-sm text-red-700 dark:text-red-300">
          Solo el rol root puede ver las solicitudes de la web pública.
        </p>
        <Link
          href="/admin/dashboard"
          className="mt-4 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
        >
          Ir al dashboard
        </Link>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, teléfono o zona"
          className="w-full max-w-xs rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
        />
        <select
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
        >
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => (
            <option key={e.value} value={e.value}>
              {e.label}
            </option>
          ))}
        </select>
        <button
          onClick={() => void cargar()}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium transition hover:border-neutral-400 dark:border-neutral-700"
        >
          Actualizar
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm text-neutral-400">Cargando…</p>
      ) : solicitudes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 py-16 text-center dark:border-neutral-700">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Todavía no hay solicitudes de la web pública.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {solicitudes.map((s) => (
            <button
              key={s.id}
              onClick={() => abrir(s)}
              className="rounded-xl border border-neutral-200 bg-white p-4 text-left transition hover:border-neutral-300 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.nombre}</p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {s.telefono} · {TIPO_LUGAR[s.tipoLugar] ?? s.tipoLugar} ·{" "}
                    {s.zona || "sin zona"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge estado={s.estado} />
                  <span className="text-xs text-neutral-400">
                    {new Date(s.createdAt).toLocaleString("es-BO")}
                  </span>
                </div>
              </div>
              <p className="mt-2 line-clamp-1 text-sm text-neutral-600 dark:text-neutral-400">
                {itemsTexto(s.items)}
              </p>
            </button>
          ))}
        </div>
      )}

      {seleccion && (
        <Modal
          onClose={() => setSeleccion(null)}
          bottomOnMobile
          panelClassName="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 dark:bg-neutral-900"
        >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">{seleccion.nombre}</h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  {seleccion.telefono}
                  {seleccion.email ? ` · ${seleccion.email}` : ""} ·{" "}
                  {new Date(seleccion.createdAt).toLocaleString("es-BO")}
                </p>
              </div>
              <button
                onClick={() => setSeleccion(null)}
                className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            <dl className="mt-5 grid gap-3 sm:grid-cols-3">
              <Dato
                titulo="Espacio"
                valor={TIPO_LUGAR[seleccion.tipoLugar] ?? seleccion.tipoLugar}
              />
              <Dato
                titulo="Wi-Fi en el lugar"
                valor={
                  seleccion.tieneWifi == null
                    ? "No respondió"
                    : seleccion.tieneWifi
                      ? "Sí cuenta"
                      : "Necesita"
                }
              />
              <Dato titulo="Zona" valor={seleccion.zona || "—"} />
            </dl>

            {seleccion.mensaje && (
              <p className="mt-4 rounded-lg bg-neutral-50 p-3 text-sm dark:bg-neutral-800">
                {seleccion.mensaje}
              </p>
            )}

            <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Equipos solicitados
            </h3>
            <ul className="mt-2 space-y-1.5">
              {parseItems(seleccion.items).map((item, i) => (
                <li
                  key={`${item.refId}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800"
                >
                  <span className="min-w-0 truncate">
                    {item.nombre}
                    {item.sku ? (
                      <span className="ml-2 text-xs text-neutral-400">
                        {item.sku}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-neutral-500">
                    {item.tipo === "kit" ? "Kit" : "Equipo"} × {item.cantidad}
                  </span>
                </li>
              ))}
              {parseItems(seleccion.items).length === 0 && (
                <li className="text-sm text-neutral-500">Sin equipos seleccionados.</li>
              )}
            </ul>

            <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Notas internas
            </h3>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              rows={3}
              className="mt-2 block w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            />

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {ESTADOS.map((e) => (
                <button
                  key={e.value}
                  onClick={() => void guardarEstado(seleccion.id, e.value, notas)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-bold transition ${
                    seleccion.estado === e.value
                      ? "border-gold-600 bg-gold-50 text-gold-700 dark:bg-gold-950 dark:text-gold-400"
                      : "border-neutral-300 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300"
                  }`}
                >
                  {e.label}
                </button>
              ))}

              <button
                onClick={() => void cotizar(seleccion.id)}
                disabled={buscando}
                className="ml-auto rounded-md bg-gold-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gold-700 disabled:opacity-50"
              >
                {buscando
                  ? "Generando…"
                  : seleccion.quoteId
                    ? "Ver cotización"
                    : "Generar cotización"}
              </button>
            </div>
        </Modal>
      )}
    </div>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
      <dt className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
        {titulo}
      </dt>
      <dd className="mt-1 text-sm font-semibold">{valor}</dd>
    </div>
  );
}

function Badge({ estado }: { estado: Solicitud["estado"] }) {
  const styles: Record<Solicitud["estado"], string> = {
    nueva: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    en_revision: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    cotizada: "bg-gold-100 text-gold-700 dark:bg-gold-950 dark:text-gold-400",
    descartada: "bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
  };
  const label =
    ESTADOS.find((e) => e.value === estado)?.label ?? estado;
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${styles[estado]}`}
    >
      {label}
    </span>
  );
}

function parseItems(items: unknown): ItemSnapshot[] {
  if (!Array.isArray(items)) return [];
  return items as ItemSnapshot[];
}

function itemsTexto(items: unknown): string {
  const parsed = parseItems(items);
  if (parsed.length === 0) return "Sin equipos seleccionados";
  return parsed
    .map((i) => `${i.nombre} × ${i.cantidad}`)
    .join(" · ");
}
