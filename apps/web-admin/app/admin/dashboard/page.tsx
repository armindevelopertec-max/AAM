"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatMoney, getDashboard, type DashboardSummary } from "../../lib/api";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getDashboard()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Error desconocido");
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return <p className="text-red-600 dark:text-red-400">{error}</p>;
  }

  if (!data) {
    return <p className="text-neutral-500 dark:text-neutral-400">Cargando…</p>;
  }

  const currency = data.store.currency;

  // Referencia para el porcentaje: el producto con más stock de la lista.
  // Los productos agotados (0) no se tienen en cuenta en el cálculo.
  const maxStock = data.lowStockProducts.reduce(
    (max, p) => (p.stock > max ? p.stock : max),
    0,
  );

  const stats = [
    {
      label: "Ventas hoy",
      value: formatMoney(data.sales.todayRevenue, currency),
      sub: `${data.sales.todayCount} operaciones`,
      href: "/admin/seguimiento",
    },
    {
      label: "Ventas totales",
      value: formatMoney(data.sales.revenue, currency),
      sub: `${data.sales.total} registradas`,
      href: "/admin/seguimiento",
    },
    {
      label: "Cotizaciones pendientes",
      value: String(data.quotes.pending),
      sub: `${data.quotes.total} en total`,
      href: "/admin/seguimiento",
    },
    {
      label: "Productos con stock bajo",
      value: String(data.products.lowStock),
      sub: "requieren reabastecimiento",
      href: "/admin/products",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold">{data.store.name}</h1>
        <p className="mt-1 text-neutral-600 dark:text-neutral-400">
          Resumen general de tu negocio
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-lg border border-neutral-200 bg-white p-6 transition hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600"
          >
            <p className="text-sm text-neutral-500 dark:text-neutral-400">{stat.label}</p>
            <p className="mt-2 text-2xl font-bold">{stat.value}</p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{stat.sub}</p>
          </Link>
        ))}
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Stock bajo</h2>
          <Link href="/admin/products" className="text-sm text-neutral-500 transition hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white">
            Ver inventario
          </Link>
        </div>
        {data.lowStockProducts.length === 0 ? (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {data.products.outOfStock > 0
              ? `No quedan productos con existencias. ${data.products.outOfStock} están agotados.`
              : "Todo el inventario está saludable."}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-neutral-100 dark:divide-neutral-800">
            {data.lowStockProducts.map((product) => (
              <li key={product.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <span className="text-sm font-medium">{product.nombre}</span>
                  <span className="ml-2 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                    {product.sku}
                  </span>
                </div>
                <StockDonut
                  pct={
                    maxStock > 0
                      ? Math.round((Math.max(product.stock, 0) / maxStock) * 100)
                      : 0
                  }
                />

              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/**
 * Pequeña torta con el porcentaje de stock del producto.
 * Colores: verde (bien de stock), ámbar (bajo) y gris (agotado).
 * Sin rojo a propósito.
 */
function StockDonut({ pct }: { pct: number }) {
  const size = 30;
  const stroke = 4;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = circumference * (1 - clamped / 100);

  const ringColor =
    clamped === 0
      ? "stroke-neutral-300 dark:stroke-neutral-600"
      : clamped >= 60
        ? "stroke-gold-600 dark:text-gold-400"
        : "stroke-amber-500 dark:text-amber-400";
  const textColor =
    clamped === 0
      ? "fill-neutral-400 dark:fill-neutral-500"
      : clamped >= 60
        ? "fill-gold-700 dark:fill-gold-400"
        : "fill-amber-600 dark:fill-amber-400";

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0"
      role="img"
      aria-label={`${clamped}% de stock`}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={stroke}
        className="stroke-neutral-200 dark:stroke-neutral-700"
      />
      {clamped > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className={ringColor}
        />
      )}
      <text
        x={size / 2}
        y={size / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="9"
        fontWeight="700"
        className={textColor}
      >
        {clamped}
      </text>
    </svg>
  );
}