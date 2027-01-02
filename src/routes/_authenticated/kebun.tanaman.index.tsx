import {
  createFileRoute,
  Link,
  useSearch,
  useNavigate,
} from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import React from "react";
import {
  ArrowLeft,
  Sprout,
  Trees,
  Search,
  Filter,
  LayoutGrid,
  List,
  ChevronRight,
  LayoutDashboard,
} from "lucide-react";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/ui/can";
import { UnitList } from "@/components/farm/UnitList";
import {
  unitsQuery,
  profileQuery,
  type Role,
} from "@/lib/farm-data";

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

type UnitTypeTab = "all" | "individual" | "crop_plot";

const TAB_LABELS: Record<UnitTypeTab, { label: string; icon: React.ReactNode }> = {
  all: { label: "Semua", icon: <LayoutDashboard className="size-4" /> },
  individual: { label: "Tahunan", icon: <Trees className="size-4" /> },
  crop_plot: { label: "Sela", icon: <Sprout className="size-4" /> },
};

function SpeciesCard({
  species,
  count,
  type,
}: {
  species: { id: string; name: string; code: string } | null;
  count: number;
  type: "individual" | "crop_plot";
}) {
  const name = species?.name ?? "Lainnya";
  const speciesId = species?.id ?? "";

  return (
    <Link
      to="/kebun/tanaman/species/$speciesId"
      params={{ speciesId }}
      search={{ type }}
      className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors group hover:border-primary/50 hover:bg-accent/40 cursor-pointer"
    >
      <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
        {type === "individual" ? (
          <Trees className="size-5" />
        ) : (
          <Sprout className="size-5" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="text-xs text-muted-foreground">
          {count} {type === "individual" ? "pohon" : "petak"}
        </p>
      </div>

      <ChevronRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
    </Link>
  );
}

function TanamanPage() {
  const navigate = useNavigate();
  const search = useSearch({ from: "/_authenticated/kebun/tanaman" });
  const units = useQuery(unitsQuery);
  const { data: profile } = useQuery(profileQuery);

  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  const [query, setQuery] = useState("");
  const [view, setView] = useState<"list" | "grid">("grid");
  const [activeTab, setActiveTab] = useState<UnitTypeTab>("all");

  const list = units.data ?? [];

  const activeType = search.type as UnitTypeTab | undefined;

  // Determine which units to show based on active filter (tab overrides search type)
  const showTab = activeTab === "all" ? activeType : activeTab;
  const filteredByType =
    showTab === "individual"
      ? list.filter((u) => u.unit_type === "individual")
      : showTab === "crop_plot"
      ? list.filter((u) => u.unit_type === "crop_plot")
      : list;

  const filteredUnits = filteredByType.filter((u) =>
    u.code.toLowerCase().includes(query.toLowerCase()),
  );

  const totalUnits = filteredUnits.length;
  const healthyCount = filteredUnits.filter((u) => u.health_status === "healthy").length;
  const attentionCount = filteredUnits.filter(
    (u) => u.health_status === "attention",
  ).length;
  const problemCount = filteredUnits.filter(
    (u) => u.health_status === "problem",
  ).length;

  const totalIndividual = list.filter((u) => u.unit_type === "individual").length;
  const totalPopulation = list
    .filter((u) => u.unit_type === "crop_plot")
    .reduce((total, u) => total + (Number(u.quantity) || 0), 0);

  // Group units by species for the two main categories
  const individualBySpecies = new Map<
    string,
    { species: { id: string; name: string; code: string } | null; count: number }
  >();
  const plotBySpecies = new Map<
    string,
    { species: { id: string; name: string; code: string } | null; count: number }
  >();

  for (const u of list) {
    const species = u.plant_species ?? null;
    const key = species?.id ?? "lainnya";
    const entry = {
      species,
      count: 0,
    };

    if (u.unit_type === "individual") {
      const existing = individualBySpecies.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        individualBySpecies.set(key, { ...entry, count: 1 });
      }
    } else if (u.unit_type === "crop_plot") {
      const existing = plotBySpecies.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        plotBySpecies.set(key, { ...entry, count: 1 });
      }
    }
  }

  const individualSpecies = Array.from(individualBySpecies.values()).sort(
    (a, b) => b.count - a.count,
  );
  const plotSpecies = Array.from(plotBySpecies.values()).sort(
    (a, b) => b.count - a.count,
  );

  // =====================================================
  // FILTERED VIEW (Tahunan / Sela / Semua)
  // =====================================================
  if (showTab) {
    return (
      <AppShell
        title={
          showTab === "individual"
            ? "Tanaman Tahunan"
            : showTab === "crop_plot"
            ? "Tanaman Sela"
            : "Semua Tanaman"
        }
        subtitle={
          showTab === "individual"
            ? `${totalIndividual} pohon individu`
            : showTab === "crop_plot"
            ? `${list.filter((u) => u.unit_type === "crop_plot").length} petak · ${totalPopulation} tanaman`
            : `${totalUnits} unit budidaya`
        }
      >
        <div className="space-y-4">
          {/* Kembali */}
          <Link
            to="/kebun/tanaman"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Ringkasan
          </Link>

          {/* Stats overview */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="Total"
              value={totalUnits}
              icon={LayoutDashboard}
              className="bg-muted/50 border-border text-foreground"
            />
            <StatCard
              label="Sehat"
              value={healthyCount}
              icon={<span className="text-green-600">✓</span>}
              className2="bg-green-50 border-green-200 text-green-700"
            />
            <StatCard
              label="Perhatian"
              value={attentionCount}
              icon={<span className="text-yellow-600">⚠</span>}
              className2="bg-yellow-50 border-yellow-200 text-yellow-700"
            />
            <StatCard
              label="Bermasalah"
              value={problemCount}
              icon={<span className="text-red-600">!</span>}
              className2="bg-red-50 border-red-200 text-red-700"
            />
          </div>

          {/* Tabs */}
          <div className="flex gap-1">
            {Object.entries(TAB_LABELS).map(([key, tab]) => {
              const active = activeTab === key;
              return (
                <Button
                  key={key}
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className="flex-1 px-3 py-2 text-left justify-between"
                  onClick={() => setActiveTab(key as UnitTypeTab)}
                >
                  <span className="flex items-center gap-2">
                    {tab.icon} {tab.label}
                  </span>
                  {active && <ChevronRight className="size-3 shrink-0" />}
                </Button>
              );
            })}
          </div>

          {/* Search & filters */}
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Cari kode tanaman..."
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

          {/* Unit list */}
          {filteredUnits.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-muted-foreground">
                Belum ada tanaman dalam kategori ini.
              </p>
              <Can permission="unit:create" role={userRole}>
                <Button
                  size="sm"
                  onClick={() =>
                    navigate({
                      to: "/kebun/tanaman/baru",
                      search: {
                        type:
                          showTab === "crop_plot"
                            ? ("crop_plot" as const)
                            : ("individual" as const),
                      },
                    })
                  }
                >
                  Tambah Tanaman
                </Button>
              </Can>
            </div>
          ) : (
            <UnitList units={filteredUnits} view={view} />
          )}
        </div>
      </AppShell>
    );
  }

  // =====================================================
  // MAIN VIEW (Ringkasan dengan daftar species klikable)
  // =====================================================
  return (
    <AppShell
      title="Tanaman"
      subtitle="Kelola tanaman tahunan dan tanaman sela"
    >
      <div className="space-y-6">
        {/* Tombol Tambah Tanaman */}
        <div className="mb-2 flex items-center justify-between gap-3 flex-wrap">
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
                onClick={() =>
                  navigate({
                    to: "/kebun/tanaman/baru",
                    search: { type: "individual" },
                  })
                }
              >
                <Trees className="mr-2 h-4 w-4" />
                Tambah Pohon
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  navigate({
                    to: "/kebun/tanaman/baru",
                    search: { type: "crop_plot" },
                  })
                }
              >
                <Sprout className="mr-2 h-4 w-4" />
                Tambah Petak
              </Button>
            </div>
          </Can>
        </div>

        {/* Stats overview */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="Total Unit"
            value={list.length}
            icon={LayoutDashboard}
            className="bg-muted/50 border-border text-foreground"
          />
          <StatCard
            label="Tahunan"
            value={totalIndividual}
            icon={<Trees className="size-5" />}
            className="bg-primary/50 border-primary/100 text-primary"
          />
          <StatCard
            label="Sela"
            value={list.filter((u) => u.unit_type === "crop_plot").length}
            icon={<Sprout className="size-5" />}
            className="bg-green-50 border-green-200 text-green-700"
          />
          <StatCard
            label="Total Populasi"
            value={totalPopulation}
            icon={LayoutDashboard}
            className="bg-muted/50 border-border text-foreground"
          />
        </div>

        {/* Tanaman Tahunan - daftar species klikable */}
        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Tanaman Tahunan
            </h3>
            {individualSpecies.length > 0 && (
              <Link
                to="/kebun/tanaman"
                search={{ type: "individual" }}
                className="text-xs font-medium text-primary hover:underline"
              >
                Lihat semua {totalIndividual} pohon
              </Link>
            )}
          </div>

          {individualSpecies.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada tanaman tahunan.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {individualSpecies.map(({ species, count }) => (
                <SpeciesCard
                  key={species?.id ?? "lainnya"}
                  species={species}
                  count={count}
                  type="individual"
                />
              ))}
            </div>
          )}
        </section>

        {/* Tanaman Sela - daftar species klikable */}
        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Tanaman Sela
            </h3>
            {plotSpecies.length > 0 && (
              <Link
                to="/kebun/tanaman"
                search={{ type: "crop_plot" }}
                className="text-xs font-medium text-primary hover:underline"
              >
                Lihat semua {totalPopulation} tanaman
              </Link>
            )}
          </div>

          {plotSpecies.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada tanaman sela.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {plotSpecies.map(({ species, count }) => (
                <SpeciesCard
                  key={species?.id ?? "lainnya"}
                  species={species}
                  count={count}
                  type="crop_plot"
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  className,
  className2,
}: {
  icon: React.ComponentType<{ className?: string }> | React.ReactNode;
  label: string;
  value: number | string;
  className?: string;
  className2?: string;
}) {
  return (
    <div
      className={[
        "rounded-xl border p-4 flex items-center justify-between",
        className,
      ].join(" ")}
    >
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-bold tabular-nums">{value}</p>
      </div>
      <div className={[
        "grid size-9 shrink-0 place-items-center rounded-lg bg-background/50",
        className2,
      ].filter(Boolean).join(" ")}>
        {React.isValidElement(Icon) ? (
          Icon
        ) : (
          <Icon className="size-5" />
        )}
      </div>
    </div>
  );
}
