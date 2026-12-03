const MARCAS = [
  // Hikvision se muestra en monocromo (gris de marca): su PNG es de baja
  // resolucion y a color compite con el dorado del resto de la interfaz.
  { nombre: "Hikvision", src: "/marcas/hikvision.png", monocromo: true },
  { nombre: "Dahua", src: "/marcas/dahua.svg", monocromo: false },
  { nombre: "Imou", src: "/marcas/imou.svg", monocromo: false },
  { nombre: "Dimax", src: "/marcas/dimax.svg", monocromo: false },
];

export default function BrandsCarousel() {
  const lista = [...MARCAS, ...MARCAS];

  return (
    <section className="border-t border-neutral-200 bg-white py-12 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center text-sm font-semibold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
          Marcas que distribuimos e instalamos
        </h2>

        {/* Filete con los colores de cada marca que vendemos */}
        <div
          aria-hidden
          className="marcas-filo mx-auto mt-3 h-1 w-40 rounded-full"
        />

        <div className="relative mt-8 overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent dark:from-neutral-900" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent dark:from-neutral-900" />

          <div className="marquee-track flex w-max items-center gap-16">
            {lista.map((marca, i) => (
              <span
                key={`${marca.nombre}-${i}`}
                className="flex h-12 items-center rounded-xl bg-white px-4 shadow-sm ring-1 ring-neutral-200 dark:ring-neutral-800"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={marca.src}
                  alt={marca.nombre}
                  title={marca.nombre}
                  aria-hidden={i >= MARCAS.length}
                  className={`h-6 w-auto max-w-[130px] object-contain transition duration-300 hover:scale-105 ${
                    marca.monocromo ? "opacity-70 grayscale" : ""
                  }`}
                />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
