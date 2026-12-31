import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { LogOut } from "lucide-react";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { farmQuery, profileQuery, allProfilesQuery } from "@/lib/farm-data";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/pengaturan")({
  head: () => ({
    meta: [
      { title: "Pengaturan — Latar Farm OS" },
      { name: "description", content: "Profil pengguna dan informasi kebun Latar Duren Songgon." },
      { property: "og:title", content: "Pengaturan — Latar Farm OS" },
      { property: "og:description", content: "Kelola profil dan lihat informasi kebun." },
    ],
  }),
  component: PengaturanPage,
});

const roleLabel: Record<string, string> = {
  owner: "Pemilik",
  manager: "Manajer",
  worker: "Pekerja",
  viewer: "Pengamat",
};

function PengaturanPage() {
  const profile = useQuery(profileQuery);
  const farm = useQuery(farmQuery);
  const allProfiles = useQuery(allProfilesQuery);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isOwner = profile.data?.role === "owner";

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  // Mutation to update a profile's role and/or active status
  const updateProfileMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: { role?: string; active?: boolean } }) => {
      const { error } = await supabase.from("profiles").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });

  function handleRoleChange(userId: string, currentRole: string, newRole: string) {
    if (userId === profile.data?.id && newRole !== "owner") {
      // Allow owner to demote themselves but warn via toast? For now, just allow.
    }
    updateProfileMutation.mutate({ id: userId, updates: { role: newRole } });
  }

  function handleActiveChange(userId: string, currentActive: boolean) {
    updateProfileMutation.mutate({ id: userId, updates: { active: !currentActive } });
  }

  return (
    <AppShell title="Pengaturan" subtitle="Profil & informasi kebun">
      <div className="space-y-6">
        {/* Profil Pribadi */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Profil Saya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Nama" value={profile.data?.full_name ?? "—"} />
            <Row label="Email" value={profile.data?.email ?? "—"} />
            <Row label="Peran" value={roleLabel[profile.data?.role ?? ""] ?? "—"} />
            <Row label="Status" value={profile.data?.active ? "Aktif" : "Nonaktif"} />
          </CardContent>
        </Card>

        {/* Informasi Kebun */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Kebun</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Nama" value={farm.data?.name ?? "—"} />
            <Row label="Kode" value={farm.data?.code ?? "—"} />
            <Row label="Lokasi" value={farm.data?.location ?? "—"} />
          </CardContent>
        </Card>

        {/* Manajemen Pengguna (Hanya Owner) */}
        {isOwner && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Manajemen Pengguna</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-40">Nama</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="w-48">Peran</TableHead>
                      <TableHead className="w-32">Status</TableHead>
                      <TableHead className="w-40">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(allProfiles.data ?? []).map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">
                          {user.full_name ?? "Tanpa nama"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground truncate max-w-xs">
                          {user.email ?? "—"}
                        </TableCell>
                        <TableCell>
                          <Select
                            onValueChange={(value) => handleRoleChange(user.id, user.role, value)}
                            defaultValue={user.role}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="owner">Owner (Pemilik)</SelectItem>
                              <SelectItem value="manager">Manager (Manajer)</SelectItem>
                              <SelectItem value="worker">Worker (Pekerja)</SelectItem>
                              <SelectItem value="viewer">Viewer (Pengamat)</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          {user.role !== "owner" ? (
                            <Switch
                              checked={user.active}
                              onCheckedChange={() => handleActiveChange(user.id, user.active)}
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={user.role === "owner" ? "destructive" : "outline"}
                            className="text-xs"
                          >
                            {user.role === "owner" ? "Pemilik" : "Pengguna"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {allProfiles.data?.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Belum ada pengguna terdaftar.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        <Button variant="outline" onClick={signOut} className="w-full sm:w-auto">
          <LogOut className="mr-2 size-4" /> Keluar
        </Button>
      </div>
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <span className="truncate text-muted-foreground">{label}</span>
      <span className="truncate font-medium">{value}</span>
    </div>
  );
}
