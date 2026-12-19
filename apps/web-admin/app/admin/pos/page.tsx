import CartWorkspace from "../../components/CartWorkspace";
import PageHeader from "../../components/ui/PageHeader";

export default function PosPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="POS"
        description="Venta directa: armá la venta y cobrala en el momento."
        badge="Cobro inmediato"
        accent="bg-gold-500"
      />
      <CartWorkspace kind="pos" />
    </div>
  );
}
