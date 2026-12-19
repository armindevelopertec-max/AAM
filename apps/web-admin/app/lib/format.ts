// Helpers de formato compartidos del panel.
// (formatMoney vive en ./api; acá van los de fecha para no redefinirlos por pantalla.)

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString("es-MX");
  const time = date.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} ${time}`;
}
