"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { changePassword } from "@/services/api/user";
import { useAuthStore } from "@/services/store";
import { useRouter } from "next/navigation";
import { Lock, Eye, EyeOff, CheckCircle2, XCircle, ShieldAlert, Loader2 } from "lucide-react";

type Props = {
  isOpen: boolean;
  onSuccessRedirect?: string;
};

export default function ForceChangePasswordModal({ isOpen, onSuccessRedirect = "/dashboard" }: Props) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const accessToken = useAuthStore((state) => state?.user?.token?.access_token);
  const setUserPasswordChanged = useAuthStore((state) => state.setUserPasswordChanged);

  // Password strength checks
  const hasMinLength = newPassword.length >= 8;
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const isFormValid = hasMinLength && hasNumber && hasSymbol && passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || !accessToken) return;

    setIsLoading(true);
    try {
      const res = await changePassword(
        {
          new_password: newPassword,
          confirm_password: confirmPassword,
        },
        accessToken
      );

      if (res?.success) {
        toast({
          title: "Berhasil",
          description: "Password baru berhasil disimpan. Selamat datang!",
        });
        if (setUserPasswordChanged) {
          setUserPasswordChanged();
        }
        router.push(onSuccessRedirect);
      }
    } catch (error: any) {
      toast({
        title: "Gagal Mengubah Password",
        description: error.message || "Terjadi kesalahan pada server",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen}>
      <DialogContent 
        className="w-full sm:max-w-md [&>button]:hidden bg-white dark:bg-darkSecondary rounded-2xl shadow-2xl p-6"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <DialogTitle className="text-xl font-bold text-slate-900 dark:text-white">
            Buat Password Baru
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            Anda login menggunakan password sementara. Demi keamanan akun, silakan buat password baru Anda sebelum melanjutkan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* New Password */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password Baru
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type={showNewPassword ? "text" : "password"}
                placeholder="Masukkan password baru"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="pl-10 pr-10 h-11 rounded-xl focus-visible:ring-primary dark:bg-dark"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Konfirmasi Password Baru
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Ulangi password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="pl-10 pr-10 h-11 rounded-xl focus-visible:ring-primary dark:bg-dark"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Checklist Criteria */}
          <div className="rounded-xl border border-slate-100 dark:border-dark_accent/30 bg-slate-50/70 dark:bg-dark/50 p-3.5 space-y-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Kriteria Keamanan Password:
            </p>
            <div className="grid grid-cols-1 gap-1.5 text-xs">
              <div className="flex items-center gap-2">
                {hasMinLength ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-600 flex-shrink-0" />
                )}
                <span className={hasMinLength ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-slate-500"}>
                  Minimal 8 karakter
                </span>
              </div>
              <div className="flex items-center gap-2">
                {hasNumber ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-600 flex-shrink-0" />
                )}
                <span className={hasNumber ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-slate-500"}>
                  Mengandung minimal 1 angka (0-9)
                </span>
              </div>
              <div className="flex items-center gap-2">
                {hasSymbol ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-600 flex-shrink-0" />
                )}
                <span className={hasSymbol ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-slate-500"}>
                  Mengandung minimal 1 simbol (!@#$%^&*...)
                </span>
              </div>
              <div className="flex items-center gap-2">
                {passwordsMatch ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-600 flex-shrink-0" />
                )}
                <span className={passwordsMatch ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-slate-500"}>
                  Konfirmasi password cocok
                </span>
              </div>
            </div>
          </div>

          <Button
            type="submit"
            disabled={!isFormValid || isLoading}
            className="w-full h-11 rounded-xl bg-primary shadow-lg shadow-primary/20 hover:shadow-primary/30 font-bold disabled:opacity-50"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan Password...</span>
              </div>
            ) : (
              "Simpan Password & Lanjutkan"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

