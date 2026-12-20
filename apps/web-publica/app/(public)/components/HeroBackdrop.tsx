"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

/** Fotos libres de Unsplash, optimizadas y servidas desde /public/hero. */
const IMAGENES = [
  "/hero/hero-camara.webp",
  "/hero/hero-poste.webp",
  "/hero/hero-muro.webp",
];

export default function HeroBackdrop() {
  const [indice, setIndice] = useState(0);
  const [sinMovimiento, setSinMovimiento] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setSinMovimiento(mq.matches);
    const onChange = (evento: MediaQueryListEvent) =>
      setSinMovimiento(evento.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (sinMovimiento) return;
    const id = setInterval(
      () => setIndice((actual) => (actual + 1) % IMAGENES.length),
      7000,
    );
    return () => clearInterval(id);
  }, [sinMovimiento]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {IMAGENES.map((src, i) => (
        <div
          key={src}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            i === indice ? "opacity-100" : "opacity-0"
          }`}
        >
          <Image
            src={src}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            className="object-cover saturate-[0.8] sepia-[0.18] contrast-[1.05] brightness-105"
          />
        </div>
      ))}

      {/* Velo dorado muy tenue: quita el frio digital sin teñir la foto */}
      <div className="absolute inset-0 bg-gold-400/15 mix-blend-overlay" />

      {/* Degradado claro/oscuro: la foto se apaga a la izquierda, donde va el texto */}
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-background/5 dark:via-background/70 dark:to-background/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-background/55 via-transparent to-transparent dark:from-background/45" />
    </div>
  );
}
