import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/farm/AppShell";
import { UnitList } from "@/components/farm/UnitList";
import { unitsQuery } from "@/lib/farm-data";

export const Route = createFileRoute("/_authenticated/kebun/petak")({
  head: () => ({
    meta: [
      { title: "Petak Tanaman — Latar Farm OS" },
      { name: "description", content: "Daftar petak tanaman sela seperti cabai dan kangkung." },
      { property: "og:title", content: "Petak Tanaman — Latar Farm OS" },
      { property: "og:description", content: "Populasi tanaman sela per petak budidaya." },
    ],
  }),
  component: PetakPage,
});

function PetakPage() {
  const units = useQuery(unitsQuery);
  const list = (units.data ?? []).filter((u) => u.unit_type === "crop_plot");
  const total = list.reduce((s, u) => s + (Number(u.quantity) || 0), 0);

  return (
    <AppShell title="Petak Tanaman" subtitle={`${list.length} petak · ${total} tanaman`}>
      <UnitList units={list} />
    </AppShell>
  );
}
