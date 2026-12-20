import { redirect } from "next/navigation";

// La raiz del dominio del panel (aam.segtecam.space) no es una pagina:
// el destino es el dashboard. Si no hay sesion, AppShell rebota a /login.
export default function RootPage() {
  redirect("/admin/dashboard");
}
