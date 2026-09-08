"use client";
import React, { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addUserList, editUserList, UserCredentialData } from "@/services/api/user";
import { useAuthStore } from "@/services/store";
import { Shield, UserCheck, Building2, Copy, Check, ShieldAlert, Sparkles, CheckCircle2, Loader2 } from "lucide-react";

const formSchema = z
  .object({
    role_id: z.enum(["usr", "eng", "adm"]),
    username: z.string().min(1, { message: "Username harus diisi" }),
    password: z.string().optional(),
    nama_dinas: z.string().min(1, { message: "Nama / Nama Dinas harus diisi" }),
    api_key: z.string().optional(),
    secret_key: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role_id === "usr") {
      if (!data.api_key || data.api_key.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["api_key"],
          message: "API Key harus diisi untuk User Dinas",
        });
      }
      if (!data.secret_key || data.secret_key.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["secret_key"],
          message: "Secret Key harus diisi untuk User Dinas",
        });
      }
    }
  });

type props = {
  setIsOpen: Function;
  action: "edit" | "add";
  value?: UserTableData;
  defaultRole?: "usr" | "eng" | "adm";
};

export default function UserForm({ setIsOpen, action, value, defaultRole = "usr" }: props) {
  const [createdCredentials, setCreatedCredentials] = useState<UserCredentialData | null>(null);
  const [copied, setCopied] = useState(false);

  // Determine initial role
  const initialRole: "usr" | "eng" | "adm" =
    value?.role_id === "eng"
      ? "eng"
      : value?.role_id === "adm"
      ? "adm"
      : value?.role_id === "usr"
      ? "usr"
      : defaultRole;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      role_id: initialRole,
      username: value?.username || "",
      password: "",
      nama_dinas: value?.nama_dinas || "",
      api_key: value?.api_key || "",
      secret_key: value?.secret_key || "",
    },
  });

  const currentRole = form.watch("role_id");
  const accessToken = useAuthStore((state) => state?.user?.token?.access_token);
  const queryClient = useQueryClient();

  const userMutation = useMutation({
    mutationFn: async (data: z.infer<typeof formSchema>) => {
      const payload = {
        role_id: data.role_id,
        username: data.username.trim(),
        password: data.password ? data.password.trim() : undefined,
        nama_dinas: data.nama_dinas.trim(),
        api_key: data.role_id === "usr" ? (data.api_key?.trim() || "") : "",
        secret_key: data.role_id === "usr" ? (data.secret_key?.trim() || "") : "",
      };

      if (action === "edit") {
        return await editUserList(
          { ...payload, id: value?.id || "", password: payload.password || "" },
          accessToken as string,
        );
      } else if (action === "add") {
        return await addUserList(payload, accessToken as string);
      }
    },

    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Gagal memproses data user",
        variant: "destructive",
      });
    },

    onSuccess: (res) => {
      if (action === "add" && res?.data?.temp_password) {
        setCreatedCredentials({
          username: res.data.username || form.getValues("username"),
          temp_password: res.data.temp_password,
        });
        toast({
          title: "Berhasil",
          description: "Akun user dan password sementara berhasil dibuat",
          variant: "default",
        });
      } else {
        toast({
          title: "Berhasil",
          description:
            action === "edit"
              ? "Data user berhasil diubah"
              : "Akun user berhasil ditambahkan",
          variant: "default",
        });
        form.reset();
        setIsOpen(false);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["user"],
      });
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    userMutation.mutate(values);
  }

  const handleCopy = () => {
    if (!createdCredentials) return;
    const textToCopy = `Username: ${createdCredentials.username}\nPassword Sementara: ${createdCredentials.temp_password}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast({
      title: "Disalin",
      description: "Kredensial berhasil disalin ke clipboard.",
    });
    setTimeout(() => setCopied(false), 3000);
  };

  const handleFinish = () => {
    setIsOpen(false);
    setCreatedCredentials(null);
  };

  // If user was just created and temporary password received, show credential card
  if (createdCredentials) {
    return (
      <div className="w-full space-y-5 pt-2">
        <div className="text-center space-y-1">
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">
            User Berhasil Didaftarkan
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sistem telah membuat temporary password untuk pengguna ini.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-dark_accent/40 bg-slate-50 dark:bg-dark p-5 space-y-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Username
            </span>
            <p className="text-sm font-bold text-slate-800 dark:text-white">
              {createdCredentials.username}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Password Sementara
            </span>
            <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-darkSecondary border border-slate-200 dark:border-dark_accent">
              <code className="font-mono text-base font-bold tracking-wider text-primary">
                {createdCredentials.temp_password}
              </code>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleCopy}
                className="h-8 px-3 flex items-center gap-1.5 text-xs text-slate-600 hover:text-primary dark:text-slate-300 font-semibold"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span className="text-emerald-600">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Salin Kredensial</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 text-xs">
          <ShieldAlert className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <span>
            Berikan kredensial ini kepada user. User akan diminta membuat password baru saat pertama kali login.
          </span>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="button"
            onClick={handleFinish}
            className="w-full h-11 rounded-xl bg-primary font-bold shadow-lg shadow-primary/20"
          >
            Selesai
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col items-end justify-center space-y-5"
      >
        <div className="w-full space-y-4">
          {/* Role Selection */}
          <FormField
            control={form.control}
            name="role_id"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel className="text-sm font-semibold">Tipe Akun / Role</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger className="h-11 rounded-xl">
                      <SelectValue placeholder="Pilih Role Pengguna" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="usr">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-blue-500" />
                        <span>User Dinas / Client</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="eng">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-emerald-500" />
                        <span>Engineering</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="adm">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-amber-500" />
                        <span>Administrator</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel className="text-sm font-semibold">Username</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="h-11 rounded-xl"
                    placeholder="Masukan Username..."
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {action === "edit" ? (
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel className="text-sm font-semibold">
                    Password <span className="text-xs text-slate-400 font-normal">(Kosongkan jika tidak diubah)</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      {...field}
                      className="h-11 rounded-xl"
                      placeholder="Masukan Password baru (opsional)..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs border border-amber-200/50 dark:border-amber-900/30">
              <Sparkles className="h-4 w-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Temporary Password Otomatis:</strong> Sistem akan membuat password sementara yang aman untuk user ini. Kredensial akan ditampilkan setelah formulir disimpan.
              </span>
            </div>
          )}

          <FormField
            control={form.control}
            name="nama_dinas"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel className="text-sm font-semibold">
                  {currentRole === "usr" ? "Nama Dinas" : "Nama Lengkap"}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="h-11 rounded-xl"
                    placeholder={
                      currentRole === "usr"
                        ? "Masukan Nama Dinas..."
                        : "Masukan Nama Lengkap..."
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* API Key & Secret Key only for User Dinas */}
          {currentRole === "usr" && (
            <>
              <FormField
                control={form.control}
                name="api_key"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel className="text-sm font-semibold">API Key</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className="h-11 rounded-xl"
                        placeholder="Masukan API Key..."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="secret_key"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel className="text-sm font-semibold">Secret Key</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className="h-11 rounded-xl"
                        placeholder="Masukan Secret Key..."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}
        </div>

        <div className="flex gap-3 pt-4 w-full justify-end">
          <Button
            type="button"
            className="w-36 h-11 rounded-xl"
            variant="destructive"
            onClick={() => setIsOpen(false)}
            disabled={userMutation.isPending}
          >
            Batal
          </Button>

          <Button
            type="submit"
            disabled={userMutation.isPending}
            className="w-36 h-11 rounded-xl bg-primary shadow-lg shadow-primary/20 hover:shadow-primary/30 font-bold"
          >
            {userMutation.isPending ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan...</span>
              </div>
            ) : action === "add" ? (
              "Tambah Data"
            ) : (
              "Edit Data"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
