"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useFieldArray, useWatch, type Control, type FieldErrors, type UseFormGetValues, type UseFormRegister, type UseFormSetValue } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useRabAuth } from "@/hook/useRab";
import {
  DEFAULT_LETTER_SUBJECT,
  DEFAULT_LETTER_TERMS,
  RAB_COMPANY_LABELS,
  RAB_DOCUMENT_TYPE_LABELS,
  defaultLetterIntro,
  todayInputValue,
} from "@/lib/rab-format";
import type { RabFormValues } from "@/schemas/rab.schema";
import { getReports, type Report } from "@/services/api/reports";
import { RAB_COMPANIES, RAB_DOCUMENT_TYPES, type RabCompany, type RabDocumentType } from "@/types/rab";

export const NO_REPORT = "none";

interface CardProps {
  control: Control<RabFormValues, unknown>;
  register: UseFormRegister<RabFormValues>;
  setValue: UseFormSetValue<RabFormValues>;
  getValues: UseFormGetValues<RabFormValues>;
  errors: FieldErrors<RabFormValues>;
}

const FieldError = ({ message }: { message?: string }) => (message ? <p className="text-[11px] font-medium text-red-600">{message}</p> : null);

const isDefaultIntro = (value: string) => !value.trim() || RAB_COMPANIES.some((company) => value.trim() === defaultLetterIntro(company));

export function RabDocumentCard({ control, register, setValue, getValues, errors }: CardProps) {
  const [company, documentType] = useWatch({ control, name: ["company", "document_type"] });
  const isOffer = documentType === "penawaran";

  const onCompanyChange = (value: string) => {
    const next = value as RabCompany;
    setValue("company", next, { shouldDirty: true });
    // Pembuka surat bawaan ikut nama perusahaan; teks yang sudah diubah pengguna dibiarkan.
    if (isDefaultIntro(getValues("letter_intro"))) setValue("letter_intro", defaultLetterIntro(next), { shouldDirty: true });
  };

  const onDocumentTypeChange = (value: string) => {
    const next = value as RabDocumentType;
    setValue("document_type", next, { shouldDirty: true });
    if (next !== "penawaran") return;
    if (!getValues("letter_subject").trim()) setValue("letter_subject", DEFAULT_LETTER_SUBJECT);
    if (!getValues("letter_place").trim()) setValue("letter_place", "Jakarta");
    if (!getValues("letter_intro").trim()) setValue("letter_intro", defaultLetterIntro(getValues("company")));
    if (!getValues("letter_terms").trim()) setValue("letter_terms", DEFAULT_LETTER_TERMS);
  };

  return (
    <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
      <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
        <CardTitle className="text-sm font-bold text-slate-800">Jenis Dokumen &amp; Penerbit</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 sm:p-5">
        <div className="space-y-1">
          <Label className="text-xs font-semibold text-slate-700">Perusahaan penerbit</Label>
          <Select value={company} onValueChange={onCompanyChange}>
            <SelectTrigger aria-label="Perusahaan penerbit" className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RAB_COMPANIES.map((value) => <SelectItem key={value} value={value}>{RAB_COMPANY_LABELS[value]}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-[11px] text-slate-500">Menentukan kop surat dan penanda tangan di PDF.</p>
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold text-slate-700">Jenis dokumen</Label>
          <Select value={documentType} onValueChange={onDocumentTypeChange}>
            <SelectTrigger aria-label="Jenis dokumen" className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RAB_DOCUMENT_TYPES.map((value) => <SelectItem key={value} value={value}>{RAB_DOCUMENT_TYPE_LABELS[value]}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-[11px] text-slate-500">{isOffer ? "Dicetak sebagai surat penawaran harga resmi ke instansi." : "Dicetak sebagai tabel RAB format KLHK."}</p>
        </div>

        {isOffer && (
          <>
            <div className="space-y-1">
              <Label htmlFor="rab-letter-no" className="text-xs font-semibold text-slate-700">No. Surat</Label>
              <Input id="rab-letter-no" {...register("letter_no")} placeholder="Kosongkan untuk nomor otomatis (NNN/SPH/...)" className="h-9 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rab-letter-subject" className="text-xs font-semibold text-slate-700">Perihal</Label>
              <Input id="rab-letter-subject" {...register("letter_subject")} className="h-9 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rab-recipient" className="text-xs font-semibold text-slate-700">Kepada Yth</Label>
              <Textarea id="rab-recipient" {...register("recipient")} rows={4} placeholder={"Kepala Pusat Data dan Informasi\nKementerian Lingkungan Hidup\ndi Jakarta"} className="text-sm" />
              <FieldError message={errors.recipient?.message} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rab-letter-place" className="text-xs font-semibold text-slate-700">Tempat surat</Label>
              <Input id="rab-letter-place" {...register("letter_place")} className="h-9 text-sm" />
              <Label htmlFor="rab-letter-intro" className="block pt-2 text-xs font-semibold text-slate-700">Kalimat pembuka</Label>
              <Textarea id="rab-letter-intro" {...register("letter_intro")} rows={3} className="text-sm" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="rab-letter-terms" className="text-xs font-semibold text-slate-700">Catatan / ketentuan (satu baris satu poin)</Label>
              <Textarea id="rab-letter-terms" {...register("letter_terms")} rows={5} className="text-sm" />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

interface BaCardProps extends CardProps {
  stations: { id: string; name: string; address?: string }[];
}

export const emptyBaDamage = () => ({ equipment: "", tool_name: "", status: "Mati Total" });

export function RabBaCard({ control, register, setValue, getValues, errors, stations }: BaCardProps) {
  const { token } = useRabAuth();
  const [enabled, reportId] = useWatch({ control, name: ["ba_enabled", "report_id"] });
  const { fields, append, remove } = useFieldArray({ control, name: "ba_damages" });
  const { data: reports = [] } = useQuery({
    queryKey: ["rab-reports"],
    queryFn: async () => ((await getReports(token, { limit: 50 }))?.data ?? []) as Report[],
    enabled: !!token && enabled,
  });

  const toggle = (checked: boolean) => {
    setValue("ba_enabled", checked, { shouldDirty: true });
    if (!checked) return;
    const station = stations.find((s) => s.id === getValues("station_id"));
    if (!getValues("ba_date")) setValue("ba_date", getValues("rab_date") || todayInputValue());
    if (!getValues("ba_station_name") && station) setValue("ba_station_name", station.name);
    if (!getValues("ba_location")) setValue("ba_location", getValues("location") || station?.address || "");
    if (getValues("ba_damages").length === 0) append(emptyBaDamage());
  };

  const onReportChange = (value: string) => {
    setValue("report_id", value === NO_REPORT ? "" : value, { shouldDirty: true });
    const report = reports.find((r) => String(r.id) === value);
    if (!report) return;
    if (!getValues("ba_chronology").trim()) setValue("ba_chronology", report.description ?? "", { shouldDirty: true });
    const station = stations.find((s) => s.id === String(report.station_uuid));
    if (station && !getValues("ba_station_name").trim()) setValue("ba_station_name", station.name, { shouldDirty: true });
  };

  const damagesError = (errors.ba_damages as { message?: string; root?: { message?: string } } | undefined)?.message ?? errors.ba_damages?.root?.message;

  return (
    <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b bg-slate-50/80 px-4 py-3 sm:px-5">
        <div>
          <CardTitle className="text-sm font-bold text-slate-800">Berita Acara Kerusakan</CardTitle>
          <p className="mt-0.5 text-[11px] text-slate-500">Dicetak sebagai halaman pertama PDF, dengan lampiran foto.</p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input type="checkbox" aria-label="Lampirkan Berita Acara Kerusakan" checked={!!enabled} onChange={(event) => toggle(event.target.checked)} className="h-4 w-4 accent-blue-600" />
          Lampirkan BA
        </label>
      </CardHeader>
      {enabled && (
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-semibold text-slate-700">Isi dari Laporan (opsional)</Label>
              <Select value={reportId || NO_REPORT} onValueChange={onReportChange}>
                <SelectTrigger aria-label="Laporan terkait" className="h-9 text-sm"><SelectValue placeholder="Pilih laporan" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value={NO_REPORT}>Tanpa laporan</SelectItem>
                  {reportId && !reports.some((r) => String(r.id) === reportId) && <SelectItem value={reportId}>Laporan #{reportId}</SelectItem>}
                  {reports.map((report) => (
                    <SelectItem key={report.id} value={String(report.id)}>#{report.id} {report.title} ({report.status})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-slate-500">Memilih laporan mengisi kronologi dari deskripsi laporan jika masih kosong.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="rab-ba-no" className="text-xs font-semibold text-slate-700">No. BA</Label>
              <Input id="rab-ba-no" {...register("ba_no")} placeholder="Kosongkan untuk nomor otomatis (NNN/BA-KM/...)" className="h-9 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rab-ba-date" className="text-xs font-semibold text-slate-700">Tanggal BA</Label>
              <Input id="rab-ba-date" type="date" {...register("ba_date")} className="h-9 text-sm" />
              <FieldError message={errors.ba_date?.message} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rab-ba-station" className="text-xs font-semibold text-slate-700">Nama stasiun</Label>
              <Input id="rab-ba-station" {...register("ba_station_name")} placeholder="Contoh: KLHK301" className="h-9 text-sm" />
              <FieldError message={errors.ba_station_name?.message} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rab-ba-location" className="text-xs font-semibold text-slate-700">Lokasi</Label>
              <Input id="rab-ba-location" {...register("ba_location")} className="h-9 text-sm" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-slate-700">Detail kerusakan</Label>
              <Button type="button" size="sm" variant="outline" onClick={() => append(emptyBaDamage())} className="h-8 text-xs">
                <Plus className="mr-1 h-4 w-4" />Baris
              </Button>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[560px] text-xs">
                <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-2 py-2">Jenis peralatan</th>
                    <th className="px-2 py-2">Nama alat</th>
                    <th className="px-2 py-2">Status kerusakan</th>
                    <th className="w-10 px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {fields.map((field, index) => (
                    <tr key={field.id} className="border-t align-top">
                      <td className="px-2 py-2">
                        <Input aria-label={`Jenis peralatan ${index + 1}`} {...register(`ba_damages.${index}.equipment`)} placeholder="Panel" className="h-8 text-xs" />
                        <FieldError message={errors.ba_damages?.[index]?.equipment?.message} />
                      </td>
                      <td className="px-2 py-2">
                        <Input aria-label={`Nama alat ${index + 1}`} {...register(`ba_damages.${index}.tool_name`)} placeholder="PSU 24 V" className="h-8 text-xs" />
                      </td>
                      <td className="px-2 py-2">
                        <Input aria-label={`Status kerusakan ${index + 1}`} {...register(`ba_damages.${index}.status`)} placeholder="Mati Total" className="h-8 text-xs" />
                      </td>
                      <td className="px-2 py-2">
                        <Button type="button" variant="ghost" size="icon" aria-label={`Hapus kerusakan ${index + 1}`} onClick={() => remove(index)} className="h-8 w-8">
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <FieldError message={damagesError} />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="rab-ba-chronology" className="text-xs font-semibold text-slate-700">Kronologi kejadian (opsional)</Label>
              <Textarea id="rab-ba-chronology" {...register("ba_chronology")} rows={4} className="text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rab-ba-impact" className="text-xs font-semibold text-slate-700">Dampak (opsional)</Label>
              <Textarea id="rab-ba-impact" {...register("ba_impact")} rows={4} placeholder="Contoh: Stasiun offline, data tidak terkirim" className="text-sm" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">Foto dokumentasi bisa diunggah dari halaman detail setelah disimpan.</p>
        </CardContent>
      )}
    </Card>
  );
}
