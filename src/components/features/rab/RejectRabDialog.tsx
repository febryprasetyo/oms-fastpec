"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface RejectRabDialogProps {
  open: boolean;
  rabNo?: string;
  isPending?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (note: string) => void | Promise<void>;
}

export function RejectRabDialog({ open, rabNo, isPending, onOpenChange, onConfirm }: RejectRabDialogProps) {
  const [note, setNote] = useState("");
  const trimmed = note.trim();

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) setNote("");
        onOpenChange(value);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tolak RAB</DialogTitle>
          <DialogDescription>{rabNo ? `RAB ${rabNo} akan dikembalikan ke pembuat untuk diperbaiki.` : "RAB akan dikembalikan ke pembuat untuk diperbaiki."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reject-note">Alasan penolakan</Label>
          <Textarea id="reject-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Contoh: harga kabel terlalu tinggi, mohon dicek ulang." rows={4} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button variant="destructive" disabled={!trimmed || isPending} onClick={() => void onConfirm(trimmed)}>
            {isPending ? "Menolak..." : "Tolak RAB"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
