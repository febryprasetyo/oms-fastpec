"use client";

import React, { useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PackagePlus, Plus, Search, Trash2 } from "lucide-react";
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
  RAB_CATEGORY_SHORT_LABELS,
  RAB_WORK_TYPE_LABELS,
  calculateRabItemTotal,
  calculateRabTotals,
  formatRabNumber,
  formatRupiah,
  todayInputValue,
} from "@/lib/rab-format";
import { cn } from "@/lib/utils";
import { RabFormSchema, type RabFormOutput, type RabFormValues } from "@/schemas/rab.schema";
import { RAB_CATEGORIES, RAB_WORK_TYPES, type Rab, type RabCategory, type RabMasterItem, type RabPayload } from "@/types/rab";

const NO_STATION = "none";

export const emptyRabItem = (category: RabCategory = "material"): RabFormValues["items"][number] => ({
  master_item_id: null,
  category,
  description: "",
  volume: 1,
  unit: "",
  unit_price: 0,
});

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
  items: rab?.items?.length
    ? rab.items.map((item) => ({
        master_item_id: item.master_item_id ?? null,
        category: item.category,
        description: item.description,
        volume: item.volume,
        unit: item.unit,
        unit_price: item.unit_price,
      }))
    : [emptyRabItem()],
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
  items: values.items.map((item) => ({
    master_item_id: item.master_item_id,
    category: item.category,
    description: item.description.trim(),
    volume: item.volume,
    unit: item.unit.trim(),
    unit_price: item.unit_price,
  })),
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
  const { control, register, handleSubmit, setValue, formState } = form;
  const { errors } = formState;
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const { data: stations = [] } = useStations();
  const { data: masterItems = [] } = useRabMasterItems({ active: true });
  const [masterSearch, setMasterSearch] = useState("");

  const watchedItems = useWatch({ control, name: "items" }) ?? [];
  const [overhead, discount, tax, stationId, workType] = useWatch({
    control,
    name: ["overhead_percent", "discount_amount", "tax_percent", "station_id", "work_type"],
  });
  const normalisedItems = watchedItems.map((item) => ({ volume: Number(item?.volume) || 0, unit_price: Number(item?.unit_price) || 0 }));
  const totals = calculateRabTotals(normalisedItems, Number(overhead) || 0, Number(discount) || 0, Number(tax) || 0);

  const masterMatches = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    if (!q) return [];
    return masterItems.filter((item) => `${item.code ?? ""} ${item.name}`.toLowerCase().includes(q)).slice(0, 8);
  }, [masterItems, masterSearch]);

  const addFromMaster = (item: RabMasterItem) => {
    append({ master_item_id: item.id, category: item.category, description: item.name, volume: 1, unit: item.unit, unit_price: item.unit_price });
    setMasterSearch("");
  };

  const onStationChange = (value: string) => {
    setValue("station_id", value, { shouldDirty: true });
    const station = stations.find((s) => s.id === value);
    if (station?.address && !form.getValues("location")) setValue("location", station.address, { shouldDirty: true });
  };

  const itemsError = (errors.items as { message?: string; root?: { message?: string } } | undefined)?.message ?? errors.items?.root?.message;

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(formValuesToPayload(values)))} className="space-y-6" noValidate>
      <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
        <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
          <CardTitle className="text-sm font-bold text-slate-800">Informasi Pekerjaan</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 sm:p-5">
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="rab-title" className="text-xs font-semibold text-slate-700">Judul Pekerjaan</Label>
            <Input id="rab-title" {...register("title")} placeholder="Contoh: Instalasi Stasiun ONLIMO 315" className="h-9 text-sm" />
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
            <Label htmlFor="rab-date" className="text-xs font-semibold text-slate-700">Tanggal RAB</Label>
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

      <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
        <CardHeader className="flex flex-col gap-3 border-b bg-slate-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <CardTitle className="text-sm font-bold text-slate-800">Rincian Item</CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative sm:w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                aria-label="Cari master harga"
                value={masterSearch}
                onChange={(event) => setMasterSearch(event.target.value)}
                placeholder="Tambah dari master harga..."
                className="h-9 pl-8 text-xs"
              />
              {masterMatches.length > 0 && (
                <div className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-lg border bg-white p-1 shadow-lg">
                  {masterMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addFromMaster(item)}
                      className="block w-full rounded-md px-3 py-2 text-left text-xs hover:bg-blue-50"
                    >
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
              <Plus className="mr-1 h-4 w-4" />Item Manual
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-xs">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-10 px-3 py-2">No</th>
                  <th className="w-36 px-2 py-2">Kategori</th>
                  <th className="px-2 py-2">Uraian</th>
                  <th className="w-24 px-2 py-2">Volume</th>
                  <th className="w-24 px-2 py-2">Satuan</th>
                  <th className="w-36 px-2 py-2">Harga Satuan</th>
                  <th className="w-36 px-2 py-2 text-right">Jumlah</th>
                  <th className="w-10 px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {fields.map((field, index) => {
                  const itemErrors = errors.items?.[index];
                  const row = watchedItems[index];
                  return (
                    <tr key={field.id} className="border-t align-top">
                      <td className="px-3 py-2 text-slate-500">{index + 1}</td>
                      <td className="px-2 py-2">
                        <Select
                          value={row?.category ?? field.category}
                          onValueChange={(value) => setValue(`items.${index}.category`, value as RabCategory, { shouldDirty: true })}
                        >
                          <SelectTrigger aria-label={`Kategori item ${index + 1}`} className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {RAB_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{RAB_CATEGORY_SHORT_LABELS[category]}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-2 py-2">
                        <Input aria-label={`Uraian item ${index + 1}`} {...register(`items.${index}.description`)} className="h-8 text-xs" placeholder="Uraian pekerjaan / barang" />
                        <FieldError message={itemErrors?.description?.message} />
                      </td>
                      <td className="px-2 py-2">
                        <Input aria-label={`Volume item ${index + 1}`} type="number" step="any" min="0" {...register(`items.${index}.volume`)} className="h-8 text-right text-xs" />
                        <FieldError message={itemErrors?.volume?.message} />
                      </td>
                      <td className="px-2 py-2">
                        <Input aria-label={`Satuan item ${index + 1}`} {...register(`items.${index}.unit`)} className="h-8 text-xs" placeholder="unit, m, OH" />
                        <FieldError message={itemErrors?.unit?.message} />
                      </td>
                      <td className="px-2 py-2">
                        <Input aria-label={`Harga satuan item ${index + 1}`} type="number" step="any" min="0" {...register(`items.${index}.unit_price`)} className="h-8 text-right text-xs" />
                        <FieldError message={itemErrors?.unit_price?.message} />
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-right font-semibold text-slate-800">
                        {formatRupiah(calculateRabItemTotal(Number(row?.volume) || 0, Number(row?.unit_price) || 0))}
                      </td>
                      <td className="px-2 py-2">
                        <Button type="button" variant="ghost" size="icon" aria-label={`Hapus item ${index + 1}`} onClick={() => remove(index)} className="h-8 w-8">
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {fields.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-slate-500">
                      <PackagePlus className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                      Belum ada item. Tambahkan dari master harga atau sebagai item manual.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {itemsError && <p className="px-4 py-2 text-xs font-medium text-red-600">{itemsError}</p>}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
            <CardTitle className="text-sm font-bold text-slate-800">Catatan</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            <Textarea aria-label="Catatan" {...register("notes")} rows={6} placeholder="Contoh: harga berlaku 30 hari, belum termasuk biaya perizinan." className="text-sm" />
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
            <CardTitle className="text-sm font-bold text-slate-800">Ringkasan Biaya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-4 text-sm sm:p-5">
            <div className="grid grid-cols-3 gap-3">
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
              <div className="space-y-1">
                <Label htmlFor="rab-tax" className="text-xs font-semibold text-slate-700">PPN (%)</Label>
                <Input id="rab-tax" type="number" step="any" min="0" max="100" {...register("tax_percent")} className="h-8 text-right text-xs" />
                <FieldError message={errors.tax_percent?.message} />
              </div>
            </div>
            <dl className="space-y-1.5 border-t pt-3">
              <SummaryRow label="Jumlah" value={totals.subtotal} />
              <SummaryRow label={`Overhead (${formatRabNumber(Number(overhead) || 0)}%)`} value={totals.overhead_amount} />
              <SummaryRow label="Diskon" value={-(Number(discount) || 0)} />
              <SummaryRow label={`PPN (${formatRabNumber(Number(tax) || 0)}%)`} value={totals.tax_amount} />
              <SummaryRow label="Total" value={totals.grand_total} strong />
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

function SummaryRow({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between", strong && "border-t pt-2 text-base font-bold text-slate-900")}>
      <dt className={cn(!strong && "text-slate-600")}>{label}</dt>
      <dd className="font-semibold tabular-nums">{value < 0 ? `- ${formatRupiah(-value)}` : formatRupiah(value)}</dd>
    </div>
  );
}
