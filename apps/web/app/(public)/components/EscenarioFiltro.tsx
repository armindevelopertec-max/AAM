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
            ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
            : "border border-neutral-300 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300"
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
              ? "marca-fondo-rojo marca-texto-rojo"
              : "border border-neutral-300 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300"
          }`}
        >
          {op.label}
        </button>
      ))}
    </div>
  );
}
