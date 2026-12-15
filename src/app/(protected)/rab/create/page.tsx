"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FilePlus } from "lucide-react";
import { toast } from "sonner";
import { RabForm } from "@/components/features/rab/RabForm";
import { useCreateRab, useRabAuth } from "@/hook/useRab";
import type { RabPayload } from "@/types/rab";

export default function CreateRabPage() {
  const router = useRouter();
  const { userName } = useRabAuth();
  const createMutation = useCreateRab();

  const submit = async (payload: RabPayload) => {
    try {
      const created = await createMutation.mutateAsync(payload);
      toast.success(`RAB ${created.rab_no} berhasil dibuat`);
      router.push(`/rab/${created.id}`);
    } catch {
      /* interceptor shows the backend message */
    }
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6 pb-12">
      <div className="border-b pb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
          <FilePlus className="h-6 w-6 text-blue-600" />
          <span>Buat RAB Baru</span>
        </h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          Disusun oleh <span className="font-semibold text-slate-800">{userName}</span>. Nomor RAB dibuat otomatis saat disimpan.
        </p>
      </div>
      <RabForm submitLabel="Simpan Draf" isPending={createMutation.isPending} onSubmit={submit} onCancel={() => router.back()} />
    </div>
  );
}
