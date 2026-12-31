import {
  createFileRoute,
  Link,
  useSearch,
  useNavigate,
} from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowLeft,
  Sprout,
  Trees,
  Search,
  Filter,
  LayoutGrid,
  List,
} from "lucide-react";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/ui/can";
import { UnitList } from "@/components/farm/UnitList";
import { cropModelSummary, unitsQuery, profileQuery, type Role } from "@/lib/farm-data";

export const Route = createFileRoute("/_authenticated/kebun/tanaman/")({
  validateSearch: (search) => ({
    type:
      search.type === "individual" || search.type === "crop_plot"
        ? search.type
        : undefined,
  }),

  head: () => ({
    meta: [
      { title: "Tanaman — Latar Farm OS" },
      {
        name: "description",
        content: "Kelola tanaman tahunan dan tanaman sela di kebun Latar Duren Songgon.",
      },
    ],
  }),

  component: TanamanPage,
});

function TanamanPage() {
  const navigate = useNavigate();
  const search = useSearch({ from: "/_authenticated/kebun/tanaman" });
  const units = useQuery(unitsQuery);

  const [query, setQuery] = useState("");
  const [view, setView] = useState<"list" | "grid">("grid");
  const [selectedBaris, setSelectedBaris] = useState<number | null>(null);

  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  const list = units.data ?? [];
  const summary = cropModelSummary(list);

  const individualUnits = list.filter(
    (u) => u.unit_type === "individual",
  );

  const cropPlotUnits = list.filter(
    (u) => u.unit_type === "crop_plot",
  );

  const extractBaris = (code: string): number | null => {
    const match = code.match(/B(\d{2})K/);
    return match ? parseInt(match[1], 10) : null;
  };

  const availableBaris = [
    ...new Set(individualUnits.map((u) => extractBaris(u.code)).filter((b): b is number => b !== null)),
  ].sort((a, b) => a - b);

  const filteredUnits = individualUnits.filter((u) => {
    const matchQuery = u.code.toLowerCase().includes(query.toLowerCase());
    const matchBaris = selectedBaris === null || extractBaris(u.code) === selectedBaris;
    return matchQuery && matchBaris;
  });

  // Halaman daftar Tanaman Tahunan
  if (search.type === "individual") {
    return (
      <AppShell
        title="Tanaman Tahunan"
        subtitle={`${filteredUnits.length} pohon individu`}
      >
        <div className="space-y-4">
          <Link
            to="/kebun/tanaman"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Tanaman
          </Link>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Cari kode pohon (contoh: DUR-B01K01)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-input rounded-md bg-background focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            {availableBaris.length > 0 && (
              <div className="flex-1 sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSelectedBaris((prev) => (prev === null ? availableBaris[0] : null))
                  }
                  className="w-full sm:w-auto text-left justify-between"
                >
                  <span>
                    Filter Baris: {selectedBaris === null ? "Semua" : `Baris ${selectedBaris}`}
                  </span>
                  <Filter className={`size-4 ${selectedBaris === null ? "text-muted-foreground" : "text-primary"}`} />
                </Button>
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setView((v) => (v === "grid" ? "list" : "grid"))}
              className="w-auto sm:w-auto"
            >
              {view === "grid" ? (
                <>
                  <List className="mr-2 size-4" />
                  List
                </>
              ) : (
                <>
                  <LayoutGrid className="mr-2 size-4" />
                  Grid
                </>
              )}
            </Button>
          </div>

          {availableBaris.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {availableBaris.map((b) => (
                <Button
                  key={b}
                  variant={selectedBaris === b ? "primary" : "outline"}
                  size="sm"
                  onClick={() => setSelectedBaris(selectedBaris === b ? null : b)}
                >
                  Baris {b}
                </Button>
              ))}
              <Button
                variant={selectedBaris === null ? "secondary" : "outline"}
                size="sm"
                onClick={() => setSelectedBaris(null)}
              >
                Semua
              </Button>
            </div>
          )}

          <UnitList units={filteredUnits} view={view} />
        </div>
      </AppShell>
    );
  }

  // Halaman daftar Tanaman Sela
  if (search.type === "crop_plot") {
    const totalPopulation = cropPlotUnits.reduce(
      (total, unit) => total + (Number(unit.quantity) || 0),
      0,
    );

    return (
      <AppShell
        title="Tanaman Sela"
        subtitle={`${cropPlotUnits.length} petak · ${totalPopulation} tanaman`}
      >
        <div className="space-y-4">
          <Link
            to="/kebun/tanaman"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Tanaman
          </Link>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Cari kode petak..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-input rounded-md bg-background focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setView((v) => (v === "grid" ? "list" : "grid"))}
              className="w-auto sm:w-auto"
            >
              {view === "grid" ? (
                <>
                  <List className="mr-2 size-4" />
                  List
                </>
              ) : (
                <>
                  <LayoutGrid className="mr-2 size-4" />
                  Grid
                </>
              )}
            </Button>
          </div>

          <UnitList units={cropPlotUnits.filter((u) =>
            u.code.toLowerCase().includes(query.toLowerCase())
          )} view={view} />
        </div>
      </AppShell>
    );
  }

  // =====================================================
  // HALAMAN UTAMA TANAMAN (dengan tombol Tambah)
  // =====================================================
  return (
    <AppShell
      title="Tanaman"
      subtitle="Kelola tanaman tahunan dan tanaman sela"
    >
      <div className="space-y-4">
        {/* Tombol Tambah Tanaman */}
        <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-sm font-semibold">Daftar Tanaman</h2>
            <p className="text-xs text-muted-foreground">
              Kelola tanaman di kebun Latar Duren Songgon
            </p>
          </div>
          
          <Can permission="unit:create" role={userRole}>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => navigate({
                  to: "/kebun/tanaman/baru",
                  search: { type: 'individual' }
                })}
              >
                <Trees className="mr-2 h-4 w-4" />
                Tambah Pohon
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate({
                  to: "/kebun/tanaman/baru",
                  search: { type: 'crop_plot' }
                })}
              >
                <Sprout className="mr-2 h-4 w-4" />
                Tambah Petak
              </Button>
            </div>
          </Can>
        </div>

        {/* Tanaman Tahunan */}
        <Link
          to="/kebun/tanaman"
          search={{ type: "individual" }}
          className="group flex items-center gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-accent/40"
        >
          <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Trees className="size-6" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Tanaman Tahunan</h2>

            <p className="mt-0.5 text-sm text-muted-foreground">
              Pohon yang dikelola secara individual.
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                {summary.individuals.reduce(
                  (total, item) => total + item.count,
                  0,
                )}{" "}
                pohon
              </span>

              {summary.individuals.length > 0 && (
                <>
                  {" · "}
                  {summary.individuals
                    .map((item) => item.name)
                    .join(" · ")}
                </>
              )}
            </p>
          </div>
        </Link>

        {/* Tanaman Sela */}
        <Link
          to="/kebun/tanaman"
          search={{ type: "crop_plot" }}
          className="group flex items-center gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-accent/40"
        >
          <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Sprout className="size-6" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Tanaman Sela</h2>

            <p className="mt-0.5 text-sm text-muted-foreground">
              Tanaman yang dikelola berdasarkan petak dan populasi.
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                {summary.plots.length} petak
              </span>

              {" · "}

              <span className="font-medium text-foreground">
                {summary.plots.reduce(
                  (total, item) => total + item.population,
                  0,
                )}{" "}
                tanaman
              </span>

              {summary.plots.length > 0 && (
                <>
                  {" · "}
                  {summary.plots.map((item) => item.name).join(" · ")}
                </>
              )}
            </p>
          </div>
        </Link>
      </div>
    </AppShell>
  );
}