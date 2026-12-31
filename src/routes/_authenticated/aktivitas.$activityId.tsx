import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, MapPin, Package, User, FileText, ClipboardList } from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { blockLabel } from "@/lib/farm-data";

export const Route = createFileRoute("/_authenticated/aktivitas/$activityId")({
  head: () => ({
    meta: [
      { title: "Detail Aktivitas — Latar Farm OS" },
      {
        name: "description",
        content: "Detail aktivitas kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: ActivityDetailPage,
});

function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; className: string }> = {
    planned: { label: "Direncanakan", className: "bg-blue-50 text-blue-700 border-blue-200" },
    in_progress: { label: "Sedang Berjalan", className: "bg-yellow-50 text-yellow-700 border-yellow-200" },
    completed: { label: "Selesai", className: "bg-green-50 text-green-700 border-green-200" },
    cancelled: { label: "Dibatalkan", className: "bg-red-50 text-red-700 border-red-200" },
  };

  const config = statusMap[status] || statusMap.planned;

  return (
    <Badge variant="outline" className={`font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}

function ActivityDetailPage() {
  const { activityId } = Route.useParams();

  const { data: activity, isLoading, error } = useQuery({
    queryKey: ["activity", activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activities")
        .select(`
          *,
          activity_types(name),
          blocks(id, code, name),
          cultivation_units(
            id, 
            code, 
            name,
            unit_type,
            plant_species(name)
          ),
          profiles:performed_by(full_name)
        `)
        .eq("id", activityId)
        .single();

      if (error) throw error;
      return data;
    },
  });

  const { data: inputs } = useQuery({
    queryKey: ["activity_inputs", activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_inputs")
        .select("*")
        .eq("activity_id", activityId)
        .order("created_at");

      if (error) throw error;
      return data;
    },
    enabled: !!activity,
  });

  if (isLoading) {
    return (
      <AppShell title="Detail Aktivitas" subtitle="Memuat...">
        <p className="text-sm text-muted-foreground">Memuat detail aktivitas...</p>
      </AppShell>
    );
  }

  if (error || !activity) {
    return (
      <AppShell title="Detail Aktivitas" subtitle="Error">
        <div className="space-y-4">
          <Link
            to="/aktivitas"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Aktivitas
          </Link>
          <p className="text-sm text-destructive">
            {error?.message || "Aktivitas tidak ditemukan"}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={activity.activity_types?.name || "Detail Aktivitas"}
      subtitle={format(new Date(activity.activity_date), "dd MMMM yyyy", { locale: id })}
    >
      <div className="space-y-4">
        <Link
          to="/aktivitas"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Aktivitas
        </Link>

        {/* Status */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <div className="mt-1">
                  <StatusBadge status={activity.status} />
                </div>
              </div>
              {activity.profiles?.full_name && (
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Dilakukan oleh</p>
                  <p className="mt-1 text-sm font-medium flex items-center gap-1">
                    <User className="h-4 w-4" />
                    {activity.profiles.full_name}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Detail */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <CalendarDays className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Tanggal</p>
                <p className="text-sm font-medium">
                  {format(new Date(activity.activity_date), "dd MMMM yyyy", { locale: id })}
                </p>
              </div>
            </div>

            {activity.blocks && (
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Blok</p>
                  <p className="text-sm font-medium">
                    {blockLabel(activity.blocks.name)} ({activity.blocks.code})
                  </p>
                </div>
              </div>
            )}

            {activity.cultivation_units && (
              <div className="flex items-start gap-3">
                <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Tanaman/Petak</p>
                  <p className="text-sm font-medium">
                    {activity.cultivation_units.code} -{" "}
                    {activity.cultivation_units.plant_species?.name ?? "Tanaman"}
                    {activity.cultivation_units.unit_type === "crop_plot" && " (Petak)"}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Materials/Inputs */}
        {inputs && inputs.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <ClipboardList className="h-4 w-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Material yang Digunakan</p>
              </div>
              <div className="space-y-2">
                {inputs.map((input) => (
                  <div key={input.id} className="flex justify-between items-center border-b border-border last:border-0 pb-2 last:pb-0">
                    <span className="text-sm font-medium">{input.material_name}</span>
                    <span className="text-sm text-muted-foreground">
                      {input.quantity} {input.unit}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notes */}
        {activity.notes && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Catatan</p>
              </div>
              <p className="text-sm whitespace-pre-wrap">{activity.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}