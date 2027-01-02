import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  MapPin,
  Grid2x2,
  TreePine,
  Sprout,
  ClipboardList,
  Eye,
  CheckSquare,
  Camera,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  CalendarDays,
  Package,
  ArrowRight,
  Heart,
} from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Can } from "@/components/ui/can";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  activitiesQuery,
  blocksQuery,
  cropModelSummary,
  farmQuery,
  speciesTotals,
  tasksQuery,
  unitsQuery,
  blockLabel,
  profileQuery,
  canCreateActivity,
  canCreateObservation,
  canCreateTask,
  canCreateDocumentation,
  type Permission,
  type Role,
} from "@/lib/farm-data";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Latar Farm OS" },
      {
        name: "description",
        content: "Ringkasan kebun Latar Duren Songgon: blok, unit budidaya, dan populasi tanaman.",
      },
    ],
  }),
  component: DashboardPage,
});

const todayLabel = () =>
  new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

function HealthStatusBadge({ status }: { status: string | null }) {
  const statusMap: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
    healthy: { 
      label: "Sehat", 
      icon: <CheckCircle2 className="h-3 w-3" />,
      className: "bg-green-50 text-green-700 border-green-200"
    },
    attention: { 
      label: "Perhatian", 
      icon: <AlertTriangle className="h-3 w-3" />,
      className: "bg-yellow-50 text-yellow-700 border-yellow-200"
    },
    problem: { 
      label: "Bermasalah", 
      icon: <AlertCircle className="h-3 w-3" />,
      className: "bg-red-50 text-red-700 border-red-200"
    },
  };

  const config = status && statusMap[status] ? statusMap[status] : statusMap.healthy;

  return (
    <Badge variant="outline" className={`flex items-center gap-1 font-medium ${config.className}`}>
      {config.icon}
      {config.label}
    </Badge>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  to,
  params,
}: {
  icon: typeof MapPin;
  label: string;
  value: number | string;
  to?: string;
  params?: Record<string, string>;
}) {
  const head = (
    <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10">
      <Icon className="size-5 text-primary" />
    </div>
  );
  const body = (
    <div className="min-w-0">
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-bold tabular-nums">{value}</p>
    </div>
  );

  return (
    <Card className={`transition-colors hover:bg-accent/50${to ? " cursor-pointer" : ""}`}>
      {to ? (
        <Link to={to} params={params} className="block">
          <CardContent className="flex items-center justify-between gap-3 p-4">
            {head}
            {body}
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </CardContent>
        </Link>
      ) : (
        <CardContent className="flex items-center gap-3 p-4">
          {head}
          {body}
        </CardContent>
      )}
    </Card>
  );
}

function DashboardPage() {
  const farm = useQuery(farmQuery);
  const blocks = useQuery(blocksQuery);
  const units = useQuery(unitsQuery);
  const activities = useQuery(activitiesQuery);
  const tasks = useQuery(tasksQuery);
  const { data: profile } = useQuery(profileQuery);

  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  const recentObservations = useQuery({
    queryKey: ["recent_observations_dashboard"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("observations")
        .select(`
          id,
          observed_at,
          health_status,
          symptom,
          cultivation_units(code, name)
        `)
        .order("observed_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      return data;
    },
  });

  const isLoadingData =
    farm.isLoading || blocks.isLoading || units.isLoading || activities.isLoading || tasks.isLoading;

  if (isLoadingData) {
    return (
      <AppShell title="Latar Farm OS" subtitle="Memuat data kebun...">
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="flex size-12 items-center rounded-full border-4 border-border/30 p-[3px]">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-current"></div>
          </div>
          <p className="text-sm text-muted-foreground">Memuat data kebun dari server…</p>
        </div>
      </AppShell>
    );
  }

  const unitList = units.data ?? [];
  const blockList = blocks.data ?? [];
  const totalUnits = unitList.length;
  const totalIndividual = unitList.filter((u) => u.unit_type === "individual").length;
  const totalPopulation = unitList.reduce((s, u) => s + (Number(u.quantity) || 0), 0);
  const { individuals: individualCrops, plots: plotCrops } = cropModelSummary(unitList);

  const healthStats = {
    healthy: unitList.filter(u => u.health_status === "healthy").length,
    attention: unitList.filter(u => u.health_status === "attention").length,
    problem: unitList.filter(u => u.health_status === "problem").length,
  };

  const perBlock = blockList.map((b) => {
    const bu = unitList.filter((u) => u.block_id === b.id);
    const dominant = speciesTotals(bu)
      .slice(0, 3)
      .map((s) => s.name);
    return { ...b, units: bu.length, dominant };
  });

  const taskCount = (status: string) =>
    (tasks.data ?? []).filter((t) => t.status === status).length;
  
  const overdueTasks = (tasks.data ?? []).filter(t => {
    if (!t.due_date) return false;
    if (t.status === "completed" || t.status === "cancelled") return false;
    return new Date(t.due_date) < new Date();
  }).length;

  return (
    <AppShell title="Latar Farm OS" subtitle={farm.data?.name ?? "Latar Duren Songgon"}>
      {/* Tanggal */}
      <p className="mb-5 text-sm text-muted-foreground">{todayLabel()}</p>

      {/* =====================================================
          1. STATUS KESEHATAN - DI ATAS
          ===================================================== */}
      <section>
        <Link to="/kesehatan" className="block">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer hover:border-primary/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-primary" />
                  Status Kesehatan Tanaman
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-colors" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 rounded-lg bg-green-50 border border-green-200">
                  <p className="text-2xl font-bold text-green-700">{healthStats.healthy}</p>
                  <p className="text-xs text-green-600 flex items-center justify-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Sehat
                  </p>
                </div>
                <div className="text-center p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                  <p className="text-2xl font-bold text-yellow-700">{healthStats.attention}</p>
                  <p className="text-xs text-yellow-600 flex items-center justify-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Perhatian
                  </p>
                </div>
                <div className="text-center p-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-2xl font-bold text-red-700">{healthStats.problem}</p>
                  <p className="text-xs text-red-600 flex items-center justify-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Bermasalah
                  </p>
                </div>
              </div>
              <p className="text-center text-xs text-muted-foreground mt-3">
                Klik untuk melihat detail kesehatan tanaman
              </p>
            </CardContent>
          </Card>
        </Link>
      </section>

      {/* =====================================================
          2. STATS GRID - DI BAWAH
          ===================================================== */}
      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={MapPin}
          label="Total Blok"
          value={blockList.length}
          to="/kebun/blok"
        />
        <StatCard
          icon={Grid2x2}
          label="Unit Budidaya"
          value={totalUnits}
          to="/kebun/tanaman"
        />
        <StatCard
          icon={TreePine}
          label="Pohon Individu"
          value={totalIndividual}
          to="/kebun/tanaman"
        />
        <StatCard
          icon={Sprout}
          label="Total Populasi"
          value={totalPopulation}
          to="/kesehatan"
        />
      </section>

      {/* =====================================================
          3. AKSI CEPAT
          ===================================================== */}
      {/* =====================================================
          3. AKSI CEPAT
          ===================================================== */}
      <section className="mt-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Aksi Cepat
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { to: "/aktivitas", label: "Tambah Aktivitas", icon: ClipboardList, permission: "activity:create" },
            { to: "/pengamatan", label: "Pengamatan", icon: Eye, permission: "observation:create" },
            { to: "/tugas", label: "Tambah Tugas", icon: CheckSquare, permission: "task:create" },
            { to: "/dokumentasi", label: "Dokumentasi", icon: Camera, permission: "documentation:create" },
          ].map((a) => (
            <Can key={a.to} permission={a.permission as Permission} role={userRole}>
              <Link
                to={a.to}
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-3 text-sm font-medium transition-colors hover:bg-accent/50"
              >
                <a.icon className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 truncate">{a.label}</span>
              </Link>
            </Can>
          ))}
        </div>
      </section>

      {/* =====================================================
          4. RINGKASAN KOMODITAS
          ===================================================== */}
      <section className="mt-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Ringkasan Komoditas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {individualCrops.length === 0 && plotCrops.length === 0 && (
              <p className="text-sm text-muted-foreground">Belum ada data tanaman.</p>
            )}

            {individualCrops.length > 0 && (
              <Link
                to="/kebun/tanaman"
                search={{ type: "individual" }}
                className="block"
              >
                <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40 cursor-pointer">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Tanaman Tahunan
                    </h3>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    {individualCrops.map((s) => (
                      <div
                        key={`tree-${s.name}`}
                        className="flex items-center gap-3 rounded-lg border border-border/50 bg-card/50 px-3 py-2.5"
                      >
                        <TreePine className="size-5 shrink-0 text-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{s.name}</p>
                          <p className="text-xs text-muted-foreground">{s.count} pohon</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Link>
            )}

            {plotCrops.length > 0 && (
              <Link
                to="/kebun/tanaman"
                search={{ type: "crop_plot" }}
                className="block"
              >
                <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40 cursor-pointer">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Tanaman Sela
                    </h3>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    {plotCrops.map((s) => (
                      <div
                        key={`plot-${s.name}`}
                        className="flex items-center gap-3 rounded-lg border border-border/50 bg-card/50 px-3 py-2.5"
                      >
                        <Sprout className="size-5 shrink-0 text-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{s.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {s.population} tanaman · {s.plots} petak
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Link>
            )}
          </CardContent>
        </Card>
      </section>

      {/* =====================================================
          5. KAWASAN KEBUN (BLOK)
          ===================================================== */}
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Kawasan Kebun
          </h2>
          <Link to="/kebun/blok" className="text-sm font-medium text-primary hover:underline">
            Lihat semua
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {perBlock.map((b) => (
            <Link
              key={b.id}
              to="/kebun/blok/$blockId"
              params={{ blockId: b.id }}
              className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                  {b.code}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="mt-2 truncate text-sm font-semibold">{blockLabel(b.name)}</p>
              <p className="text-xs text-muted-foreground">{b.units} unit budidaya</p>
              <p className="mt-1 break-words text-xs text-muted-foreground">
                {b.dominant.join(", ") || "—"}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* =====================================================
          6. AKTIVITAS, PENGAMATAN, TUGAS TERBARU
          ===================================================== */}
      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        {/* Recent Activities */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Aktivitas Terbaru</CardTitle>
            <Link to="/aktivitas">
              <Button variant="ghost" size="sm" className="gap-1 h-7 px-2">
                Lihat semua
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {(activities.data ?? []).length === 0 ? (
              <div className="py-4 text-center">
                <p className="text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
                {canCreateActivity(userRole) && (
                  <Button asChild size="sm" className="mt-3">
                    <Link to="/aktivitas">Tambah Aktivitas</Link>
                  </Button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {(activities.data ?? []).slice(0, 5).map((a) => (
                  <li key={a.id} className="py-2.5">
                    <Link
                      to="/aktivitas/$activityId"
                      params={{ activityId: a.id }}
                      className="block hover:bg-muted/50 rounded-lg p-1 -m-1 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="min-w-0 truncate text-sm font-medium">
                          {a.activity_types?.name ?? "Aktivitas"}
                        </p>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {format(new Date(a.activity_date), "dd MMM", { locale: id })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {a.cultivation_units?.code && (
                          <span className="flex items-center gap-1">
                            <Package className="h-3 w-3" />
                            {a.cultivation_units.code}
                          </span>
                        )}
                        {a.notes && (
                          <span className="truncate">{a.notes}</span>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recent Observations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Pengamatan Terbaru</CardTitle>
            <Link to="/pengamatan">
              <Button variant="ghost" size="sm" className="gap-1 h-7 px-2">
                Lihat semua
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentObservations.isLoading ? (
              <p className="text-sm text-muted-foreground">Memuat...</p>
            ) : recentObservations.data?.length === 0 ? (
              <div className="py-4 text-center">
                <p className="text-sm text-muted-foreground">Belum ada pengamatan.</p>
                {canCreateObservation(userRole) && (
                  <Button asChild size="sm" className="mt-3">
                    <Link to="/pengamatan">Tambah Pengamatan</Link>
                  </Button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentObservations.data?.slice(0, 5).map((obs) => (
                  <li key={obs.id} className="py-2.5">
                    <Link
                      to="/pengamatan/$observationId"
                      params={{ observationId: obs.id }}
                      className="block hover:bg-muted/50 rounded-lg p-1 -m-1 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <HealthStatusBadge status={obs.health_status} />
                          <span className="text-sm truncate">
                            {obs.cultivation_units?.code || "Tanaman"}
                          </span>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {format(new Date(obs.observed_at), "dd MMM", { locale: id })}
                        </span>
                      </div>
                      {obs.symptom && (
                        <p className="text-xs text-muted-foreground truncate mt-1">
                          {obs.symptom}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Tasks Summary */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Tugas</CardTitle>
            <Link to="/tugas">
              <Button variant="ghost" size="sm" className="gap-1 h-7 px-2">
                Lihat semua
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {(tasks.data ?? []).length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">Belum ada tugas.</p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "Pending", key: "pending", color: "bg-gray-50 border-gray-200" },
                    { label: "Berjalan", key: "in_progress", color: "bg-blue-50 border-blue-200" },
                    { label: "Selesai", key: "completed", color: "bg-green-50 border-green-200" },
                  ].map((t) => (
                    <div key={t.key} className={`rounded-lg border p-3 ${t.color}`}>
                      <p className="text-xl font-bold tabular-nums">{taskCount(t.key)}</p>
                      <p className="text-xs text-muted-foreground">{t.label}</p>
                    </div>
                  ))}
                </div>
                {overdueTasks > 0 && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-center">
                    <p className="text-sm font-medium text-red-700 flex items-center justify-center gap-1">
                      <AlertCircle className="h-4 w-4" />
                      {overdueTasks} tugas terlambat
                    </p>
                  </div>
                )}
                <Button asChild size="sm" className="w-full">
                  <Link to="/tugas">Kelola Tugas</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {units.isError && (
        <Badge variant="destructive" className="mt-4">
          Gagal memuat data kebun
        </Badge>
      )}
    </AppShell>
  );
}