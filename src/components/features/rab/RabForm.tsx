"use client";

import React, { useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FolderPlus, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useStations } from "@/hook/useCalibration";
import { useRabMasterItems } from "@/hook/useRab";
import {
  RAB_CATEGORY_LABELS,
  RAB_ROUNDING_LABELS,
  RAB_WORK_TYPE_LABELS,
  calculateRabItemTotal,
  calculateRabTotals,
  formatRabNumber,
  formatRupiah,
  groupRabItemsBySection,
  sectionLetter,
  todayInputValue,
} from "@/lib/rab-format";
import { cn } from "@/lib/utils";
import { RabBaCard, RabDocumentCard } from "@/components/features/rab/RabDocumentCards";
import { RabFormSchema, type RabFormOutput, type RabFormValues } from "@/schemas/rab.schema";
import { RAB_ROUNDING_UNITS, RAB_WORK_TYPES, type Rab, type RabCategory, type RabMasterItem, type RabPayload } from "@/types/rab";

const NO_STATION = "none";

type ItemValues = RabFormValues["sections"][number]["items"][number];

export const emptyRabItem = (category: RabCategory = "material"): ItemValues => ({
  master_item_id: null,
  category,
  description: "",
  volume: 1,
  unit: "",
  unit_price: 0,
});

export const emptyRabSection = (title = ""): RabFormValues["sections"][number] => ({ title, items: [emptyRabItem()] });

export const rabToFormValues = (rab?: Rab): RabFormValues => ({
  title: rab?.title ?? "",
  work_type: rab?.work_type ?? "instalasi",
  station_id: rab?.station_id ? String(rab.station_id) : NO_STATION,
  client_name: rab?.client_name ?? "",
  location: rab?.location ?? "",
  rab_date: rab?.rab_date?.slice(0, 10) ?? todayInputValue(),
  notes: rab?.notes ?? "",
  overhead_percent: rab?.overhead_percent ?? 0,
  discount_amount: rab?.discount_amount ?? 0,
  tax_percent: rab?.tax_percent ?? 11,
  rounding_unit: String(rab?.rounding_unit ?? 0),
  location_count: rab?.location_count ?? 1,
  company: rab?.company ?? "cmc",
  document_type: rab?.document_type ?? "rab",
  letter_no: rab?.letter_no ?? "",
  letter_subject: rab?.letter_subject ?? "",
  recipient: rab?.recipient ?? "",
  letter_place: rab?.letter_place ?? "",
  letter_intro: rab?.letter_intro ?? "",
  letter_terms: rab?.letter_terms ?? "",
  report_id: rab?.report_id ? String(rab.report_id) : "",
  ba_enabled: rab?.ba_enabled ?? false,
  ba_no: rab?.ba_no ?? "",
  ba_date: rab?.ba_date?.slice(0, 10) ?? "",
  ba_station_name: rab?.ba_station_name ?? "",
  ba_location: rab?.ba_location ?? "",
  ba_damages: (rab?.ba_damages ?? []).map((damage) => ({
    equipment: damage.equipment ?? "",
    tool_name: damage.tool_name ?? "",
    status: damage.status ?? "",
  })),
  ba_chronology: rab?.ba_chronology ?? "",
  ba_impact: rab?.ba_impact ?? "",
  sections: rab?.items?.length
    ? groupRabItemsBySection(rab.items).map((group) => ({
        title: group.title,
        items: group.items.map((item) => ({
          master_item_id: item.master_item_id ?? null,
          category: item.category,
          description: item.description,
          volume: item.volume,
          unit: item.unit,
          unit_price: item.unit_price,
        })),
      }))
    : [emptyRabSection()],
});

const nullable = (value: string) => (value.trim() ? value.trim() : null);

export const formValuesToPayload = (values: RabFormOutput): RabPayload => ({
  title: values.title.trim(),
  work_type: values.work_type,
  station_id: values.station_id && values.station_id !== NO_STATION ? Number(values.station_id) : null,
  client_name: nullable(values.client_name),
  location: nullable(values.location),
  rab_date: values.rab_date,
  notes: nullable(values.notes),
  overhead_percent: values.overhead_percent,
  discount_amount: values.discount_amount,
  tax_percent: values.tax_percent,
  rounding_unit: Number(values.rounding_unit) || 0,
  location_count: values.location_count,
  company: values.company,
  document_type: values.document_type,
  letter_no: nullable(values.letter_no),
  letter_subject: nullable(values.letter_subject),
  recipient: nullable(values.recipient),
  letter_place: nullable(values.letter_place),
  letter_intro: nullable(values.letter_intro),
  letter_terms: nullable(values.letter_terms),
  report_id: values.report_id ? Number(values.report_id) : null,
  ba_enabled: values.ba_enabled,
  ba_no: values.ba_enabled ? nullable(values.ba_no) : null,
  ba_date: values.ba_enabled && values.ba_date ? values.ba_date : null,
  ba_station_name: values.ba_enabled ? nullable(values.ba_station_name) : null,
  ba_location: values.ba_enabled ? nullable(values.ba_location) : null,
  ba_damages: values.ba_enabled
    ? values.ba_damages.map((damage) => ({ equipment: damage.equipment.trim(), tool_name: damage.tool_name.trim(), status: damage.status.trim() }))
    : null,
  ba_chronology: values.ba_enabled ? nullable(values.ba_chronology) : null,
  ba_impact: values.ba_enabled ? nullable(values.ba_impact) : null,
  items: values.sections.flatMap((section) =>
    section.items.map((item) => ({
      master_item_id: item.master_item_id,
      section: section.title.trim(),
      category: item.category,
      description: item.description.trim(),
      volume: item.volume,
      unit: item.unit.trim(),
      unit_price: item.unit_price,
    })),
  ),
});

interface RabFormProps {
  initial?: Rab;
  submitLabel: string;
  isPending?: boolean;
  onSubmit: (payload: RabPayload) => void | Promise<void>;
  onCancel: () => void;
}

const FieldError = ({ message }: { message?: string }) => (message ? <p className="text-[11px] font-medium text-red-600">{message}</p> : null);

export function RabForm({ initial, submitLabel, isPending, onSubmit, onCancel }: RabFormProps) {
  const form = useForm<RabFormValues, unknown, RabFormOutput>({
    resolver: zodResolver(RabFormSchema),
    defaultValues: rabToFormValues(initial),
  });
  const { control, register, handleSubmit, setValue, getValues, formState } = form;
  const { errors } = formState;
  const { fields: sectionFields, append: appendSection, remove: removeSection } = useFieldArray({ control, name: "sections" });
  const { data: stations = [] } = useStations();
  const { data: masterItems = [] } = useRabMasterItems({ active: true });

  const sections = useWatch({ control, name: "sections" }) ?? [];
  const [overhead, discount, tax, stationId, workType, roundingUnit, locationCount] = useWatch({
    control,
    name: ["overhead_percent", "discount_amount", "tax_percent", "station_id", "work_type", "rounding_unit", "location_count"],
  });
  const allItems = sections.flatMap((section) => section?.items ?? []);
  const totals = calculateRabTotals(
    allItems.map((item) => ({ volume: Number(item?.volume) || 0, unit_price: Number(item?.unit_price) || 0 })),
    Number(overhead) || 0,
    Number(discount) || 0,
    Number(tax) || 0,
    Number(roundingUnit) || 0,
    Number(locationCount) || 1,
  );
  const locations = Math.max(1, Math.floor(Number(locationCount) || 1));

  const onStationChange = (value: string) => {
    setValue("station_id", value, { shouldDirty: true });
    const station = stations.find((s) => s.id === value);
    if (station?.address && !form.getValues("location")) setValue("location", station.address, { shouldDirty: true });
  };

  const sectionsError = (errors.sections as { message?: string; root?: { message?: string } } | undefined)?.message ?? errors.sections?.root?.message;

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(formValuesToPayload(values)))} className="space-y-6" noValidate>
      <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
        <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
          <CardTitle className="text-sm font-bold text-slate-800">Informasi Pekerjaan</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 sm:p-5">
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="rab-title" className="text-xs font-semibold text-slate-700">Pekerjaan</Label>
            <Input id="rab-title" {...register("title")} placeholder="Contoh: Pengadaan Online Monitoring System OMS-1" className="h-9 text-sm" />
            <FieldError message={errors.title?.message} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Jenis Pekerjaan</Label>
            <Select value={workType} onValueChange={(value) => setValue("work_type", value as RabFormValues["work_type"], { shouldDirty: true })}>
              <SelectTrigger aria-label="Jenis Pekerjaan" className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {RAB_WORK_TYPES.map((type) => <SelectItem key={type} value={type}>{RAB_WORK_TYPE_LABELS[type]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="rab-date" className="text-xs font-semibold text-slate-700">Tanggal RAB (dicetak di tanda tangan)</Label>
            <Input id="rab-date" type="date" {...register("rab_date")} className="h-9 text-sm" />
            <FieldError message={errors.rab_date?.message} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Stasiun (opsional)</Label>
            <Select value={stationId} onValueChange={onStationChange}>
              <SelectTrigger aria-label="Stasiun" className="h-9 text-sm"><SelectValue placeholder="Pilih stasiun" /></SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value={NO_STATION}>Tanpa stasiun</SelectItem>
                {stations.map((station) => <SelectItem key={station.id} value={station.id}>{station.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="rab-client" className="text-xs font-semibold text-slate-700">Klien / Instansi</Label>
            <Input id="rab-client" {...register("client_name")} placeholder="Contoh: KLHK / Dinas LH Provinsi" className="h-9 text-sm" />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="rab-location" className="text-xs font-semibold text-slate-700">Lokasi</Label>
            <Input id="rab-location" {...register("location")} placeholder="Alamat atau lokasi pekerjaan" className="h-9 text-sm" />
          </div>
        </CardContent>
      </Card>

      <RabDocumentCard control={control} register={register} setValue={setValue} getValues={getValues} errors={errors} />

      {sectionFields.map((field, sectionIndex) => (
        <SectionCard
          key={field.id}
          index={sectionIndex}
          control={control}
          register={register}
          setValue={setValue}
          errors={errors}
          masterItems={masterItems}
          canRemove={sectionFields.length > 1}
          onRemove={() => removeSection(sectionIndex)}
        />
      ))}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="outline" size="sm" onClick={() => appendSection(emptyRabSection())} className="text-xs">
          <FolderPlus className="mr-1.5 h-4 w-4" />Tambah Bagian ({sectionLetter(sectionFields.length)})
        </Button>
        {sectionsError && <p className="text-xs font-medium text-red-600">{sectionsError}</p>}
      </div>

      <RabBaCard control={control} register={register} setValue={setValue} getValues={getValues} errors={errors} stations={stations} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
            <CardTitle className="text-sm font-bold text-slate-800">Catatan (opsional)</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            <Textarea aria-label="Catatan" {...register("notes")} rows={6} placeholder="Dicetak di bawah tabel jika diisi." className="text-sm" />
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
            <CardTitle className="text-sm font-bold text-slate-800">Ringkasan Biaya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-4 text-sm sm:p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="rab-tax" className="text-xs font-semibold text-slate-700">PPN (%)</Label>
                <Input id="rab-tax" type="number" step="any" min="0" max="100" {...register("tax_percent")} className="h-8 text-right text-xs" />
                <FieldError message={errors.tax_percent?.message} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rab-overhead" className="text-xs font-semibold text-slate-700">Overhead (%)</Label>
                <Input id="rab-overhead" type="number" step="any" min="0" max="100" {...register("overhead_percent")} className="h-8 text-right text-xs" />
                <FieldError message={errors.overhead_percent?.message} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rab-discount" className="text-xs font-semibold text-slate-700">Diskon (Rp)</Label>
                <Input id="rab-discount" type="number" step="any" min="0" {...register("discount_amount")} className="h-8 text-right text-xs" />
                <FieldError message={errors.discount_amount?.message} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-semibold text-slate-700">Pembulatan</Label>
                <Select value={roundingUnit} onValueChange={(value) => setValue("rounding_unit", value, { shouldDirty: true })}>
                  <SelectTrigger aria-label="Pembulatan" className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RAB_ROUNDING_UNITS.map((unit) => <SelectItem key={unit} value={String(unit)}>{RAB_ROUNDING_LABELS[unit]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="rab-locations" className="text-xs font-semibold text-slate-700">Jumlah Lokasi</Label>
                <Input id="rab-locations" type="number" step="1" min="1" {...register("location_count")} className="h-8 text-right text-xs" />
                <FieldError message={errors.location_count?.message} />
              </div>
            </div>
            <dl className="space-y-1.5 border-t pt-3">
              <SummaryRow label="Subtotal" value={totals.subtotal} />
              {totals.overhead_amount > 0 && <SummaryRow label={`Overhead (${formatRabNumber(Number(overhead) || 0)}%)`} value={totals.overhead_amount} />}
              {(Number(discount) || 0) > 0 && <SummaryRow label="Diskon" value={-(Number(discount) || 0)} />}
              <SummaryRow label={`PPN (${formatRabNumber(Number(tax) || 0)}%)`} value={totals.tax_amount} />
              <SummaryRow label="Jumlah Total" value={totals.grand_total} strong={Number(roundingUnit) === 0 && locations === 1} />
              {Number(roundingUnit) > 0 && <SummaryRow label="Pembulatan" value={totals.rounded_total} strong={locations === 1} />}
              {locations > 1 && <SummaryRow label={`Total ${locations} Lokasi`} value={totals.final_total} strong />}
            </dl>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col-reverse items-stretch justify-end gap-3 sm:flex-row sm:items-center">
        <Button type="button" variant="outline" size="sm" onClick={onCancel} className="text-xs font-semibold">Batal</Button>
        <Button type="submit" size="sm" disabled={isPending} className="bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700">
          {isPending ? "Menyimpan..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}

interface SectionCardProps {
  index: number;
  control: Control<RabFormValues, unknown>;
  register: UseFormRegister<RabFormValues>;
  setValue: UseFormSetValue<RabFormValues>;
  errors: FieldErrors<RabFormValues>;
  masterItems: RabMasterItem[];
  canRemove: boolean;
  onRemove: () => void;
}

function SectionCard({ index, control, register, setValue, errors, masterItems, canRemove, onRemove }: SectionCardProps) {
  const letter = sectionLetter(index);
  const { fields, append, remove } = useFieldArray({ control, name: `sections.${index}.items` });
  const items = useWatch({ control, name: `sections.${index}.items` }) ?? [];
  const sectionErrors = errors.sections?.[index];
  const [masterSearch, setMasterSearch] = useState("");

  const masterMatches = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    if (!q) return [];
    return masterItems.filter((item) => `${item.code ?? ""} ${item.name}`.toLowerCase().includes(q)).slice(0, 8);
  }, [masterItems, masterSearch]);

  const addFromMaster = (item: RabMasterItem) => {
    const description = item.description ? `${item.name}\n${item.description}` : item.name;
    const first = items[0];
    const firstIsBlank = items.length === 1 && first && !String(first.description ?? "").trim() && !Number(first.unit_price);
    const row = { master_item_id: item.id, category: item.category, description, volume: 1, unit: item.unit, unit_price: item.unit_price };
    if (firstIsBlank) setValue(`sections.${index}.items.0`, row, { shouldDirty: true });
    else append(row);
    setMasterSearch("");
  };

  const sectionTotal = items.reduce((sum, item) => sum + calculateRabItemTotal(Number(item?.volume) || 0, Number(item?.unit_price) || 0), 0);
  const itemsError = (sectionErrors?.items as { message?: string; root?: { message?: string } } | undefined)?.message ?? sectionErrors?.items?.root?.message;

  return (
    <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
      <CardHeader className="flex flex-col gap-3 border-b bg-slate-50/80 px-4 py-3 sm:px-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-1 items-start gap-2">
          <span className="mt-1.5 w-7 shrink-0 text-sm font-bold text-slate-800">{letter}.</span>
          <div className="flex-1 space-y-1">
            <Input
              aria-label={`Judul bagian ${letter}`}
              {...register(`sections.${index}.title`)}
              placeholder="Judul bagian, contoh: Rincian Biaya Pengadaan Peralatan"
              className="h-9 text-sm font-semibold"
            />
            <FieldError message={sectionErrors?.title?.message} />
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              aria-label={`Cari master harga bagian ${letter}`}
              value={masterSearch}
              onChange={(event) => setMasterSearch(event.target.value)}
              placeholder="Tambah dari master harga..."
              className="h-9 pl-8 text-xs"
            />
            {masterMatches.length > 0 && (
              <div className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-lg border bg-white p-1 shadow-lg">
                {masterMatches.map((item) => (
                  <button key={item.id} type="button" onClick={() => addFromMaster(item)} className="block w-full rounded-md px-3 py-2 text-left text-xs hover:bg-blue-50">
                    <span className="font-semibold text-slate-800">{item.name}</span>
                    <span className="block text-[11px] text-slate-500">
                      {RAB_CATEGORY_LABELS[item.category]} · {formatRupiah(item.unit_price)} / {item.unit}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => append(emptyRabItem())} className="h-9 text-xs">
            <Plus className="mr-1 h-4 w-4" />Item
          </Button>
          {canRemove && (
            <Button type="button" size="sm" variant="ghost" aria-label={`Hapus bagian ${letter}`} onClick={onRemove} className="h-9 text-xs text-red-600">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-xs">
            <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-10 px-3 py-2">No</th>
                <th className="px-2 py-2">Nama peralatan / uraian</th>
                <th className="w-36 px-2 py-2">Harga Satuan</th>
                <th className="w-20 px-2 py-2">Jumlah</th>
                <th className="w-24 px-2 py-2">Satuan</th>
                <th className="w-36 px-2 py-2 text-right">Harga Total</th>
                <th className="w-10 px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {fields.map((field, itemIndex) => {
                const itemErrors = sectionErrors?.items?.[itemIndex];
                const row = items[itemIndex];
                const label = `${letter}${itemIndex + 1}`;
                return (
                  <tr key={field.id} className="border-t align-top">
                    <td className="px-3 py-2 text-slate-500">{itemIndex + 1}</td>
                    <td className="px-2 py-2">
                      <Textarea
                        aria-label={`Uraian item ${label}`}
                        {...register(`sections.${index}.items.${itemIndex}.description`)}
                        rows={Math.min(5, Math.max(1, String(row?.description ?? "").split("\n").length))}
                        className="min-h-8 resize-y py-1.5 text-xs"
                        placeholder={"Nama item\n- spesifikasi (baris berikutnya)"}
                      />
                      <FieldError message={itemErrors?.description?.message} />
                    </td>
                    <td className="px-2 py-2">
                      <Input aria-label={`Harga satuan item ${label}`} type="number" step="any" min="0" {...register(`sections.${index}.items.${itemIndex}.unit_price`)} className="h-8 text-right text-xs" />
                      <FieldError message={itemErrors?.unit_price?.message} />
                    </td>
                    <td className="px-2 py-2">
                      <Input aria-label={`Jumlah item ${label}`} type="number" step="any" min="0" {...register(`sections.${index}.items.${itemIndex}.volume`)} className="h-8 text-right text-xs" />
                      <FieldError message={itemErrors?.volume?.message} />
                    </td>
                    <td className="px-2 py-2">
                      <Input aria-label={`Satuan item ${label}`} {...register(`sections.${index}.items.${itemIndex}.unit`)} className="h-8 text-xs" placeholder="Set, Paket" />
                      <FieldError message={itemErrors?.unit?.message} />
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 text-right font-semibold text-slate-800">
                      {formatRupiah(calculateRabItemTotal(Number(row?.volume) || 0, Number(row?.unit_price) || 0))}
                    </td>
                    <td className="px-2 py-2">
                      <Button type="button" variant="ghost" size="icon" aria-label={`Hapus item ${label}`} onClick={() => remove(itemIndex)} className="h-8 w-8">
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
              <tr className="border-t bg-slate-50/60">
                <td />
                <td colSpan={4} className="px-2 py-2 text-right text-slate-600">Sub jumlah bagian {letter}</td>
                <td className="px-2 py-2 text-right font-semibold tabular-nums">{formatRupiah(sectionTotal)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
        {itemsError && <p className="px-4 py-2 text-xs font-medium text-red-600">{itemsError}</p>}
      </CardContent>
    </Card>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between", strong && "border-t pt-2 text-base font-bold text-slate-900")}>
      <dt className={cn(!strong && "text-slate-600")}>{label}</dt>
      <dd className="font-semibold tabular-nums">{value < 0 ? `- ${formatRupiah(-value)}` : formatRupiah(value)}</dd>
    </div>
  );
}
