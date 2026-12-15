"use client";

import React, { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRabAuth } from "@/hook/useRab";
import { rabService } from "@/services/api/rab";
import type { RabPhoto } from "@/types/rab";

const MAX_PHOTOS = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

interface RabPhotosCardProps {
  rabId: string;
  photos: RabPhoto[];
  editable: boolean;
}

/** Foto dokumentasi Berita Acara. Gambar diambil sebagai blob karena endpoint butuh header Authorization. */
export function RabPhotosCard({ rabId, photos, editable }: RabPhotosCardProps) {
  const { token } = useRabAuth();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["rab", rabId] });

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) return void toast.error("Format foto harus JPG, PNG, atau WEBP");
    if (file.size > MAX_BYTES) return void toast.error("Ukuran foto maksimal 5 MB");
    setUploading(true);
    try {
      await rabService.uploadPhoto(rabId, file, caption.trim(), token);
      toast.success("Foto berhasil diunggah");
      setCaption("");
      await refresh();
    } catch {
      /* interceptor shows the backend message */
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const remove = async (photo: RabPhoto) => {
    if (!window.confirm("Hapus foto ini?")) return;
    try {
      await rabService.deletePhoto(rabId, photo.id, token);
      toast.success("Foto dihapus");
      await refresh();
    } catch {
      /* interceptor shows the backend message */
    }
  };

  return (
    <Card className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
      <CardHeader className="border-b bg-slate-50/80 px-4 py-3 sm:px-5">
        <CardTitle className="text-sm font-bold text-slate-800">Lampiran Dokumentasi ({photos.length}/{MAX_PHOTOS})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 p-4 sm:p-5">
        {editable && photos.length < MAX_PHOTOS && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input aria-label="Keterangan foto" value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Keterangan foto (opsional)" className="h-9 text-sm sm:max-w-sm" />
            <input ref={fileRef} type="file" accept={ACCEPTED.join(",")} aria-label="Pilih foto" className="hidden" onChange={(event) => void upload(event.target.files?.[0])} />
            <Button type="button" size="sm" variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="mr-1.5 h-4 w-4" />{uploading ? "Mengunggah..." : "Unggah Foto"}
            </Button>
          </div>
        )}
        {photos.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada foto. Foto dicetak di halaman lampiran Berita Acara.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo, index) => (
              <figure key={photo.id} className="overflow-hidden rounded-lg border bg-slate-50">
                <PhotoThumb rabId={rabId} photo={photo} token={token} />
                <figcaption className="flex items-start justify-between gap-2 px-2 py-1.5 text-xs text-slate-600">
                  <span>Foto {index + 1}{photo.caption ? ` · ${photo.caption}` : ""}</span>
                  {editable && (
                    <button type="button" aria-label={`Hapus foto ${index + 1}`} onClick={() => void remove(photo)} className="text-red-500 hover:text-red-700">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PhotoThumb({ rabId, photo, token }: { rabId: string; photo: RabPhoto; token: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let url: string | null = null;
    let cancelled = false;
    rabService
      .getPhotoBlob(rabId, photo.id, token)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [rabId, photo.id, token]);

  return (
    <div className="flex aspect-[4/3] items-center justify-center bg-slate-100">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={photo.caption || `Foto ${photo.sort_order}`} className="h-full w-full object-cover" />
      ) : (
        <span className="text-[11px] text-slate-400">Memuat...</span>
      )}
    </div>
  );
}
