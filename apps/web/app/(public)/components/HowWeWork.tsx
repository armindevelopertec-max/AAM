const PASOS = [
  {
    titulo: "Eliges tu kit o nos cuentas tu necesidad",
    texto: "Armas tu lista en la web o nos escribes qué quieres proteger. Sin tecnicismos.",
  },
  {
    titulo: "Revisamos tu caso y enviamos cotización",
    texto: "Calculamos cableado, materiales e instalación. Recibes una propuesta detallada.",
  },
  {
    titulo: "Instalamos y dejamos todo configurado",
    texto: "Nuestro equipo instala, cablea y deja las cámaras y la app listas en tu celular.",
  },
  {
    titulo: "Soporte y garantía local",
    texto: "Acompañamiento post venta, mantenimiento y garantía con nosotros, en Bolivia.",
  },
];

export default function HowWeWork() {
  return (
    <section className="border-t border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold">Cómo <span className="marca-texto-azul">trabajamos</span></h2>
          <p className="mt-3 text-neutral-600 dark:text-neutral-400">
            Cuatro pasos simples para pasar de la duda a un sistema funcionando.
          </p>
        </div>

        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PASOS.map((paso, i) => (
            <li
              key={paso.titulo}
              className="relative flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 text-base font-bold leading-snug">
                {paso.titulo}
              </h3>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                {paso.texto}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
