import type { RabCategory, RabStatus, RabWorkType } from "@/types/rab";

export const RAB_CATEGORY_LABELS: Record<RabCategory, string> = {
  material: "Material / Peralatan",
  jasa: "Jasa / Tenaga Kerja",
  transport: "Transportasi & Akomodasi",
  lainnya: "Lain-lain",
};

/** Short labels for compact controls such as the item-row category select. */
export const RAB_CATEGORY_SHORT_LABELS: Record<RabCategory, string> = {
  material: "Material",
  jasa: "Jasa",
  transport: "Transport",
  lainnya: "Lain-lain",
};

export const RAB_WORK_TYPE_LABELS: Record<RabWorkType, string> = {
  instalasi: "Instalasi",
  maintenance: "Maintenance",
  kalibrasi: "Kalibrasi",
  lainnya: "Lainnya",
};

export const RAB_STATUS_LABELS: Record<RabStatus, string> = {
  draft: "Draf",
  submitted: "Diajukan",
  approved: "Disetujui",
  rejected: "Ditolak",
};

const rupiahFormatter = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const numberFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

/** "Rp 1.250.000" (non-breaking space normalised to a normal space). */
export const formatRupiah = (value: number | null | undefined) => rupiahFormatter.format(Number(value) || 0).replace(/ /g, " ");

export const formatRabNumber = (value: number | null | undefined) => numberFormatter.format(Number(value) || 0);

export const formatRabDate = (value: string | null | undefined) => {
  if (!value) return "-";
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};

export const todayInputValue = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const roundMoney = (value: number) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const calculateRabItemTotal = (volume: number, unitPrice: number) => roundMoney((Number(volume) || 0) * (Number(unitPrice) || 0));

/** Mirrors the backend calculation (service-iot RabCalculator) for the live preview. */
export function calculateRabTotals(
  items: { volume: number; unit_price: number }[],
  overheadPercent: number,
  discountAmount: number,
  taxPercent: number,
) {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + calculateRabItemTotal(item.volume, item.unit_price), 0));
  const overhead_amount = roundMoney((subtotal * (Number(overheadPercent) || 0)) / 100);
  const dpp = Math.max(roundMoney(subtotal + overhead_amount - (Number(discountAmount) || 0)), 0);
  const tax_amount = roundMoney((dpp * (Number(taxPercent) || 0)) / 100);
  const grand_total = roundMoney(dpp + tax_amount);
  return { subtotal, overhead_amount, tax_amount, grand_total };
}
