import AccountManager from "../../../components/AccountManager";

/** Ficha de un usuario del sistema (solo root). Next 16: params es Promise. */
export default async function CuentaDeUsuarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AccountManager userId={id} />;
}
