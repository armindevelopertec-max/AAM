"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type PagedResult<T> = { items: T[]; total: number; totalPages: number };

// Lista paginada + buscador con debounce, compartido por las pantallas de
// listados (Seguimiento, Catálogo, Scraping, Auditoría, selector del POS).
// Reemplaza el patrón repetido useState(page/search/loading/error) + useEffect.
// - `initial`: primera página ya cargada por la página contenedora (no refetchea).
// - `deps`: estados extra de los que depende el fetcher (filtros); al cambiar, refetchea.
// - `reload()`: re-pide la página actual (tras crear/editar/borrar o por documentsRevision).
export function usePagedList<T>(
  fetcher: (page: number, search: string) => Promise<PagedResult<T>>,
  opts?: { debounceMs?: number; initial?: PagedResult<T>; deps?: unknown[] },
) {
  const [items, setItems] = useState<T[]>(opts?.initial?.items ?? []);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(opts?.initial?.totalPages ?? 1);
  const [total, setTotal] = useState(opts?.initial?.total ?? 0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(!opts?.initial);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const skipFirstRef = useRef(!!opts?.initial);

  // Debounce del buscador: al aplicar, vuelve a la página 1 en el mismo batch.
  useEffect(() => {
    const id = setTimeout(
      () => {
        setDebouncedSearch(search);
        setPage(1);
      },
      opts?.debounceMs ?? 300,
    );
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const deps = opts?.deps ?? [];
  useEffect(() => {
    if (skipFirstRef.current) {
      skipFirstRef.current = false;
      return;
    }
    let active = true;
    setLoading(true);
    fetcherRef.current(page, debouncedSearch)
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setTotal(result.total);
        setTotalPages(Math.max(1, result.totalPages));
        setError(null);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Error desconocido");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, reloadTick, ...deps]);

  const goToPage = useCallback(
    (p: number) => setPage(Math.min(Math.max(1, p), Math.max(1, totalPages))),
    [totalPages],
  );

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  return {
    items,
    setItems,
    page,
    setPage,
    totalPages,
    setTotalPages,
    total,
    setTotal,
    search,
    setSearch,
    goToPage,
    loading,
    error,
    reload,
  };
}
