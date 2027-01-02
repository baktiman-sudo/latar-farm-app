import {
  createFileRoute,
  Link,
  useSearch,
  useNavigate,
  useParams,
} from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import React from "react";
import {
  ArrowLeft,
  Trees,
  Sprout,
  Search,
  LayoutGrid,
  List,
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

export const Route = createFileRoute(
  "/_authenticated/kebun/tanaman/species/$speciesId",
)({
  validateSearch: (search) => ({
    type:
      search.type === "individual" || search.type === "crop_plot"
        ? search.type
        : undefined,
  }),

  head: () => ({
    meta: [
      { title: "Detail Spesies — Latar Farm OS" },
      {
        name: "description",
        content: "Daftar tanaman berdasarkan spesies di kebun Latar Duren Songgon.",
      },
    ],
  }),

  component: SpeciesPage,
});

type UnitTypeTab = "all" | "individual" | "crop_plot";

const TAB_LABELS: Record<UnitTypeTab, { label: string; icon: React.ReactNode }> = {
  all: { label: "Semua", icon: <div className="size-4" /> },
  individual: { label: "Tahunan", icon: <Trees className="size-4" /> },
  crop_plot: { label: "Sela", icon: <Sprout className="size-4" /> },
};

function ChevronRight({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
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

function SpeciesPage() {
  const navigate = useNavigate();
  const { speciesId } = Route.useParams<{ speciesId: string }>();
  const search = useSearch({ from: "/_authenticated/kebun/tanaman/species/$speciesId" });
  const units = useQuery(unitsQuery);
  const { data: profile } = useQuery(profileQuery);

  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  const [query, setQuery] = useState("");
  const [view, setView] = useState<"list" | "grid">("grid");

  if (!speciesId) {
    return (
      <AppShell title="Detail Spesies" subtitle="Spesies tidak ditemukan">
        <div className="py-12 text-center">
          <p className="text-sm text-muted-foreground">Spesies tidak ditemukan.</p>
          <Link
            to="/kebun/tanaman"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Ringkasan
          </Link>
        </div>
      </AppShell>
    );
  }

  const activeType = search.type as UnitTypeTab | undefined;

  const allUnits = units.data ?? [];

  // Filter by species
  const speciesUnits = allUnits.filter(
    (u) => u.plant_species?.id === speciesId,
  );

  // Apply type filter if provided
  const filteredByType =
    activeType === "individual"
      ? speciesUnits.filter((u) => u.unit_type === "individual")
      : activeType === "crop_plot"
      ? speciesUnits.filter((u) => u.unit_type === "crop_plot")
      : speciesUnits;

  const filteredUnits = filteredByType.filter((u) =>
    u.code.toLowerCase().includes(query.toLowerCase()),
  );

  const speciesName = speciesUnits[0]?.plant_species?.name ?? "Spesies";
  const speciesCode = speciesUnits[0]?.plant_species?.code ?? "";

  const totalUnits = filteredUnits.length;
  const healthyCount = filteredUnits.filter((u) => u.health_status === "healthy").length;
  const attentionCount = filteredUnits.filter(
    (u) => u.health_status === "attention",
  ).length;
  const problemCount = filteredUnits.filter(
    (u) => u.health_status === "problem",
  ).length;

  const unitTypeLabelText =
    activeType === "individual"
      ? "pohon"
      : activeType === "crop_plot"
      ? "petak"
      : "unit";

  const isIndividual = activeType === "individual";
  const isCropPlot = activeType === "crop_plot";

  function setSearchType(type: UnitTypeTab | undefined) {
    navigate({
      to: "/_authenticated/kebun/tanaman/species/$speciesId",
      params: { speciesId },
      search: { type },
    });
  }

  return (
    <AppShell
      title={speciesName}
      subtitle={`${speciesCode} — ${totalUnits} ${unitTypeLabelText}`}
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
            icon={<div className="size-5" />}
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
            const active =
              (key === "individual" && activeType === "individual") ||
              (key === "crop_plot" && activeType === "crop_plot") ||
              (key === "all" && !activeType);
            return (
              <Button
                key={key}
                size="sm"
                variant={active ? "default" : "outline"}
                className="flex-1 px-3 py-2 text-left justify-between"
                onClick={() => setSearchType(key as UnitTypeTab | undefined)}
              >
                <span className="flex items-center gap-2">
                  {tab.icon} {tab.label}
                </span>
                {active && <ChevronRight className="size-3 shrink-0" />}
              </Button>
            );
          })}
        </div>

        {/* Search & view toggle */}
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
              Belum ada tanaman spesies ini.
            </p>
            <Can permission="unit:create" role={userRole}>
              <Button
                size="sm"
                onClick={() =>
                  navigate({
                    to: "/kebun/tanaman/baru",
                    search: {
                      type:
                        activeType === "crop_plot"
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
