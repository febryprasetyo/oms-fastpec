"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { saveAs } from "file-saver";
import { ArrowLeft, CheckCircle, Copy, Download, FileText, Send, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RabStatusBadge } from "@/components/features/rab/RabStatusBadge";
import { RejectRabDialog } from "@/components/features/rab/RejectRabDialog";
import { RabPhotosCard } from "@/components/features/rab/RabPhotosCard";
import { useApproveRab, useDeleteRab, useDuplicateRab, useRab, useRabAuth, useRejectRab, useSubmitRab } from "@/hook/useRab";
import {
  RAB_COMPANY_LABELS,
  RAB_DOCUMENT_TYPE_LABELS,
  RAB_DOCUMENT_TYPE_SHORT_LABELS,
  RAB_WORK_TYPE_LABELS,
  formatRabDate, formatRabNumber, formatRupiah, groupRabItemsBySection, sectionLetter } from "@/lib/rab-format";
import { rabService } from "@/services/api/rab";

export default function RabDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { token, isAdmin } = useRabAuth();
  const { data: rab, isLoading } = useRab(id);
  const submitMutation = useSubmitRab();
  const approveMutation = useApproveRab();
  const rejectMutation = useRejectRab();
  const deleteMutation = useDeleteRab();
  const duplicateMutation = useDuplicateRab();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (isLoading) return <p className="p-6 text-sm text-muted-foreground">Memuat RAB...</p>;
  if (!rab) return <p className="p-6 text-sm text-muted-foreground">RAB tidak ditemukan.</p>;

  const editable = rab.status === "draft" || rab.status === "rejected";
  const items = rab.items ?? [];
  const groups = groupRabItemsBySection(items);

  const run = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      toast.success(success);
    } catch {
      /* interceptor shows the backend message */
    }
  };

  const downloadPdf = async () => {
    setDownloading(true);
    try {
      const pdf = await rabService.downloadPdf(rab.id, token);
      const prefix = rab.document_type === "penawaran" ? "Penawaran" : "RAB";
      saveAs(pdf, `${prefix}_${rab.rab_no.replace(/[^A-Za-z0-9]+/g, "-")}.pdf`);
    } catch {
      /* interceptor shows the backend message */
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6 pb-12">
      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <Link href="/rab" className="inline-flex items-center text-xs text-slate-500 hover:text-slate-800">
            <ArrowLeft className="mr-1 h-3.5 w-3.5" />Kembali ke daftar RAB
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{rab.title}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span className="font-mono font-semibold text-slate-700">{rab.rab_no}</span>
            <RabStatusBadge status={rab.status} />
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
              {RAB_DOCUMENT_TYPE_SHORT_LABELS[rab.document_type]} · {rab.company.toUpperCase()}
            </span>
            {rab.ba_enabled && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">+ Berita Acara</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={downloading} onClick={() => void downloadPdf()}>
            <Download className="mr-1.5 h-4 w-4" />{downloading ? "Menyiapkan PDF..." : "Unduh PDF"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              void (async () => {
                try {
                  const created = await duplicateMutation.mutateAsync(rab.id);
                  toast.success(`Salinan dibuat: ${created.rab_no}`);
                  router.push(`/rab/edit/${created.id}`);
                } catch {
                  /* interceptor shows the backend message */
                }
              })()
            }
          >
            <Copy className="mr-1.5 h-4 w-4" />Duplikat
          </Button>
          {editable && (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href={`/rab/edit/${rab.id}`}><FileText className="mr-1.5 h-4 w-4" />Edit</Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-red-600"
                onClick={() =>
                  void (async () => {
                    if (!window.confirm(`Hapus RAB ${rab.rab_no}?`)) return;
                    try {
                      await deleteMutation.mutateAsync(rab.id);
                      toast.success("RAB berhasil dihapus");
                      router.push("/rab");
                    } catch {
                      /* interceptor shows the backend message */
                    }
                  })()
                }
              >
                <Trash2 className="mr-1.5 h-4 w-4" />Hapus
              </Button>
            </>
          )}
          {rab.status === "draft" && (
            <Button
              size="sm"
              disabled={submitMutation.isPending}
              className="bg-blue-600 text-white hover:bg-blue-700"
              onClick={() => {
                if (window.confirm("Ajukan RAB ini untuk disetujui? Setelah diajukan RAB tidak dapat diubah.")) {
                  void run(() => submitMutation.mutateAsync(rab.id), "RAB berhasil diajukan");
                }
              }}
            >
              <Send className="mr-1.5 h-4 w-4" />Ajukan
            </Button>
          )}
          {isAdmin && rab.status === "submitted" && (
            <>
              <Button variant="outline" size="sm" className="text-red-600" onClick={() => setRejectOpen(true)}>
                <XCircle className="mr-1.5 h-4 w-4" />Tolak
              </Button>
              <Button
                size="sm"
                disabled={approveMutation.isPending}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={() => {
                  if (window.confirm(`Setujui RAB ${rab.rab_no}?`)) void run(() => approveMutation.mutateAsync(rab.id), "RAB berhasil disetujui");
                }}
              >
                <CheckCircle className="mr-1.5 h-4 w-4" />Setujui
              </Button>
            </>
          )}
        </div>
      </div>

      {rab.status === "rejected" && rab.reject_note && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <strong>Ditolak:</strong> {rab.reject_note}
        </div>
      )}

      <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
        <CardContent className="grid grid-cols-1 gap-x-8 gap-y-3 p-4 text-sm sm:grid-cols-2 sm:p-5">
          <Info label="Jenis Dokumen" value={RAB_DOCUMENT_TYPE_LABELS[rab.document_type]} />
          <Info label="Penerbit" value={RAB_COMPANY_LABELS[rab.company]} />
          <Info label="Jenis Pekerjaan" value={RAB_WORK_TYPE_LABELS[rab.work_type]} />
          <Info label="Tanggal" value={formatRabDate(rab.rab_date)} />
          <Info label="Klien / Instansi" value={rab.client_name} />
          <Info label="Stasiun" value={rab.station_name} />
          <Info label="Lokasi" value={rab.location_count > 1 ? `${rab.location || "-"} (${rab.location_count} lokasi)` : rab.location} />
          <Info label="Dibuat oleh" value={rab.created_by_name || rab.created_by_username} />
          {rab.status === "approved" && (
            <Info label="Disetujui oleh" value={`${rab.approved_by_name || rab.approved_by_username || "-"} · ${formatRabDate(rab.approved_at)}`} />
          )}
        </CardContent>
      </Card>

      {rab.document_type === "penawaran" && (
        <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
            <CardTitle className="text-sm font-bold text-slate-800">Surat Penawaran</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-x-8 gap-y-3 p-4 text-sm sm:grid-cols-2 sm:p-5">
            <Info label="No. Surat" value={rab.letter_no} />
            <Info label="Perihal" value={rab.letter_subject} />
            <Info label="Kepada Yth" value={rab.recipient} />
            <Info label="Tempat" value={rab.letter_place} />
            <Info label="Pembuka" value={rab.letter_intro} />
            <Info label="Catatan" value={rab.letter_terms} />
          </CardContent>
        </Card>
      )}

      {rab.ba_enabled && (
        <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
            <CardTitle className="text-sm font-bold text-slate-800">Berita Acara Kerusakan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-4 text-sm sm:p-5">
            <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              <Info label="No. BA" value={rab.ba_no} />
              <Info label="Tanggal BA" value={formatRabDate(rab.ba_date)} />
              <Info label="Nama Stasiun" value={rab.ba_station_name} />
              <Info label="Lokasi" value={rab.ba_location} />
              {rab.report_id && <Info label="Laporan" value={`#${rab.report_id}`} />}
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <tr><th className="px-3 py-2">Jenis Peralatan</th><th className="px-3 py-2">Nama Alat</th><th className="px-3 py-2">Status Kerusakan</th></tr>
              </thead>
              <tbody>
                {(rab.ba_damages ?? []).map((damage, index) => (
                  <tr key={index} className="border-t"><td className="px-3 py-2">{damage.equipment}</td><td className="px-3 py-2">{damage.tool_name || "-"}</td><td className="px-3 py-2">{damage.status || "-"}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              <Info label="Kronologi" value={rab.ba_chronology} />
              <Info label="Dampak" value={rab.ba_impact} />
            </div>
          </CardContent>
        </Card>
      )}
      {rab.ba_enabled && <RabPhotosCard rabId={rab.id} photos={rab.photos ?? []} editable={editable} />}

      <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
        <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
          <CardTitle className="text-sm font-bold text-slate-800">Rincian Anggaran</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-12 px-4 py-2">No</th>
                <th className="px-2 py-2">Nama Peralatan</th>
                <th className="w-40 px-2 py-2 text-right">Harga Satuan</th>
                <th className="w-20 px-2 py-2 text-center">Jumlah</th>
                <th className="w-20 px-2 py-2 text-center">Satuan</th>
                <th className="w-40 px-4 py-2 text-right">Harga Total</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group, groupIndex) => (
                <React.Fragment key={group.title}>
                  <tr className="border-t bg-slate-50/60 font-semibold text-slate-800">
                    <td className="px-4 py-2">{sectionLetter(groupIndex)}.</td>
                    <td colSpan={5} className="px-2 py-2">{group.title}</td>
                  </tr>
                  {group.items.map((item, index) => (
                    <tr key={item.id ?? `${group.title}-${index}`} className="border-t align-top">
                      <td className="px-4 py-2 text-slate-500">{index + 1}</td>
                      <td className="whitespace-pre-line px-2 py-2">{item.description}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{formatRupiah(item.unit_price)}</td>
                      <td className="px-2 py-2 text-center tabular-nums">{formatRabNumber(item.volume)}</td>
                      <td className="px-2 py-2 text-center">{item.unit}</td>
                      <td className="px-4 py-2 text-right font-medium tabular-nums">{formatRupiah(item.total_price)}</td>
                    </tr>
                  ))}
                  <tr className="border-t text-slate-700">
                    <td />
                    <td colSpan={4} className="px-2 py-2 font-medium">Sub jumlah bagian {sectionLetter(groupIndex)}</td>
                    <td className="px-4 py-2 text-right font-semibold tabular-nums">
                      {formatRupiah(group.items.reduce((sum, item) => sum + (item.total_price ?? 0), 0))}
                    </td>
                  </tr>
                </React.Fragment>
              ))}
              {groups.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Belum ada item.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
            <CardTitle className="text-sm font-bold text-slate-800">Catatan</CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-wrap p-4 text-sm text-slate-700 sm:p-5">{rab.notes || "Tidak ada catatan."}</CardContent>
        </Card>
        <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
            <CardTitle className="text-sm font-bold text-slate-800">Ringkasan Biaya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 p-4 text-sm sm:p-5">
            <Row label="Subtotal" value={formatRupiah(rab.subtotal)} />
            {rab.overhead_amount > 0 && <Row label={`Overhead (${formatRabNumber(rab.overhead_percent)}%)`} value={formatRupiah(rab.overhead_amount)} />}
            {rab.discount_amount > 0 && <Row label="Diskon" value={`- ${formatRupiah(rab.discount_amount)}`} />}
            <Row label={`PPN (${formatRabNumber(rab.tax_percent)}%)`} value={formatRupiah(rab.tax_amount)} />
            <Row label="Jumlah Total" value={formatRupiah(rab.grand_total)} />
            {rab.rounding_unit > 0 && <Row label="Pembulatan" value={formatRupiah(rab.rounded_total)} />}
            <div className="flex items-center justify-between border-t pt-2 text-base font-bold text-slate-900">
              <span>{rab.location_count > 1 ? `Total ${rab.location_count} Lokasi` : "Total"}</span>
              <span className="tabular-nums">{formatRupiah(rab.final_total)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <RejectRabDialog
        open={rejectOpen}
        rabNo={rab.rab_no}
        isPending={rejectMutation.isPending}
        onOpenChange={setRejectOpen}
        onConfirm={async (note) => {
          try {
            await rejectMutation.mutateAsync({ id: rab.id, note });
            toast.success("RAB ditolak dan dikembalikan ke pembuat");
            setRejectOpen(false);
          } catch {
            /* interceptor shows the backend message */
          }
        }}
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex gap-3">
      <span className="w-32 shrink-0 text-slate-500">{label}</span>
      <span className="whitespace-pre-line font-medium text-slate-800">{value || "-"}</span>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-600">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}
