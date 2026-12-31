import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/farm/AppShell";
import { UnitList } from "@/components/farm/UnitList";
import { Card, CardContent } from "@/components/ui/card";
import { blockLabel, blocksQuery, speciesTotals, unitsQuery } from "@/lib/farm-data";

export const Route = createFileRoute("/_authenticated/kebun/blok/$blockId")({
  head: () => ({
    meta: [
      { title: "Detail Blok — Latar Farm OS" },
      { name: "description", content: "Detail blok kebun beserta unit budidaya di dalamnya." },
      { property: "og:title", content: "Detail Blok — Latar Farm OS" },
      { property: "og:description", content: "Komposisi tanaman dan unit budidaya per blok." },
    ],
  }),
  component: BlokDetailPage,
});

function BlokDetailPage() {
  const { blockId } = Route.useParams();
  const blocks = useQuery(blocksQuery);
  const units = useQuery(unitsQuery);

  const block = (blocks.data ?? []).find((b) => b.id === blockId);
  const blockUnits = (units.data ?? []).filter((u) => u.block_id === blockId);
  const comp = speciesTotals(blockUnits);

  return (
    <AppShell title={block ? blockLabel(block.name) : "Blok"} subtitle={block?.code ?? ""}>
      {!block && !blocks.isLoading ? (
        <p className="text-sm text-muted-foreground">Blok tidak ditemukan.</p>
      ) : (
        <>
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground">Kode</p>
                  <p className="font-semibold">{block?.code ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Luas</p>
                  <p className="font-semibold">
                    {block?.area ? `${block.area} ${block.area_unit ?? ""}` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Unit Budidaya</p>
                  <p className="font-semibold tabular-nums">{blockUnits.length}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Populasi</p>
                  <p className="font-semibold tabular-nums">
                    {blockUnits.reduce((s, u) => s + (Number(u.quantity) || 0), 0)}
                  </p>
                </div>
              </div>
              {block?.description && (
                <p className="text-sm text-muted-foreground">{block.description}</p>
              )}
            </CardContent>
          </Card>

          <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Komposisi Tanaman
          </h2>
          <div className="flex flex-wrap gap-2">
            {comp.length === 0 && <p className="text-sm text-muted-foreground">Belum ada data.</p>}
            {comp.map((c) => (
              <span
                key={c.name}
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm"
              >
                <span className="font-semibold tabular-nums">{c.population}</span> {c.name}
              </span>
            ))}
          </div>

          <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Unit Budidaya
          </h2>
          <UnitList units={blockUnits} />
        </>
      )}
    </AppShell>
  );
}
