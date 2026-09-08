"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { resetUserPassword } from "@/services/api/user";
import { useAuthStore } from "@/services/store";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Copy, Check, ShieldAlert, Loader2, X } from "lucide-react";

type Props = {
  user: UserTableData;
};

export default function ResetPasswordModal({ user }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const accessToken = useAuthStore((state) => state?.user?.token?.access_token);
  const queryClient = useQueryClient();

  const handleReset = async () => {
    if (!accessToken) return;
    setIsLoading(true);

    try {
      const res = await resetUserPassword(user.id, accessToken);
      if (res?.data?.temp_password) {
        setTempPassword(res.data.temp_password);
        toast({
          title: "Berhasil",
          description: `Password untuk user ${user.username} berhasil direset.`,
        });
      } else {
        toast({
          title: "Berhasil",
          description: "Password berhasil direset.",
        });
        setIsOpen(false);
      }
    } catch (error: any) {
      toast({
        title: "Gagal Reset Password",
        description: error.message || "Terjadi kesalahan pada server",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!tempPassword) return;
    navigator.clipboard.writeText(tempPassword);
    setCopied(true);
    toast({
      title: "Disalin",
      description: "Temporary password berhasil disalin ke clipboard.",
    });
    setTimeout(() => setCopied(false), 3000);
  };

  const handleClose = () => {
    setIsOpen(false);
    setTempPassword(null);
    setCopied(false);
    queryClient.invalidateQueries({ queryKey: ["user"] });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) handleClose();
      else setIsOpen(true);
    }}>
      <DialogTrigger asChild onClick={() => setIsOpen(true)}>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 rounded-lg text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:text-amber-300 dark:hover:bg-amber-950/30 transition-all"
          aria-label="Reset Password Button"
          title="Reset Password"
        >
          <KeyRound size={16} />
        </Button>
      </DialogTrigger>

      <DialogContent className="w-full sm:max-w-md bg-white dark:bg-darkSecondary rounded-2xl p-6">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <DialogTitle className="text-lg font-bold text-slate-800 dark:text-white">
                {tempPassword ? "Temporary Password Baru" : "Reset Password User"}
              </DialogTitle>
            </div>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-600"
              onClick={handleClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            {tempPassword
              ? `Password akun ${user.username} telah berhasil direset.`
              : `Apakah Anda yakin ingin mereset password untuk user ${user.username}?`}
          </DialogDescription>
        </DialogHeader>

        {tempPassword ? (
          <div className="space-y-4 pt-2">
            <div className="rounded-xl border border-slate-200 dark:border-dark_accent/40 bg-slate-50 dark:bg-dark p-4 space-y-3">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Username
                </span>
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  {user.username}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Temporary Password
                </span>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-darkSecondary border border-slate-200 dark:border-dark_accent">
                  <code className="font-mono text-sm font-bold tracking-wider text-primary">
                    {tempPassword}
                  </code>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleCopy}
                    className="h-8 px-2.5 flex items-center gap-1.5 text-xs text-slate-600 hover:text-primary dark:text-slate-300"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span className="text-emerald-600">Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 text-xs">
              <ShieldAlert className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>
                Berikan password sementara ini kepada user. User akan diminta membuat password baru saat login berikutnya.
              </span>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={handleClose}
                className="w-full h-11 rounded-xl bg-primary font-bold shadow-lg shadow-primary/20"
              >
                Selesai
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <div className="p-3.5 rounded-xl border border-slate-100 dark:border-dark_accent/30 bg-slate-50/70 dark:bg-dark/50 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p>
                Sistem akan membuat <strong className="text-slate-800 dark:text-white">password sementara</strong> acak baru dan mengaktifkan status wajib ganti password untuk akun ini.
              </p>
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
                className="h-11 px-5 rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={handleReset}
                disabled={isLoading}
                className="h-11 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-lg shadow-amber-600/20"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mereset...</span>
                  </div>
                ) : (
                  "Reset Password"
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

