"use client";

import { useRouter } from "next/navigation";
import TypeOfPlace from "./TypeOfPlace";

/**
 * Al elegir un escenario en la pagina /necesidades se navega al catalogo de
 * kits, ya filtrado por ese tipo de lugar.
 */
export default function NecesidadesSelector() {
  const router = useRouter();

  return <TypeOfPlace alElegir={() => router.push("/kits")} />;
}
