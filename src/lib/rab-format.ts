import type { RabCategory, RabCompany, RabDocumentType, RabStatus, RabWorkType } from "@/types/rab";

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

const rupiahFormatter = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0, maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

/** "Rp 1.250.000", whole rupiah like the PDF (non-breaking space normalised to a normal space). */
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

export const RAB_ROUNDING_LABELS: Record<number, string> = {
  0: "Tanpa pembulatan",
  1000: "Ke bawah, per ribu",
  10000: "Ke bawah, per 10 ribu",
  100000: "Ke bawah, per 100 ribu",
  1000000: "Ke bawah, per juta",
};

/** A, B, ..., Z, AA ... (same as the PDF). */
export function sectionLetter(index: number): string {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    out = String.fromCharCode(65 + r) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

/** Groups items by section in order of first appearance. */
export function groupRabItemsBySection<T extends { section?: string | null }>(items: T[]): { title: string; items: T[] }[] {
  const groups: { title: string; items: T[] }[] = [];
  for (const item of items) {
    const title = (item.section || "").trim() || "Lain-lain";
    let group = groups.find((g) => g.title === title);
    if (!group) {
      group = { title, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

/** Mirrors the backend calculation (service-iot RabCalculator) for the live preview. */
export function calculateRabTotals(
  items: { volume: number; unit_price: number }[],
  overheadPercent: number,
  discountAmount: number,
  taxPercent: number,
  roundingUnit = 0,
  locationCount = 1,
) {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + calculateRabItemTotal(item.volume, item.unit_price), 0));
  const overhead_amount = roundMoney((subtotal * (Number(overheadPercent) || 0)) / 100);
  const dpp = Math.max(roundMoney(subtotal + overhead_amount - (Number(discountAmount) || 0)), 0);
  const tax_amount = roundMoney((dpp * (Number(taxPercent) || 0)) / 100);
  const grand_total = roundMoney(dpp + tax_amount);
  const unit = Number(roundingUnit) || 0;
  const rounded_total = unit > 0 ? Math.floor(grand_total / unit) * unit : grand_total;
  const final_total = roundMoney(rounded_total * Math.max(1, Math.floor(Number(locationCount) || 1)));
  return { subtotal, overhead_amount, tax_amount, grand_total, rounded_total, final_total };
}

export const RAB_COMPANY_LABELS: Record<RabCompany, string> = {
  cmc: "PT. Cahaya Mas Cemerlang (CMC)",
  lbl: "PT. Laut Bumi Langit (LBL)",
};

export const RAB_COMPANY_SHORT_LABELS: Record<RabCompany, string> = {
  cmc: "CMC",
  lbl: "Laut Bumi Langit",
};

const RAB_COMPANY_NAMES: Record<RabCompany, string> = {
  cmc: "PT. CAHAYA MAS CEMERLANG",
  lbl: "PT. LAUT BUMI LANGIT",
};

export const RAB_DOCUMENT_TYPE_LABELS: Record<RabDocumentType, string> = {
  rab: "RAB (Rencana Anggaran Biaya)",
  penawaran: "Surat Penawaran Harga",
};

export const RAB_DOCUMENT_TYPE_SHORT_LABELS: Record<RabDocumentType, string> = {
  rab: "RAB",
  penawaran: "Penawaran",
};

/** Sama dengan default backend (rabCompanies.ts). */
export const defaultLetterIntro = (company: RabCompany) =>
  `Menindaklanjuti kebutuhan akan pemeliharaan, maka perkenankan kami ${RAB_COMPANY_NAMES[company]} memberikan informasi harga sebagai berikut:`;

export const DEFAULT_LETTER_TERMS = [
  "Harga sudah termasuk PPN 11%",
  "Harga dapat berubah sesuai dengan kondisi di lapangan",
  "Harga hanya berlaku untuk item yang tertulis",
  "Harga penawaran tersebut berlaku selama 1 bulan sejak surat penawaran terbit",
  "Harga belum termasuk ongkir",
].join("\n");

export const DEFAULT_LETTER_SUBJECT = "Surat Penawaran Harga";
