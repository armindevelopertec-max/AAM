"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import ClientPicker from "./ClientPicker";
import CartDrawer, { cartItemCount, type CartLine } from "./CartDrawer";
import { useCartStore } from "./CartStore";
import {
  createKit,
  createQuote,
  createSale,
  getClients,
  getKitImageUrl,
  formatMoney,
  updateKit,
  uploadKitImage,
  type Client,
} from "../lib/api";

const INSTALL_ID = -1;
const MAINTENANCE_ID = -2;

function computeExpiresLabel(days: number): string {
  const date = new Date(Date.now() + Math.max(1, days) * 24 * 60 * 60 * 1000);
  return date.toLocaleDateString("es-MX");
}

function makeInstallLine(puntos: number, precio: number): CartLine {
  return {
    productId: INSTALL_ID,
    fuente: "",
    moneda: "BOB",
    name: "Instalación de cámaras",
    sku: "SERVICIO",
    quantity: Math.max(1, puntos),
    unitPrice: Math.max(0, precio),
    originalPrice: Math.max(0, precio),
    costPrice: 0,
    imageUrl: null,
    isInstall: true,
  };
}

function makeMaintenanceLine(precio: number): CartLine {
  return {
    productId: MAINTENANCE_ID,
    fuente: "",
    moneda: "BOB",
    name: "Mantenimiento",
    sku: "SERVICIO",
    quantity: 1,
    unitPrice: Math.max(0, precio),
    originalPrice: Math.max(0, precio),
    costPrice: 0,
    imageUrl: null,
    isInstall: true,
  };
}

function ClientBlock({
  clients,
  value,
  onChange,
  onClientCreated,
}: {
  clients: Client[];
  value: Client | null;
  onChange: (client: Client | null) => void;
  onClientCreated: (client: Client) => void;
}) {
  return (
    <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-neutral-700">
      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
        Cliente
      </label>
      <ClientPicker
        clients={clients}
        value={value}
        onChange={onChange}
        onClientCreated={onClientCreated}
      />
    </div>
  );
}

function InstallationBlock({
  withInstallation,
  installDate,
  installTime,
  installPoints,
  installPricePerPoint,
  onToggle,
  onField,
  onSyncPoints,
  onSyncPrice,
}: {
  withInstallation: boolean;
  installDate: string;
  installTime: string;
  installPoints: string;
  installPricePerPoint: string;
  onToggle: (checked: boolean) => void;
  onField: (
    key: "installDate" | "installTime" | "installPoints" | "installPricePerPoint",
    value: string,
  ) => void;
  onSyncPoints: (puntos: number) => void;
  onSyncPrice: (precio: number) => void;
}) {
  return (
    <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-800">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={withInstallation}
          onChange={(e) => onToggle(e.target.checked)}
          className="h-4 w-4 rounded accent-blue-500"
        />
        Incluye instalación
      </label>
      {withInstallation && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Fecha
            </label>
            <input
              type="date"
              value={installDate}
              onChange={(e) => onField("installDate", e.target.value)}
              className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Hora
            </label>
            <input
              type="time"
              value={installTime}
              onChange={(e) => onField("installTime", e.target.value)}
              className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Puntos
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={installPoints}
              onChange={(e) => {
                onField("installPoints", e.target.value);
                if (withInstallation) onSyncPoints(parseInt(e.target.value, 10));
              }}
              className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Precio/punto
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={installPricePerPoint}
              onChange={(e) => {
                onField("installPricePerPoint", e.target.value);
                if (withInstallation) onSyncPrice(Number(e.target.value));
              }}
              className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function MaintenanceBlock({
  withMaintenance,
  maintenanceDate,
  maintenanceTime,
  maintenancePrice,
  onToggle,
  onField,
}: {
  withMaintenance: boolean;
  maintenanceDate: string;
  maintenanceTime: string;
  maintenancePrice: string;
  onToggle: (checked: boolean) => void;
  onField: (
    key: "maintenanceDate" | "maintenanceTime" | "maintenancePrice",
    value: string,
  ) => void;
}) {
  return (
    <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-800">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={withMaintenance}
          onChange={(e) => onToggle(e.target.checked)}
          className="h-4 w-4 rounded accent-blue-500"
        />
        Incluye mantenimiento
      </label>
      {withMaintenance && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Fecha
            </label>
            <input
              type="date"
              value={maintenanceDate}
              onChange={(e) => onField("maintenanceDate", e.target.value)}
              className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Hora
            </label>
            <input
              type="time"
              value={maintenanceTime}
              onChange={(e) => onField("maintenanceTime", e.target.value)}
              className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Precio
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={maintenancePrice}
              onChange={(e) => onField("maintenancePrice", e.target.value)}
              className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
        </div>
      )}
    </div>
  );

}

/** Totales de un carrito: misma fórmula para POS, cotización y kit. */
function cartTotals(lines: CartLine[]) {
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const subtotalOriginal = lines.reduce(
    (s, l) => s + l.originalPrice * l.quantity,
    0,
  );
  return {
    subtotal,
    subtotalOriginal,
    totalItems: lines.reduce((s, l) => s + cartItemCount(l), 0),
    savings: subtotalOriginal - subtotal,
    moneda: lines[0]?.moneda ?? "BOB",
  };
}

/** Ítems para crear venta/cotización: los servicios van sin productId. */
function toDocumentItems(lines: CartLine[]) {
  return lines.map((l) =>
    l.productId === INSTALL_ID || l.productId === MAINTENANCE_ID
      ? {
          quantity: l.quantity,
          precio: l.unitPrice,
          nombre: l.name,
          sku: l.sku,
        }
      : {
          productId: l.productId,
          fuente: l.fuente || undefined,
          quantity: l.quantity,
          precio: l.unitPrice,
        },
  );
}

export default function CartDock() {
  const {
    pos,
    setPosLines,
    setPosClientId,
    setPosField,
    quote,
    setQuoteLines,
    setQuoteClientId,
    setQuoteField,
    resetQuote,
    kit,
    setKitLines,
    setKitName,
    setKitDescription,
    setKitPriceOverride,
    setKitImageUrl,
    resetKit,
    bumpKitRevision,
    bumpDocuments,
    dockOpen,
    openDock,
    closeDock,
  } = useCartStore();

  const [clientList, setClientList] = useState<Client[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Los avisos se ocultan solos: el de éxito a los 3 s y el de error a los 6 s,
  // para que no tapen el botón verde del POS ni queden pegados en pantalla.
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showSuccess = useCallback((message: string) => {
    if (successTimer.current) clearTimeout(successTimer.current);
    setSuccess(message);
    successTimer.current = setTimeout(() => setSuccess(null), 3000);
  }, []);
  const showError = useCallback((message: string) => {
    if (errorTimer.current) clearTimeout(errorTimer.current);
    setError(message);
    errorTimer.current = setTimeout(() => setError(null), 6000);
  }, []);
  const clearSuccess = useCallback(() => {
    if (successTimer.current) clearTimeout(successTimer.current);
    setSuccess(null);
  }, []);
  const clearError = useCallback(() => {
    if (errorTimer.current) clearTimeout(errorTimer.current);
    setError(null);
  }, []);
  useEffect(() => {
    return () => {
      if (successTimer.current) clearTimeout(successTimer.current);
      if (errorTimer.current) clearTimeout(errorTimer.current);
    };
  }, []);
  const [cartMenuOpen, setCartMenuOpen] = useState(false);
  const [kitCoverFile, setKitCoverFile] = useState<File | null>(null);
  const [kitCoverPreview, setKitCoverPreview] = useState<string | null>(null);
  const kitCoverObjectUrl = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    getClients()
      .then((result) => {
        if (active) setClientList(result);
      })
      .catch(() => {
        // El usuario puede crear el cliente desde el picker igualmente
      });
    return () => {
      active = false;
    };
  }, []);

  const posClient = clientList.find((c) => c.id === pos.clientId) ?? null;
  const quoteClient = clientList.find((c) => c.id === quote.clientId) ?? null;

  // ── Cálculos por carrito (misma fórmula para POS, cotización y kit) ──
  const posT = cartTotals(pos.lines);
  const posSubtotal = posT.subtotal;
  const posSubtotalOriginal = posT.subtotalOriginal;
  const posTotal = posSubtotal;
  const posTotalItems = posT.totalItems;
  const posTotalSavings = posT.savings;
  const posMoneda = posT.moneda;

  const quoteT = cartTotals(quote.lines);
  const quoteSubtotal = quoteT.subtotal;
  const quoteSubtotalOriginal = quoteT.subtotalOriginal;
  const quoteTotal = quoteSubtotal;
  const quoteTotalItems = quoteT.totalItems;
  const quoteTotalSavings = quoteT.savings;
  const quoteMoneda = quoteT.moneda;
  const quoteAdvance = Math.max(0, Number(quote.advancePayment) || 0);
  const quoteBalance = Math.max(quoteTotal - quoteAdvance, 0);
  const validDaysNum = Math.max(1, Number(quote.validDays) || 7);
  const [expiresLabel, setExpiresLabel] = useState(() =>
    computeExpiresLabel(validDaysNum),
  );

  const kitT = cartTotals(kit.lines);
  const kitSubtotal = kitT.subtotal;
  const kitSubtotalOriginal = kitT.subtotalOriginal;
  const kitTotalItems = kitT.totalItems;
  const kitTotalSavings = kitT.savings;
  const kitMoneda = kitT.moneda;
  const kitOverride = Math.max(0, Number(kit.priceOverride) || 0);
  const kitTotal = kitOverride > 0 ? kitOverride : kitSubtotal;

  // ── Líneas y servicios: lógica única parametrizada por carrito ──
  // (Antes había una copia completa de cada handler para POS y cotización.)
  type ServiceKind = "pos" | "quote";
  type AnyKind = ServiceKind | "kit";
  type SetCartLines = Dispatch<SetStateAction<CartLine[]>>;
  type SetCartField = (key: string, value: string | boolean) => void;
  const serviceSetters: Record<
    ServiceKind,
    {
      setLines: SetCartLines;
      setField: SetCartField;
      installPoints: string;
      installPricePerPoint: string;
      maintenancePrice: string;
    }
  > = {
    pos: {
      setLines: setPosLines,
      setField: setPosField as unknown as SetCartField,
      installPoints: pos.installPoints,
      installPricePerPoint: pos.installPricePerPoint,
      maintenancePrice: pos.maintenancePrice,
    },
    quote: {
      setLines: setQuoteLines,
      setField: setQuoteField as unknown as SetCartField,
      installPoints: quote.installPoints,
      installPricePerPoint: quote.installPricePerPoint,
      maintenancePrice: quote.maintenancePrice,
    },
  };
  const setLinesFor = (kind: AnyKind): SetCartLines =>
    kind === "kit" ? setKitLines : serviceSetters[kind].setLines;

  function toggleInstallation(kind: ServiceKind, checked: boolean) {
    const cart = serviceSetters[kind];
    cart.setField("withInstallation", checked);
    cart.setLines((current) =>
      checked
        ? [
            ...current.filter((l) => l.productId !== INSTALL_ID),
            makeInstallLine(
              Math.max(1, parseInt(cart.installPoints, 10) || 1),
              Math.max(0, Number(cart.installPricePerPoint) || 0),
            ),
          ]
        : current.filter((l) => l.productId !== INSTALL_ID),
    );
  }

  function syncInstallation(
    kind: ServiceKind,
    puntosOverride?: number,
    precioOverride?: number,
  ) {
    const cart = serviceSetters[kind];
    const puntos = Math.max(
      1,
      (puntosOverride ?? parseInt(cart.installPoints, 10)) || 1,
    );
    const precio = Math.max(
      0,
      (precioOverride ?? Number(cart.installPricePerPoint)) || 0,
    );
    cart.setLines((current) => [
      ...current.filter((l) => l.productId !== INSTALL_ID),
      makeInstallLine(puntos, precio),
    ]);
  }

  function toggleMaintenance(kind: ServiceKind, checked: boolean) {
    const cart = serviceSetters[kind];
    cart.setField("withMaintenance", checked);
    cart.setLines((current) =>
      checked
        ? [
            ...current.filter((l) => l.productId !== MAINTENANCE_ID),
            makeMaintenanceLine(Math.max(0, Number(cart.maintenancePrice) || 0)),
          ]
        : current.filter((l) => l.productId !== MAINTENANCE_ID),
    );
  }

  function setServicePrice(
    kind: ServiceKind,
    productId: typeof INSTALL_ID | typeof MAINTENANCE_ID,
    field: string,
    price: number,
  ) {
    const v = Math.max(price, 0);
    const cart = serviceSetters[kind];
    cart.setField(field, String(v));
    cart.setLines((current) =>
      current.map((l) =>
        l.productId === productId ? { ...l, unitPrice: v, originalPrice: v } : l,
      ),
    );
  }

  function setLinePrice(kind: AnyKind, productId: number, price: number) {
    const v = Math.max(price, 0);
    if (kind !== "kit" && productId === INSTALL_ID) {
      setServicePrice(kind, INSTALL_ID, "installPricePerPoint", v);
      return;
    }
    if (kind !== "kit" && productId === MAINTENANCE_ID) {
      setServicePrice(kind, MAINTENANCE_ID, "maintenancePrice", v);
      return;
    }
    setLinesFor(kind)((current) =>
      current.map((l) =>
        l.productId === productId ? { ...l, unitPrice: v } : l,
      ),
    );
  }

  function setLineQuantity(kind: AnyKind, productId: number, qty: number) {
    if (kind !== "kit" && productId === INSTALL_ID) {
      const next = Math.max(1, qty);
      serviceSetters[kind].setField("installPoints", String(next));
      serviceSetters[kind].setLines((current) =>
        current.map((l) =>
          l.productId === INSTALL_ID ? { ...l, quantity: next } : l,
        ),
      );
      return;
    }
    if (kind !== "kit" && productId === MAINTENANCE_ID) {
      const next = Math.max(1, qty);
      serviceSetters[kind].setLines((current) =>
        current.map((l) =>
          l.productId === MAINTENANCE_ID ? { ...l, quantity: next } : l,
        ),
      );
      return;
    }
    setLinesFor(kind)((current) =>
      current
        .map((l) =>
          l.productId === productId ? { ...l, quantity: Math.max(qty, 0) } : l,
        )
        .filter((l) => l.quantity > 0),
    );
  }

  function removeLine(kind: AnyKind, productId: number) {
    if (kind !== "kit") {
      if (productId === INSTALL_ID)
        serviceSetters[kind].setField("withInstallation", false);
      if (productId === MAINTENANCE_ID)
        serviceSetters[kind].setField("withMaintenance", false);
    }
    setLinesFor(kind)((current) =>
      current.filter((l) => l.productId !== productId),
    );
  }

  // Wrappers con los nombres que ya usa el JSX de cada carrito.
  const togglePosInstallation = (checked: boolean) =>
    toggleInstallation("pos", checked);
  const syncPosInstallation = (puntos?: number, precio?: number) =>
    syncInstallation("pos", puntos, precio);
  const togglePosMaintenance = (checked: boolean) =>
    toggleMaintenance("pos", checked);
  const handlePosLinePrice = (productId: number, price: number) =>
    setLinePrice("pos", productId, price);
  const setPosQuantity = (productId: number, qty: number) =>
    setLineQuantity("pos", productId, qty);
  const removePosLine = (productId: number) => removeLine("pos", productId);

  const toggleQuoteInstallation = (checked: boolean) =>
    toggleInstallation("quote", checked);
  const syncQuoteInstallation = (puntos?: number, precio?: number) =>
    syncInstallation("quote", puntos, precio);
  const toggleQuoteMaintenance = (checked: boolean) =>
    toggleMaintenance("quote", checked);
  const handleQuoteLinePrice = (productId: number, price: number) =>
    setLinePrice("quote", productId, price);
  const setQuoteQuantity = (productId: number, qty: number) =>
    setLineQuantity("quote", productId, qty);
  const removeQuoteLine = (productId: number) => removeLine("quote", productId);

  const setKitQuantity = (productId: number, qty: number) =>
    setLineQuantity("kit", productId, qty);
  const removeKitLine = (productId: number) => removeLine("kit", productId);
  const handleKitLinePrice = (productId: number, price: number) =>
    setLinePrice("kit", productId, price);

  const handleKitCoverFile = useCallback((file: File) => {
    setKitCoverFile(file);
    if (kitCoverObjectUrl.current) URL.revokeObjectURL(kitCoverObjectUrl.current);
    const url = URL.createObjectURL(file);
    kitCoverObjectUrl.current = url;
    setKitCoverPreview(url);
    setKitImageUrl(null);
  }, [setKitImageUrl]);

  useEffect(() => {
    return () => {
      if (kitCoverObjectUrl.current) URL.revokeObjectURL(kitCoverObjectUrl.current);
    };
  }, []);

  async function handleKitSave() {
    clearError();
    clearSuccess();
    if (!kit.name.trim()) {
      showError("El kit necesita un nombre");
      return;
    }
    if (kit.lines.length === 0) {
      showError("El kit debe incluir al menos un producto");
      return;
    }
    setSaving(true);
    try {
      const items = kit.lines.map((l) => ({
        productId: l.isInstall ? undefined : l.productId,
        fuente: l.isInstall ? undefined : l.fuente || undefined,
        quantity: l.quantity,
        precio: l.unitPrice,
        nombre: l.name,
        sku: l.sku,
      }));
      const payload = {
        name: kit.name.trim(),
        description: kit.description.trim() || undefined,
        priceOverride: kitOverride > 0 ? kitOverride : undefined,
        items,
      };
      const saved = kit.editingId
        ? await updateKit(kit.editingId, payload)
        : await createKit(payload);
      if (kitCoverFile) await uploadKitImage(saved.id, kitCoverFile);
      showSuccess(
        kit.editingId
          ? "Kit actualizado"
          : `Kit "${saved.name}" creado por ${formatMoney(saved.subtotal, kitMoneda)}`,
      );
      resetKit();
      setKitCoverFile(null);
      setKitCoverPreview(null);
      bumpKitRevision();
      closeDock();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Error al guardar el kit");
    } finally {
      setSaving(false);
    }
  }

  // ── Acciones ──
  async function submitDocument(kind: ServiceKind) {
    clearError();
    clearSuccess();
    setSaving(true);
    try {
      if (kind === "pos") {
        const sale = await createSale({
          clientId: posClient?.id,
          discount: 0,
          items: toDocumentItems(pos.lines),
        });
        showSuccess(`Venta Code ${sale.code ?? sale.followNumber ?? sale.number} registrada por ${formatMoney(sale.total, posMoneda)}`);
        bumpDocuments();
        setPosLines([]);
        setPosClientId(null);
        setPosField("withInstallation", false);
        setPosField("installDate", "");
        setPosField("installTime", "");
        setPosField("installPoints", "1");
        setPosField("installPricePerPoint", "100");
        setPosField("withMaintenance", false);
        setPosField("maintenanceDate", "");
        setPosField("maintenanceTime", "");
        setPosField("maintenancePrice", "0");
      } else {
        const q = await createQuote({
          clientId: quoteClient?.id,
          discount: Math.max(0, quoteTotalSavings),
          validDays: validDaysNum,
          items: toDocumentItems(quote.lines),
        });
        showSuccess(`Cotización Code ${q.code ?? q.followNumber ?? q.number} creada por ${formatMoney(q.total, quoteMoneda)}`);
        bumpDocuments();
        resetQuote();
      }
      closeDock();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSaving(false);
    }
  }

  const handlePosCheckout = () => submitDocument("pos");
  const handleQuoteCreate = () => submitDocument("quote");

  const cartOptions = [
    { kind: "pos" as const, label: "POS", count: posTotalItems, dot: "bg-gold-500", icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M2 2h2l2.4 12.5a2 2 0 0 0 2 1.5h8.7a2 2 0 0 0 2-1.6L21 7H6" /></svg>) },
    { kind: "quote" as const, label: "Cotización", count: quoteTotalItems, dot: "bg-amber-500", icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M16 13H8M16 17H8M10 9H8" /></svg>) },
    { kind: "kit" as const, label: "Kit", count: kitTotalItems, dot: "bg-indigo-500", icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><path d="m3.3 7 8.7 5 8.7-5M12 22V12" /></svg>) },
  ];
  const totalCartItems = posTotalItems + quoteTotalItems + kitTotalItems;

  return (
    <>
      {/* ── Botón flotante de carritos: uno solo, con menú de los 3 carritos ── */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
        {cartMenuOpen && (
          <div className="flex flex-col gap-1 rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
            {cartOptions.map((option) => (
              <button
                key={option.kind}
                onClick={() => {
                  openDock(option.kind);
                  setCartMenuOpen(false);
                }}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${option.dot}`} />
                {option.icon}
                <span className="flex-1">{option.label}</span>
                {option.count > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-bold text-white">
                    {option.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => setCartMenuOpen((v) => !v)}
          aria-label="Carritos"
          aria-expanded={cartMenuOpen}
          className="relative flex h-14 items-center gap-2 rounded-full bg-neutral-900 px-4 text-white shadow-xl transition hover:bg-neutral-800 active:scale-95 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6"><path d="M2 2h2l2.4 12.5a2 2 0 0 0 2 1.5h8.7a2 2 0 0 0 2-1.6L21 7H6" /></svg>
          <span className="hidden text-sm font-bold sm:inline">Carritos</span>
          {totalCartItems > 0 && (
            <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1.5 text-xs font-bold text-white dark:border-neutral-900">
              {totalCartItems}
            </span>
          )}
        </button>
      </div>

      {/* ── Drawer POS ── */}
      <CartDrawer
        buttonless
        open={dockOpen === "pos"}
        setOpen={closeDock}
        title="Carrito POS"
        emptyMessage="Agregá productos del catálogo."
        lines={pos.lines}
        subtotalOriginal={posSubtotalOriginal}
        totalSavings={posTotalSavings}
        total={posTotal}
        totalItems={posTotalItems}
        moneda={posMoneda}
        extra={
          pos.lines.length > 0 ? (
            <>
              <ClientBlock
                clients={clientList}
                value={posClient}
                onChange={(c) => setPosClientId(c?.id ?? null)}
                onClientCreated={(c) =>
                  setClientList((cur) =>
                    cur.some((x) => x.id === c.id) ? cur : [...cur, c],
                  )
                }
              />
              <InstallationBlock
                withInstallation={pos.withInstallation}
                installDate={pos.installDate}
                installTime={pos.installTime}
                installPoints={pos.installPoints}
                installPricePerPoint={pos.installPricePerPoint}
                onToggle={togglePosInstallation}
                onField={(key, value) => setPosField(key, value)}
                onSyncPoints={(puntos) => syncPosInstallation(puntos)}
                onSyncPrice={(precio) => syncPosInstallation(undefined, precio)}
              />
              <MaintenanceBlock
                withMaintenance={pos.withMaintenance}
                maintenanceDate={pos.maintenanceDate}
                maintenanceTime={pos.maintenanceTime}
                maintenancePrice={pos.maintenancePrice}
                onToggle={togglePosMaintenance}
                onField={(key, value) => setPosField(key, value)}
              />
            </>
          ) : undefined
        }
        actionLabel="Cobrar venta"
        actionBusyLabel="Registrando…"
        busy={saving}
        onAction={handlePosCheckout}
        onSetQuantity={setPosQuantity}
        onRemoveLine={removePosLine}
        onPriceChange={handlePosLinePrice}
      />

      {/* ── Drawer Cotización ── */}
      <CartDrawer
        buttonless
        open={dockOpen === "quote"}
        setOpen={closeDock}
        title="Carrito Cotización"
        emptyMessage="Agregá productos del catálogo."
        lines={quote.lines}
        subtotalOriginal={quoteSubtotalOriginal}
        totalSavings={quoteTotalSavings}
        total={quoteTotal}
        totalItems={quoteTotalItems}
        moneda={quoteMoneda}
        advance={quoteAdvance}
        balance={quoteBalance}
        extra={
          quote.lines.length > 0 ? (
            <>
              <ClientBlock
                clients={clientList}
                value={quoteClient}
                onChange={(c) => setQuoteClientId(c?.id ?? null)}
                onClientCreated={(c) =>
                  setClientList((cur) =>
                    cur.some((x) => x.id === c.id) ? cur : [...cur, c],
                  )
                }
              />
              <InstallationBlock
                withInstallation={quote.withInstallation}
                installDate={quote.installDate}
                installTime={quote.installTime}
                installPoints={quote.installPoints}
                installPricePerPoint={quote.installPricePerPoint}
                onToggle={toggleQuoteInstallation}
                onField={(key, value) => setQuoteField(key, value)}
                onSyncPoints={(puntos) => syncQuoteInstallation(puntos)}
                onSyncPrice={(precio) => syncQuoteInstallation(undefined, precio)}
              />
              <MaintenanceBlock
                withMaintenance={quote.withMaintenance}
                maintenanceDate={quote.maintenanceDate}
                maintenanceTime={quote.maintenanceTime}
                maintenancePrice={quote.maintenancePrice}
                onToggle={toggleQuoteMaintenance}
                onField={(key, value) => setQuoteField(key, value)}
              />
              <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                <div className="flex items-end gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Vigencia
                    </label>
                    <input
                      type="number"
                      value={quote.validDays}
                      onChange={(e) => {
                        setQuoteField("validDays", e.target.value);
                        setExpiresLabel(
                          computeExpiresLabel(
                            Math.max(1, Number(e.target.value) || 7),
                          ),
                        );
                      }}
                      min="1"
                      className="w-16 rounded-md border border-neutral-300 px-2 py-1.5 text-sm sm:w-20 dark:border-neutral-700 dark:bg-neutral-900"
                    />
                  </div>
                  <span className="pb-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                    días
                  </span>
                </div>
                <span className="pb-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                  Vence: {expiresLabel}
                </span>
              </div>
              <div className="mt-3">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Saldo adelanto
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={quote.advancePayment}
                  onChange={(e) => setQuoteField("advancePayment", e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-right text-sm dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </>
          ) : undefined
        }
        actionLabel="Crear cotización"
        actionBusyLabel="Creando…"
        busy={saving}
        onAction={handleQuoteCreate}
        onSetQuantity={setQuoteQuantity}
        onRemoveLine={removeQuoteLine}
        onPriceChange={handleQuoteLinePrice}
      />

      {/* ── Drawer Kit ── */}
      <CartDrawer
        buttonless
        open={dockOpen === "kit"}
        setOpen={closeDock}
        title={kit.editingId ? `Kit: ${kit.name || "sin nombre"}` : "Kit nuevo"}
        emptyMessage="Agregá productos del catálogo al kit."
        lines={kit.lines}
        subtotalOriginal={kitSubtotalOriginal}
        totalSavings={kitTotalSavings}
        total={kitTotal}
        totalItems={kitTotalItems}
        moneda={kitMoneda}
        extra={
          <div className="mt-3 flex flex-col gap-3 border-t border-neutral-200 pt-3 dark:border-neutral-700">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Nombre del kit
              </label>
              <input
                type="text"
                value={kit.name}
                onChange={(e) => setKitName(e.target.value)}
                placeholder="Ej. Kit residencial 4 cámaras"
                className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Descripción
              </label>
              <textarea
                value={kit.description}
                onChange={(e) => setKitDescription(e.target.value)}
                rows={2}
                placeholder="Descripción opcional del kit"
                className="w-full resize-none rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Imagen de portada
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleKitCoverFile(file);
                }}
                className="block w-full min-w-0 max-w-full text-xs text-neutral-500 file:mr-2 file:rounded-md file:border-0 file:bg-blue-500 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white dark:text-neutral-400"
              />
              {kitCoverPreview ? (
                <img
                  src={kitCoverPreview}
                  alt="Portada"
                  className="mt-2 h-24 w-full rounded-lg object-cover"
                />
              ) : kit.imageUrl ? (
                <img
                  src={getKitImageUrl(kit.imageUrl)!}
                  alt="Portada actual"
                  className="mt-2 h-24 w-full rounded-lg object-cover"
                />
              ) : null}
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Precio fijo (opcional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={kit.priceOverride}
                onChange={(e) => setKitPriceOverride(e.target.value)}
                placeholder={`Se calcula solo: ${formatMoney(kitSubtotal, kitMoneda)}`}
                className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-right text-sm dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
          </div>
        }
        actionLabel="Guardar kit"
        actionBusyLabel="Guardando…"
        busy={saving}
        actionDisabled={!kit.name.trim() || kit.lines.length === 0}
        onAction={handleKitSave}
        onSetQuantity={setKitQuantity}
        onRemoveLine={removeKitLine}
        onPriceChange={handleKitLinePrice}
      />

      {error && (
        <p className="fixed bottom-24 left-4 right-4 z-[80] max-w-none rounded-lg border border-red-200 bg-white p-3 text-sm text-red-600 shadow-lg sm:left-auto sm:right-6 sm:max-w-sm dark:border-red-900 dark:bg-neutral-900 dark:text-red-400">
          {error}
        </p>
      )}
      {success && (
        <p className="fixed bottom-24 left-4 right-4 z-[80] flex max-w-none items-start gap-2 rounded-lg border border-gold-300 bg-white p-3 text-sm font-medium text-gold-700 shadow-lg sm:left-auto sm:right-6 sm:max-w-sm dark:border-gold-800 dark:bg-neutral-900 dark:text-gold-400">
          <span
            aria-hidden
            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gold-600 text-[10px] font-bold text-white"
          >
            ✓
          </span>
          <span className="min-w-0">{success}</span>
        </p>
      )}
    </>
  );
}