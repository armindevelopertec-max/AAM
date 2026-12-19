"use client";

import CartWorkspace from "../../components/CartWorkspace";
import PageHeader from "../../components/ui/PageHeader";

export default function QuotesPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Cotizaciones"
        description="Arma cotizaciones y conviértelas en ventas"
        badge="Vigencia y anticipo"
        accent="bg-amber-500"
      />
      <CartWorkspace kind="quote" />
    </div>
  );
}