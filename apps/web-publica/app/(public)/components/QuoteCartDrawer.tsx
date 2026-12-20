"use client";

import { useEffect, useState } from "react";
import { createSolicitud, friendlyError } from "../../lib/api";
import { itemKey, useQuoteCart } from "./QuoteCartProvider";
import { LogoIcon } from "../../components/BrandLogo";

const TIPOS_LUGAR = [
  { value: "hogar", label: "Casa o departamento" },
  { value: "negocio", label: "Tienda u oficina" },
  { value: "exterior", label: "Galpón, exterior o condominio" },
  { value: "otro", label: "Otro espacio" },
];

export default function QuoteCartDrawer() {
  const { items, open, setOpen, removeItem, setQuantity, clear, escenario } =
    useQuoteCart();

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [tipoLugar, setTipoLugar] = useState(escenario ?? "hogar");
  const [tieneWifi, setTieneWifi] = useState<"si" | "no" | "">("");
  const [zona, setZona] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">(
    "idle",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Si el visitante eligió un tipo de lugar en el inicio, se preselecciona.
  useEffect(() => {
    if (escenario) setTipoLugar(escenario);
  }, [escenario]);

  if (!open) return null;

  const cerrar = () => {
    setOpen(false);
    if (status === "success") {
      setStatus("idle");
      setSuccessMessage(null);
      setNombre("");
      setTelefono("");
      setEmail("");
      setZona("");
      setMensaje("");
      setTieneWifi("");
      clear();
    }
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrorMessage(null);

    try {
      const result = await createSolicitud({
        nombre: nombre.trim(),
        telefono: telefono.trim(),
        email: email.trim() || undefined,
        tipoLugar: tipoLugar as "hogar" | "negocio" | "exterior" | "otro",
        tieneWifi: tieneWifi === "" ? undefined : tieneWifi === "si",
        zona: zona.trim(),
        mensaje: mensaje.trim() || undefined,
        items: items.map((item) => ({
          ...item,
          cantidad: item.cantidad,
        })),
      });
      setStatus("success");
      setSuccessMessage(result.message);
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        friendlyError(err) || "Error al enviar la solicitud",
      );
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
        onClick={cerrar}
        aria-hidden
      />
      <aside
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
        role="dialog"
        aria-label="Tu solicitud de cotización"
      >
        <header className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <h2 className="text-lg font-bold">Tu solicitud de cotización</h2>
          <button
            onClick={cerrar}
            className="rounded-md p-1 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-white"
            aria-label="Cerrar"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <div className="flex-1 px-5 py-4">
          {status === "success" ? (
            <div className="rounded-xl border border-gold-200 bg-gold-50 p-5 text-gold-700 dark:border-gold-800 dark:bg-gold-950 dark:text-gold-400">
              <p className="font-semibold">{successMessage}</p>
              <p className="mt-2 text-sm">
                Revisamos tu caso y te enviamos una cotización detallada con
                cableado, materiales e instalación.
              </p>
              <button
                onClick={cerrar}
                className="mt-4 rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-gold-400 dark:bg-gold-400 dark:hover:bg-gold-300"
              >
                Entendido
              </button>
            </div>
          ) : (
            <>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
                Equipos seleccionados
              </h3>

              {items.length === 0 ? (
                <div className="mt-3 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line p-6 text-center">
                  <LogoIcon className="h-10 w-10 text-gold-500 opacity-40" />
                  <p className="text-sm text-muted">
                    Todavía no agregaste equipos. Vuelve a los kits o al
                    catálogo técnico y agrega lo que te interese.
                  </p>
                </div>
              ) : (
                <ul className="mt-3 space-y-3">
                  {items.map((item) => {
                    const key = itemKey(item);
                    return (
                      <li
                        key={key}
                        className="flex items-start gap-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">
                            {item.nombre}
                          </p>
                          <p className="text-xs text-muted">
                            {item.tipo === "kit" ? "Kit listo para instalar" : "Equipo"}
                            {item.sku ? ` · ${item.sku}` : ""}
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              onClick={() =>
                                setQuantity(key, item.cantidad - 1)
                              }
                              className="h-7 w-7 rounded-md border border-neutral-300 text-sm font-bold transition hover:border-neutral-500 dark:border-neutral-700"
                              aria-label="Quitar uno"
                            >
                              −
                            </button>
                            <span className="w-6 text-center text-sm font-semibold">
                              {item.cantidad}
                            </span>
                            <button
                              onClick={() =>
                                setQuantity(key, item.cantidad + 1)
                              }
                              className="h-7 w-7 rounded-md border border-neutral-300 text-sm font-bold transition hover:border-neutral-500 dark:border-neutral-700"
                              aria-label="Agregar uno"
                            >
                              +
                            </button>
                            <button
                              onClick={() => removeItem(key)}
                              className="ml-auto text-xs font-medium text-red-500 transition hover:text-red-700"
                            >
                              Quitar
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <form onSubmit={enviar} className="mt-6 space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
                  3 preguntas rápidas
                </h3>

                <div>
                  <label
                    htmlFor="tipoLugar"
                    className="block text-sm font-medium"
                  >
                    ¿Para qué espacio es?
                  </label>
                  <select
                    id="tipoLugar"
                    value={tipoLugar}
                    onChange={(e) => setTipoLugar(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 dark:bg-surface"
                  >
                    {TIPOS_LUGAR.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-sm font-medium">
                    ¿Ya cuentas con internet Wi-Fi en el lugar?
                  </span>
                  <div className="mt-2 flex gap-2">
                    {[
                      { value: "si", label: "Sí, ya tengo" },
                      { value: "no", label: "No, necesito" },
                    ].map((op) => (
                      <button
                        type="button"
                        key={op.value}
                        onClick={() => setTieneWifi(op.value as "si" | "no")}
                        className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium transition ${
                          tieneWifi === op.value
                            ? "border-gold-600 bg-gold-50 text-gold-700 dark:bg-gold-950 dark:text-gold-400"
                            : "border-neutral-300 hover:border-neutral-400 dark:border-neutral-700"
                        }`}
                      >
                        {op.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="zona" className="block text-sm font-medium">
                    Zona o ciudad aproximada
                  </label>
                  <input
                    id="zona"
                    type="text"
                    value={zona}
                    onChange={(e) => setZona(e.target.value)}
                    required
                    placeholder="Ej. Santa Cruz – Zona Sur"
                    className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 dark:bg-surface"
                  />
                </div>

                <h3 className="pt-2 text-sm font-semibold uppercase tracking-wide text-muted">
                  Tus datos
                </h3>

                <div>
                  <label htmlFor="nombre" className="block text-sm font-medium">
                    Nombre *
                  </label>
                  <input
                    id="nombre"
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 dark:bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="telefono" className="block text-sm font-medium">
                    WhatsApp *
                  </label>
                  <input
                    id="telefono"
                    type="tel"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    required
                    placeholder="Ej. 70123456"
                    className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 dark:bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium">
                    Email (opcional)
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 dark:bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="mensaje" className="block text-sm font-medium">
                    ¿Algo más que debamos saber? (opcional)
                  </label>
                  <textarea
                    id="mensaje"
                    value={mensaje}
                    onChange={(e) => setMensaje(e.target.value)}
                    rows={3}
                    placeholder="Ej. Necesito cobertura del garaje y la puerta trasera."
                    className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 dark:bg-surface"
                  />
                </div>

                {status === "error" && (
                  <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={status === "sending" || items.length === 0}
                  className="w-full rounded-md bg-gold-500 px-4 py-3 font-semibold text-neutral-950 transition hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gold-400 dark:hover:bg-gold-300"
                >
                  {status === "sending" ? "Enviando…" : "Solicitar cotización formal"}
                </button>

                <p className="text-center text-xs text-muted">
                  Sin costo ni compromiso. Te respondemos por WhatsApp.
                </p>
              </form>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
