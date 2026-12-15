"use client";

import React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RabForm } from "@/components/features/rab/RabForm";
import { useRab, useUpdateRab } from "@/hook/useRab";
import type { RabPayload } from "@/types/rab";

export default function EditRabPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { data: rab, isLoading } = useRab(id);
  const updateMutation = useUpdateRab();

  const submit = async (payload: RabPayload) => {
    try {
      await updateMutation.mutateAsync({ id, payload });
      toast.success("RAB berhasil diperbarui");
      router.push(`/rab/${id}`);
    } catch {
      /* interceptor shows the backend message */
    }
  };

  if (isLoading) return <p className="p-6 text-sm text-muted-foreground">Memuat RAB...</p>;
  if (!rab) return <p className="p-6 text-sm text-muted-foreground">RAB tidak ditemukan.</p>;

  if (rab.status !== "draft" && rab.status !== "rejected") {
    return (
      <div className="space-y-3 p-6">
        <p className="text-sm text-muted-foreground">RAB {rab.rab_no} sudah diajukan atau disetujui sehingga tidak dapat diubah.</p>
        <Button asChild variant="outline" size="sm"><Link href={`/rab/${id}`}>Lihat RAB</Link></Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6 pb-12">
      <div className="border-b pb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
          <FileText className="h-6 w-6 text-blue-600" />
          <span>Edit RAB {rab.rab_no}</span>
        </h1>
        {rab.status === "rejected" && rab.reject_note && (
          <p className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            Ditolak: {rab.reject_note}. Setelah disimpan, RAB kembali menjadi draf dan bisa diajukan lagi.
          </p>
        )}
      </div>
      <RabForm key={rab.updated_at} initial={rab} submitLabel="Simpan Perubahan" isPending={updateMutation.isPending} onSubmit={submit} onCancel={() => router.back()} />
    </div>
  );
}
