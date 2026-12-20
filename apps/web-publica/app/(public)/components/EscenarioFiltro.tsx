"use client";

import { useQuoteCart } from "./QuoteCartProvider";

const OPCIONES = [
  { key: "hogar", label: "Hogar o departamento" },
  { key: "negocio", label: "Tienda u oficina" },
  { key: "exterior", label: "Galpón, exterior o condominio" },
];

/**
 * Filtro por tipo de lugar. Se usa en la pagina de kits para cambiar el
 * escenario seleccionado (tambien se elige en /necesidades).
 */
export default function EscenarioFiltro() {
  const { escenario, setEscenario } = useQuoteCart();

  return (
    <div className="flex flex-wrap justify-center gap-2">
      <button
        onClick={() => setEscenario(null)}
        className={`rounded-full px-4 py-2 text-sm font-medium transition ${
          !escenario
            ? "border border-gold-500 bg-gold-50 text-gold-700 dark:border-gold-400 dark:bg-gold-950/40 dark:text-gold-300"
            : "border border-line text-muted hover:border-muted"
        }`}
      >
        Todos
      </button>
      {OPCIONES.map((op) => (
        <button
          key={op.key}
          onClick={() => setEscenario(op.key)}
          className={`rounded-full px-4 py-2 text-sm font-medium transition ${
            escenario === op.key
              ? "border border-gold-500 bg-gold-50 text-gold-700 dark:border-gold-400 dark:bg-gold-950/40 dark:text-gold-300"
              : "border border-line text-muted hover:border-muted"
          }`}
        >
          {op.label}
        </button>
      ))}
    </div>
  );
}
