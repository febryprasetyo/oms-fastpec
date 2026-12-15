import { z } from "zod";
import { RAB_CATEGORIES, RAB_COMPANIES, RAB_DOCUMENT_TYPES, RAB_WORK_TYPES } from "@/types/rab";

const numberInput = (message: string) =>
  z.preprocess((value) => (value === "" || value === null || value === undefined ? undefined : Number(value)), z.number({ required_error: message, invalid_type_error: message }));

export const RabItemFormSchema = z.object({
  master_item_id: z.number().nullable(),
  category: z.enum(RAB_CATEGORIES),
  description: z.string().trim().min(1, "Uraian wajib diisi"),
  volume: numberInput("Volume wajib diisi").pipe(z.number().gt(0, "Volume harus lebih dari 0")),
  unit: z.string().trim().min(1, "Satuan wajib diisi"),
  unit_price: numberInput("Harga wajib diisi").pipe(z.number().min(0, "Harga tidak boleh negatif")),
});

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

export const RabFormSchema = z.object({
  title: z.string().trim().min(1, "Judul pekerjaan wajib diisi").max(255),
  work_type: z.enum(RAB_WORK_TYPES),
  station_id: z.string(),
  client_name: z.string(),
  location: z.string(),
  rab_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi"),
  notes: z.string(),
  overhead_percent: numberInput("Overhead wajib diisi").pipe(z.number().min(0).max(100, "Maksimal 100%")),
  discount_amount: numberInput("Diskon wajib diisi").pipe(z.number().min(0, "Diskon tidak boleh negatif")),
  tax_percent: numberInput("PPN wajib diisi").pipe(z.number().min(0).max(100, "Maksimal 100%")),
  rounding_unit: z.string(),
  location_count: numberInput("Jumlah lokasi wajib diisi").pipe(z.number().int("Harus bilangan bulat").min(1, "Minimal 1 lokasi")),
  company: z.enum(RAB_COMPANIES),
  document_type: z.enum(RAB_DOCUMENT_TYPES),
  letter_no: z.string(),
  letter_subject: z.string(),
  recipient: z.string(),
  letter_place: z.string(),
  letter_intro: z.string(),
  letter_terms: z.string(),
  report_id: z.string(),
  ba_enabled: z.boolean(),
  ba_no: z.string(),
  ba_date: z.string(),
  ba_station_name: z.string(),
  ba_location: z.string(),
  ba_damages: z.array(z.object({ equipment: z.string(), tool_name: z.string(), status: z.string() })),
  ba_chronology: z.string(),
  ba_impact: z.string(),
  sections: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Judul bagian wajib diisi").max(255),
        items: z.array(RabItemFormSchema).min(1, "Tambahkan minimal satu item di bagian ini"),
      }),
    )
    .min(1, "Tambahkan minimal satu bagian"),
}).superRefine((values, ctx) => {
  if (values.document_type === "penawaran" && !values.recipient.trim()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["recipient"], message: "Tujuan surat (Kepada Yth) wajib diisi" });
  }
  if (!values.ba_enabled) return;
  if (!isDate(values.ba_date)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["ba_date"], message: "Tanggal BA wajib diisi" });
  if (!values.ba_station_name.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["ba_station_name"], message: "Nama stasiun wajib diisi" });
  if (values.ba_damages.length === 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["ba_damages"], message: "Tambahkan minimal satu baris kerusakan" });
  }
  values.ba_damages.forEach((damage, index) => {
    if (!damage.equipment.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["ba_damages", index, "equipment"], message: "Jenis peralatan wajib diisi" });
    }
  });
});

export type RabFormValues = z.input<typeof RabFormSchema>;
export type RabFormOutput = z.output<typeof RabFormSchema>;

export const RabMasterItemFormSchema = z.object({
  code: z.string(),
  name: z.string().trim().min(1, "Nama item wajib diisi"),
  category: z.enum(RAB_CATEGORIES),
  unit: z.string().trim().min(1, "Satuan wajib diisi"),
  unit_price: numberInput("Harga wajib diisi").pipe(z.number().min(0, "Harga tidak boleh negatif")),
  description: z.string(),
  is_active: z.boolean(),
});

export type RabMasterItemFormValues = z.input<typeof RabMasterItemFormSchema>;
export type RabMasterItemFormOutput = z.output<typeof RabMasterItemFormSchema>;
