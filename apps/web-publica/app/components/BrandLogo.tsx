/**
 * Marca SEGTECAM.
 *
 * Los SVG originales están en `public/brand/` (logo-icono.svg, logo-nombre.svg)
 * y se replican aquí como SVG inline para poder usar `currentColor`:
 * así el logo se adapta solo al tema claro/oscuro sin duplicar archivos.
 */
import { useId } from "react";

type IconProps = {
  className?: string;
  title?: string;
};

/** Ícono: rombo con anillos concéntricos (cámara / lente). */
export function LogoIcon({ className, title }: IconProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="currentColor"
      className={className}
      role="img"
      aria-label={title ?? "SEGTECAM"}
    >
      <path
        fillRule="evenodd"
        d="
    M 42.9 6.3
    Q 50 -0.8 57.1 6.3
    L 93.7 42.9
    Q 100.8 50 93.7 57.1
    L 57.1 93.7
    Q 50 100.8 42.9 93.7
    L 6.3 57.1
    Q -0.8 50 6.3 42.9
    Z

    M 50 19
    A 31 31 0 1 0 50 81
    A 31 31 0 1 0 50 19
    Z

    M 50 24.5
    A 25.5 25.5 0 1 1 50 75.5
    A 25.5 25.5 0 1 1 50 24.5
    Z

    M 50 30.5
    A 19.5 19.5 0 1 0 50 69.5
    A 19.5 19.5 0 1 0 50 30.5
    Z

    M 50 36
    A 14 14 0 1 1 50 64
    A 14 14 0 1 1 50 36
    Z

    M 56.2 38.2
    A 5.6 5.6 0 1 0 56.2 49.4
    A 5.6 5.6 0 1 0 56.2 38.2
    Z
  "
      />
    </svg>
  );
}

/** Nombre: wordmark "SEGTECAM" (SEGTEC en currentColor + AM en dorado). */
export function LogoNombre({ className, title }: IconProps) {
  // id único por instancia: si el logo aparece dos veces en la página
  // (navbar + footer) un id repetido rompería la referencia al degradado.
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 860 115"
      className={className}
      role="img"
      aria-label={title ?? "SEGTECAM"}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E8BE0E" />
          <stop offset="50%" stopColor="#C79E2C" />
          <stop offset="100%" stopColor="#A2770E" />
        </linearGradient>
      </defs>
      <g fill="currentColor">
        <path d="M 52 16 C 24 16 8 29 8 46 C 8 64 23 70 48 74 C 66 77 73 80 73 87 C 73 94 65 98 52 98 C 37 98 24 92 14 84 L 4 98 C 16 108 32 113 52 113 C 78 113 94 101 94 84 C 94 65 79 59 54 55 C 36 52 29 49 29 43 C 29 36 37 31 50 31 C 63 31 74 36 82 42 L 91 28 C 81 20 67 16 52 16 Z" />
        <path d="M 114 18 L 185 18 L 185 34 L 134 34 L 134 56 L 179 56 L 179 72 L 134 72 L 134 95 L 187 95 L 187 111 L 114 111 Z" />
        <path d="M 254 16 C 223 16 202 36 202 64.5 C 202 93 223 113 255 113 C 272 113 287 107 298 98 L 298 61 L 254 61 L 254 77 L 278 77 L 278 89 C 271 94 263 96 255 96 C 235 96 223 83 223 64.5 C 223 46 235 33 255 33 C 268 33 278 38 286 45 L 297 31 C 286 21 271 16 254 16 Z" />
        <path d="M 311 18 L 392 18 L 392 34 L 362 34 L 362 111 L 341 111 L 341 34 L 311 34 Z" />
        <path d="M 408 18 L 479 18 L 479 34 L 428 34 L 428 56 L 473 56 L 473 72 L 428 72 L 428 95 L 481 95 L 481 111 L 408 111 Z" />
        <path d="M 548 16 C 517 16 496 36 496 64.5 C 496 93 517 113 548 113 C 566 113 581 107 592 97 L 581 83 C 572 91 561 96 549 96 C 529 96 517 83 517 64.5 C 517 46 529 33 549 33 C 561 33 572 38 580 46 L 591 32 C 580 22 565 16 548 16 Z" />
      </g>
      <g fill={`url(#${gradId})`}>
        <path fillRule="evenodd" d="M 642 18 L 664 18 L 698 111 L 676 111 L 669 90 L 637 90 L 630 111 L 608 111 Z M 653 40 L 642 73 L 664 73 Z" />
        <path d="M 714 18 L 737 18 L 764 72 L 791 18 L 814 18 L 814 111 L 794 111 L 794 52 L 770 98 L 758 98 L 734 52 L 734 111 L 714 111 Z" />
      </g>
    </svg>
  );
}

/** Lockup horizontal: ícono + nombre, para barras de navegación. */
export function LogoLockup({ className }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className ?? ""}`}>
      <LogoIcon className="h-8 w-8 shrink-0 text-black dark:text-gold-400" />
      <span className="text-lg font-extrabold tracking-tight">SEGTECAM</span>
    </span>
  );
}

/** Lockup vertical: ícono encima del nombre, para login. */
export function LogoStack({ className }: { className?: string }) {
  return (
    <span className={`flex flex-col items-center gap-3 ${className ?? ""}`}>
      <LogoIcon className="h-16 w-16" />
      <LogoNombre className="h-6 w-auto" />
    </span>
  );
}
