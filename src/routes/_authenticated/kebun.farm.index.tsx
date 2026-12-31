import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus, MapPin } from "lucide-react";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Can } from "@/components/ui/can";
import { farmsQuery, profileQuery, type Role } from "@/lib/farm-data";

export const Route = createFileRoute("/_authenticated/kebun/farm/")({
  head: () => ({
    meta: [
      { title: "Farm — Latar Farm OS" },
      {
        name: "description",
        content: "Daftar farm kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: FarmListPage,
});

function FarmListPage() {
  const navigate = useNavigate();
  const farms = useQuery(farmsQuery);
  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  return (
    <AppShell title="Farm" subtitle="Daftar farm kebun">
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold">Daftar Farm</h2>
          <p className="text-xs text-muted-foreground">
            Kelola farm induk kebun Latar Duren Songgon
          </p>
        </div>

        <Can permission="farm:create" role={userRole}>
          <Button size="sm" onClick={() => navigate({ to: "/kebun/farm/baru" })}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Farm
          </Button>
        </Can>
      </div>

      {farms.isLoading ? (
        <Card>
          <CardContent className="py-10">
            <div className="flex flex-col gap-4">
              <div className="h-8 w-3/4"><div className="animate-pulse rounded-md bg-primary/10" /></div>
              <div className="h-8 w-1/2"><div className="animate-pulse rounded-md bg-primary/10" /></div>
            </div>
          </CardContent>
        </Card>
      ) : farms.data?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <MapPin className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Belum ada farm terdaftar.</p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              Tambahkan farm terlebih dahulu sebelum membuat blok atau tanaman.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {(farms.data ?? []).map((f) => (
            <Link
              key={f.id}
              to="/kebun/farm/$farmId"
              params={{ farmId: f.id }}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40"
            >
              <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                {f.code}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{f.name}</p>
                {f.location && (
                  <p className="text-xs text-muted-foreground">{f.location}</p>
                )}
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Status: {f.status === "active" ? "Aktif" : "Tidak Aktif"}
                  {f.total_area ? ` · ${f.total_area} ${f.area_unit ?? ""}` : ""}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
