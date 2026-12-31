import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus, MapPin } from "lucide-react";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/ui/can";
import { blockLabel, blocksQuery, speciesTotals, unitsQuery, profileQuery, type Role } from "@/lib/farm-data";

export const Route = createFileRoute("/_authenticated/kebun/blok/")({
  head: () => ({
    meta: [
      { title: "Blok Kebun — Latar Farm OS" },
      { name: "description", content: "Daftar blok kebun Latar Duren Songgon dan jumlah unitnya." },
      { property: "og:title", content: "Blok Kebun — Latar Farm OS" },
      { property: "og:description", content: "Daftar blok kebun dan komposisi tanamannya." },
    ],
  }),
  component: BlokListPage,
});

function BlokListPage() {
  const navigate = useNavigate();
  const blocks = useQuery(blocksQuery);
  const units = useQuery(unitsQuery);
  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;
  const unitList = units.data ?? [];

  return (
    <AppShell title="Blok" subtitle="Daftar blok kebun">
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold">Daftar Blok</h2>
          <p className="text-xs text-muted-foreground">
            Kelola blok kebun Latar Duren Songgon
          </p>
        </div>

        <Can permission="block:create" role={userRole}>
          <Button size="sm" onClick={() => navigate({ to: "/kebun/blok/baru" })}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Blok
          </Button>
        </Can>
      </div>

      <div className="space-y-3">
        {(blocks.data ?? []).length === 0 && !blocks.isLoading && (
          <p className="text-sm text-muted-foreground">Belum ada blok terdaftar.</p>
        )}
        {(blocks.data ?? []).map((b) => {
          const bu = unitList.filter((u) => u.block_id === b.id);
          const comp = speciesTotals(bu);
          return (
            <Link
              key={b.id}
              to="/kebun/blok/$blockId"
              params={{ blockId: b.id }}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40"
            >
              <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                {b.code}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{blockLabel(b.name)}</p>
                <p className="text-xs text-muted-foreground">
                  {bu.length} unit budidaya
                  {b.area ? ` · ${b.area} ${b.area_unit ?? ""}` : ""}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {comp.map((c) => `${c.population} ${c.name}`).join(" · ") || "—"}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
}
