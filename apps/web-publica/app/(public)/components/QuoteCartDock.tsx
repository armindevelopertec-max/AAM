"use client";

import { useQuoteCart } from "./QuoteCartProvider";

export default function QuoteCartDock() {
  const { count, open, setOpen } = useQuoteCart();

  if (count === 0) return null;

  return (
    <button
      onClick={() => setOpen(!open)}
      className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-gold-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-gold-600/30 transition hover:bg-gold-700 focus:outline-none focus:ring-2 focus:ring-gold-500 focus:ring-offset-2 dark:bg-gold-400 dark:text-neutral-950 dark:hover:bg-gold-300 dark:focus:ring-offset-neutral-900"
      aria-label={`Tu lista (${count} equipos)`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.3 4.6A1 1 0 0 0 5.6 19H19" />
      </svg>
      Tu lista ({count})
    </button>
  );
}
