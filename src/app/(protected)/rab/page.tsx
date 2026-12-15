"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle, ChevronLeft, ChevronRight, Copy, Eye, FileText, ListChecks, Plus, Search, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RabStatusBadge } from "@/components/features/rab/RabStatusBadge";
import { RejectRabDialog } from "@/components/features/rab/RejectRabDialog";
import { useApproveRab, useDeleteRab, useDuplicateRab, useRabAuth, useRabs, useRejectRab } from "@/hook/useRab";
import { RAB_STATUS_LABELS, RAB_DOCUMENT_TYPE_SHORT_LABELS, RAB_WORK_TYPE_LABELS, formatRabDate, formatRupiah } from "@/lib/rab-format";
import { RAB_STATUSES, type Rab, type RabStatus } from "@/types/rab";

const pageSize = 20;

export default function RabListPage() {
  const router = useRouter();
  const { isAdmin } = useRabAuth();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<"all" | RabStatus>("all");
  const [rejecting, setRejecting] = useState<Rab | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading } = useRabs({
    limit: pageSize,
    offset: page * pageSize,
    ...(status === "all" ? {} : { status }),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });
  const deleteMutation = useDeleteRab();
  const approveMutation = useApproveRab();
  const rejectMutation = useRejectRab();
  const duplicateMutation = useDuplicateRab();
  const rows = data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / pageSize));

  const remove = async (rab: Rab) => {
    if (!window.confirm(`Hapus RAB ${rab.rab_no}?`)) return;
    try {
      await deleteMutation.mutateAsync(rab.id);
      toast.success("RAB berhasil dihapus");
    } catch {
      /* interceptor shows the backend message */
    }
  };
  const approve = async (rab: Rab) => {
    if (!window.confirm(`Setujui RAB ${rab.rab_no}?`)) return;
    try {
      await approveMutation.mutateAsync(rab.id);
      toast.success("RAB berhasil disetujui");
    } catch {
      /* interceptor shows the backend message */
    }
  };
  const reject = async (note: string) => {
    if (!rejecting) return;
    try {
      await rejectMutation.mutateAsync({ id: rejecting.id, note });
      toast.success("RAB ditolak dan dikembalikan ke pembuat");
      setRejecting(null);
    } catch {
      /* interceptor shows the backend message */
    }
  };
  const duplicate = async (rab: Rab) => {
    try {
      const created = await duplicateMutation.mutateAsync(rab.id);
      toast.success(`Salinan dibuat: ${created.rab_no}`);
      router.push(`/rab/edit/${created.id}`);
    } catch {
      /* interceptor shows the backend message */
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rencana Anggaran Biaya</h1>
          <p className="text-sm text-muted-foreground">Susun, ajukan, dan setujui RAB pekerjaan.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/rab/master-items"><ListChecks className="mr-2 h-4 w-4" />Master Harga</Link>
          </Button>
          <Button asChild>
            <Link href="/rab/create"><Plus className="mr-2 h-4 w-4" />RAB Baru</Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nomor RAB, judul, atau klien..." />
        </div>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as typeof status);
            setPage(0);
          }}
        >
          <SelectTrigger aria-label="Filter status" className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            {RAB_STATUSES.map((value) => <SelectItem key={value} value={value}>{RAB_STATUS_LABELS[value]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nomor RAB</TableHead>
              <TableHead className="min-w-[280px]">Pekerjaan</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Dibuat oleh</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Tindakan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="py-10 text-center">Memuat RAB...</TableCell></TableRow>
            ) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Belum ada RAB.</TableCell></TableRow>
            ) : (
              rows.map((rab) => {
                const editable = rab.status === "draft" || rab.status === "rejected";
                return (
                  <TableRow key={rab.id}>
                    <TableCell className="whitespace-nowrap font-medium">
                      {rab.rab_no}
                      <div className="text-xs font-normal text-muted-foreground">
                        {RAB_DOCUMENT_TYPE_SHORT_LABELS[rab.document_type ?? "rab"]} · {(rab.company ?? "cmc").toUpperCase()}
                        {rab.ba_enabled ? " · BA" : ""}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{rab.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {RAB_WORK_TYPE_LABELS[rab.work_type]}
                        {rab.client_name ? ` · ${rab.client_name}` : ""}
                        {rab.station_name ? ` · ${rab.station_name}` : ""}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatRabDate(rab.rab_date)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">{formatRupiah(rab.final_total)}{rab.location_count > 1 && <div className="text-xs font-normal text-muted-foreground">{rab.location_count} lokasi</div>}</TableCell>
                    <TableCell className="whitespace-nowrap">{rab.created_by_name || rab.created_by_username || "-"}</TableCell>
                    <TableCell><RabStatusBadge status={rab.status} /></TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon">
                          <Link href={`/rab/${rab.id}`} aria-label="Lihat RAB"><Eye className="h-4 w-4" /></Link>
                        </Button>
                        {editable && (
                          <Button asChild variant="ghost" size="icon">
                            <Link href={`/rab/edit/${rab.id}`} aria-label="Edit RAB"><FileText className="h-4 w-4" /></Link>
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" aria-label="Duplikat RAB" onClick={() => void duplicate(rab)}>
                          <Copy className="h-4 w-4" />
                        </Button>
                        {editable && (
                          <Button variant="ghost" size="icon" aria-label="Hapus RAB" onClick={() => void remove(rab)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                        {isAdmin && rab.status === "submitted" && (
                          <>
                            <Button variant="ghost" size="icon" aria-label="Setujui RAB" onClick={() => void approve(rab)}>
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button variant="ghost" size="icon" aria-label="Tolak RAB" onClick={() => setRejecting(rab)}>
                              <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Halaman {page + 1} dari {totalPages}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>
            <ChevronLeft className="h-4 w-4" />Sebelumnya
          </Button>
          <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((value) => value + 1)}>
            Berikutnya<ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <RejectRabDialog
        open={!!rejecting}
        rabNo={rejecting?.rab_no}
        isPending={rejectMutation.isPending}
        onOpenChange={(open) => !open && setRejecting(null)}
        onConfirm={reject}
      />
    </div>
  );
}
