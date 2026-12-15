"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useCreateRabMasterItem, useDeleteRabMasterItem, useRabAuth, useRabMasterItems, useUpdateRabMasterItem } from "@/hook/useRab";
import { RAB_CATEGORY_LABELS, formatRupiah } from "@/lib/rab-format";
import { RabMasterItemFormSchema, type RabMasterItemFormOutput, type RabMasterItemFormValues } from "@/schemas/rab.schema";
import { RAB_CATEGORIES, type RabCategory, type RabMasterItem } from "@/types/rab";

const toFormValues = (item?: RabMasterItem | null): RabMasterItemFormValues => ({
  code: item?.code ?? "",
  name: item?.name ?? "",
  category: item?.category ?? "material",
  unit: item?.unit ?? "",
  unit_price: item?.unit_price ?? 0,
  description: item?.description ?? "",
  is_active: item?.is_active ?? true,
});

export default function RabMasterItemsPage() {
  const { isAdmin } = useRabAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | RabCategory>("all");
  const [editing, setEditing] = useState<RabMasterItem | null | undefined>(undefined);
  const { data: items = [], isLoading } = useRabMasterItems(category === "all" ? {} : { category });
  const deleteMutation = useDeleteRabMasterItem();
  const query = search.trim().toLowerCase();
  const rows = query ? items.filter((item) => `${item.code ?? ""} ${item.name}`.toLowerCase().includes(query)) : items;

  const remove = async (item: RabMasterItem) => {
    if (!window.confirm(`Hapus "${item.name}" dari master harga?`)) return;
    try {
      const result = await deleteMutation.mutateAsync(item.id);
      toast.success(result.result === "deleted" ? "Item berhasil dihapus" : "Item sudah dipakai di RAB, jadi dinonaktifkan");
    } catch {
      /* interceptor shows the backend message */
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/rab" className="inline-flex items-center text-xs text-slate-500 hover:text-slate-800">
            <ArrowLeft className="mr-1 h-3.5 w-3.5" />Kembali ke daftar RAB
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Master Harga RAB</h1>
          <p className="text-sm text-muted-foreground">
            Katalog harga satuan yang bisa dipilih saat menyusun RAB.{!isAdmin && " Hanya Admin yang dapat mengubah."}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setEditing(null)}><Plus className="mr-2 h-4 w-4" />Tambah Item</Button>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kode atau nama item..." />
        </div>
        <Select value={category} onValueChange={(value) => setCategory(value as typeof category)}>
          <SelectTrigger aria-label="Filter kategori" className="w-full sm:w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kategori</SelectItem>
            {RAB_CATEGORIES.map((value) => <SelectItem key={value} value={value}>{RAB_CATEGORY_LABELS[value]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama Item</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead>Satuan</TableHead>
              <TableHead className="text-right">Harga Satuan</TableHead>
              <TableHead>Status</TableHead>
              {isAdmin && <TableHead className="text-right">Tindakan</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="py-10 text-center">Memuat master harga...</TableCell></TableRow>
            ) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Belum ada item.</TableCell></TableRow>
            ) : (
              rows.map((item) => (
                <TableRow key={item.id} className={item.is_active ? "" : "opacity-60"}>
                  <TableCell className="font-mono text-xs">{item.code || "-"}</TableCell>
                  <TableCell>
                    <div className="font-medium">{item.name}</div>
                    {item.description && <div className="text-xs text-muted-foreground">{item.description}</div>}
                  </TableCell>
                  <TableCell>{RAB_CATEGORY_LABELS[item.category]}</TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatRupiah(item.unit_price)}</TableCell>
                  <TableCell>{item.is_active ? "Aktif" : "Nonaktif"}</TableCell>
                  {isAdmin && (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" aria-label={`Edit ${item.name}`} onClick={() => setEditing(item)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`Hapus ${item.name}`} onClick={() => void remove(item)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {editing !== undefined && <MasterItemDialog item={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
}

function MasterItemDialog({ item, onClose }: { item: RabMasterItem | null; onClose: () => void }) {
  const createMutation = useCreateRabMasterItem();
  const updateMutation = useUpdateRabMasterItem();
  const form = useForm<RabMasterItemFormValues, unknown, RabMasterItemFormOutput>({
    resolver: zodResolver(RabMasterItemFormSchema),
    defaultValues: toFormValues(item),
  });
  const { register, handleSubmit, setValue, watch, formState } = form;
  const { errors } = formState;
  const pending = createMutation.isPending || updateMutation.isPending;

  const submit = async (values: RabMasterItemFormOutput) => {
    const payload = {
      ...values,
      code: values.code.trim() || null,
      name: values.name.trim(),
      unit: values.unit.trim(),
      description: values.description.trim() || null,
    };
    try {
      if (item) await updateMutation.mutateAsync({ id: item.id, payload });
      else await createMutation.mutateAsync(payload);
      toast.success(item ? "Item berhasil diperbarui" : "Item berhasil ditambahkan");
      onClose();
    } catch {
      /* interceptor shows the backend message */
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Edit Item" : "Tambah Item"}</DialogTitle>
          <DialogDescription>Harga satuan ini menjadi nilai awal saat item dipilih di RAB.</DialogDescription>
        </DialogHeader>
        <form id="master-item-form" onSubmit={handleSubmit(submit)} className="grid grid-cols-2 gap-3" noValidate>
          <div className="space-y-1">
            <Label htmlFor="mi-code">Kode (opsional)</Label>
            <Input id="mi-code" {...register("code")} placeholder="SNS-PH" />
          </div>
          <div className="space-y-1">
            <Label>Kategori</Label>
            <Select value={watch("category")} onValueChange={(value) => setValue("category", value as RabCategory)}>
              <SelectTrigger aria-label="Kategori"><SelectValue /></SelectTrigger>
              <SelectContent>
                {RAB_CATEGORIES.map((value) => <SelectItem key={value} value={value}>{RAB_CATEGORY_LABELS[value]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-1">
            <Label htmlFor="mi-name">Nama Item</Label>
            <Input id="mi-name" {...register("name")} placeholder="Sensor pH" />
            {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="mi-unit">Satuan</Label>
            <Input id="mi-unit" {...register("unit")} placeholder="unit, m, OH" />
            {errors.unit && <p className="text-xs text-red-600">{errors.unit.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="mi-price">Harga Satuan (Rp)</Label>
            <Input id="mi-price" type="number" step="any" min="0" {...register("unit_price")} className="text-right" />
            {errors.unit_price && <p className="text-xs text-red-600">{errors.unit_price.message}</p>}
          </div>
          <div className="col-span-2 space-y-1">
            <Label htmlFor="mi-desc">Keterangan (opsional)</Label>
            <Textarea id="mi-desc" {...register("description")} rows={2} />
          </div>
          <label className="col-span-2 flex items-center gap-2 text-sm">
            <input type="checkbox" {...register("is_active")} className="h-4 w-4" />
            Aktif (bisa dipilih di RAB)
          </label>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button type="submit" form="master-item-form" disabled={pending}>{pending ? "Menyimpan..." : "Simpan"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
