"use client";

// Paginación numerada compartida por todas las listas del panel.
// (Extraída de SeguimientoManager; CatalogManager ya tenía una casi igual.)

export function getPageNumbers(current: number, total: number): (number | "…")[] {
  const windowSize = 5;
  let start = Math.max(1, current - Math.floor(windowSize / 2));
  let end = start + windowSize - 1;
  if (end > total) {
    end = total;
    start = Math.max(1, end - windowSize + 1);
  }
  const pages: (number | "…")[] = [];
  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push("…");
  }
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("…");
  if (end < total) pages.push(total);
  return pages;
}

export default function Pagination({
  page,
  totalPages,
  onPage,
  caption,
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
  caption?: string;
}) {
  if (totalPages <= 1) return null;
  const pages = getPageNumbers(page, totalPages);
  const btn =
    "min-w-8 rounded-md border border-neutral-300 px-2 py-1 text-sm font-medium transition hover:border-neutral-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:hover:border-neutral-600";
  return (
    <div className="flex flex-col items-center gap-1.5">
      <nav className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className={btn}>
          « Anterior
        </button>
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`e-${i}`} className="px-1 text-sm text-neutral-400">
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={`${btn} ${
                p === page
                  ? "border-blue-600 bg-blue-600 text-white hover:border-blue-600"
                  : ""
              }`}
            >
              {p}
            </button>
          ),
        )}
        <button
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className={btn}
        >
          Siguiente »
        </button>
      </nav>
      {caption && (
        <span className="text-xs text-neutral-500 sm:text-sm dark:text-neutral-400">
          {caption}
        </span>
      )}
    </div>
  );
}
