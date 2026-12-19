"use client";

import CartWorkspace from "../../components/CartWorkspace";
import PageHeader from "../../components/ui/PageHeader";

export default function QuotesPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Cotizaciones"
        description="Arma cotizaciones y conviértelas en ventas"
      />
      <CartWorkspace kind="quote" />
    </div>
  );
}