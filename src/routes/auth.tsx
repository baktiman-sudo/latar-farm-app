import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Leaf } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// Email yang diizinkan mendaftar sebagai Owner
const OWNER_EMAILS = [
  "baktimanhub@gmail.com",
  "baktimanlaros@gmail.com",
  "bosbaktiman@gmail.com",
];

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk — Latar Farm OS" },
      {
        name: "description",
        content: "Masuk ke Latar Farm OS untuk mengelola kebun Latar Duren Songgon.",
      },
      { property: "og:title", content: "Masuk — Latar Farm OS" },
      {
        property: "og:description",
        content: "Sistem manajemen kebun agroforestri Latar Duren Songgon.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  // Role default selalu worker; owner hanya bisa dipilih oleh email terdaftar
  const [role, setRole] = useState<"owner" | "worker">("worker");
  const [loading, setLoading] = useState(false);

  const isOwnerEmail = OWNER_EMAILS.includes(email);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/dashboard", replace: true });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: { full_name: fullName, role: role },
          },
        });
        if (error) throw error;
        toast.success("Akun dibuat. Silakan periksa email untuk konfirmasi.");
        setMode("login");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10">
            <Leaf className="size-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold tracking-tight">Latar Farm OS</p>
            <p className="truncate text-xs text-muted-foreground">Latar Duren Songgon</p>
          </div>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{mode === "login" ? "Masuk" : "Daftar"}</CardTitle>
            <CardDescription>
              {mode === "login"
                ? "Masuk untuk mengelola kebun."
                : "Buat akun baru untuk tim kebun."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              {mode === "signup" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="nama">Nama lengkap</Label>
                    <Input
                      id="nama"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>

                  {/* Opsi Owner hanya muncul untuk email pemilik */}
                  {isOwnerEmail && (
                    <div className="space-y-1.5">
                      <Label htmlFor="role">Pilih Role</Label>
                      <select
                        id="role"
                        value={role}
                        onChange={(e) =>
                          setRole(
                            (e.target.value as "owner" | "worker") ?? "worker"
                          )
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:text-transparent file:mr-2 file:py-2 file:pl-4 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="owner">Owner (Pemilik)</option>
                        <option value="worker">Worker (Pekerja)</option>
                      </select>
                      <p className="text-[10px] text-muted-foreground">
                        Opsi Owner hanya tersedia untuk email pemilik aplikasi.
                      </p>
                    </div>
                  )}
                </>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Kata sandi</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Memproses…" : mode === "login" ? "Masuk" : "Daftar"}
              </Button>
            </form>
            <button
              type="button"
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
              className="mt-4 w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              {mode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
