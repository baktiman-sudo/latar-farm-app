import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Package, User, FileText, Camera, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { blockLabel } from "@/lib/farm-data";

export const Route = createFileRoute("/_authenticated/pengamatan/$observationId")({
  head: () => ({
    meta: [
      { title: "Detail Pengamatan — Latar Farm OS" },
      {
        name: "description",
        content: "Detail pengamatan kondisi tanaman di kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: ObservationDetailPage,
});

function HealthStatusBadge({ status }: { status: string | null }) {
  const statusMap: Record<string, { label: string; className: string }> = {
    healthy: { label: "Sehat", className: "bg-green-50 text-green-700 border-green-200" },
    attention: { label: "Perhatian", className: "bg-yellow-50 text-yellow-700 border-yellow-200" },
    problem: { label: "Bermasalah", className: "bg-red-50 text-red-700 border-red-200" },
  };

  const config = status && statusMap[status] ? statusMap[status] : statusMap.healthy;

  return (
    <Badge variant="outline" className={`font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}

function SeverityBadge({ severity }: { severity: string | null }) {
  if (!severity) return null;
  
  const severityMap: Record<string, { label: string; className: string }> = {
    low: { label: "Rendah", className: "bg-blue-50 text-blue-700 border-blue-200" },
    medium: { label: "Sedang", className: "bg-yellow-50 text-yellow-700 border-yellow-200" },
    high: { label: "Tinggi", className: "bg-orange-50 text-orange-700 border-orange-200" },
    critical: { label: "Kritis", className: "bg-red-50 text-red-700 border-red-200" },
  };

  const config = severityMap[severity] || severityMap.low;

  return (
    <Badge variant="outline" className={`font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}

function ObservationDetailPage() {
  const { observationId } = Route.useParams();

  const { data: observation, isLoading, error } = useQuery({
    queryKey: ["observation", observationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("observations")
        .select(`
          *,
          cultivation_units(
            id,
            code,
            name,
            unit_type,
            plant_species(name),
            blocks(id, code, name)
          ),
          profiles:observed_by(full_name)
        `)
        .eq("id", observationId)
        .single();

      if (error) throw error;
      return data;
    },
  });

  const { data: photos } = useQuery({
    queryKey: ["observation_photos", observationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("photos")
        .select("*")
        .eq("observation_id", observationId)
        .order("taken_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!observation,
  });

  if (isLoading) {
    return (
      <AppShell title="Detail Pengamatan" subtitle="Memuat...">
        <p className="text-sm text-muted-foreground">Memuat detail pengamatan...</p>
      </AppShell>
    );
  }

  if (error || !observation) {
    return (
      <AppShell title="Detail Pengamatan" subtitle="Error">
        <div className="space-y-4">
          <Link
            to="/pengamatan"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Pengamatan
          </Link>
          <p className="text-sm text-destructive">
            {error?.message || "Pengamatan tidak ditemukan"}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Detail Pengamatan"
      subtitle={format(new Date(observation.observed_at), "dd MMMM yyyy", { locale: id })}
    >
      <div className="space-y-4">
        <Link
          to="/pengamatan"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Pengamatan
        </Link>

        {/* Status */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="text-xs text-muted-foreground">Status Kesehatan</p>
                <div className="mt-1 flex items-center gap-2">
                  <HealthStatusBadge status={observation.health_status} />
                  {observation.severity && (
                    <SeverityBadge severity={observation.severity} />
                  )}
                </div>
              </div>
              {observation.profiles?.full_name && (
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Dilakukan oleh</p>
                  <p className="mt-1 text-sm font-medium flex items-center gap-1">
                    <User className="h-4 w-4" />
                    {observation.profiles.full_name}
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
                <p className="text-xs text-muted-foreground">Tanggal Pengamatan</p>
                <p className="text-sm font-medium">
                  {format(new Date(observation.observed_at), "dd MMMM yyyy HH:mm", { locale: id })}
                </p>
              </div>
            </div>

            {observation.cultivation_units && (
              <>
                <div className="flex items-start gap-3">
                  <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">Unit Budidaya</p>
                    <p className="text-sm font-medium">
                      {observation.cultivation_units.code} -{" "}
                      {observation.cultivation_units.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {observation.cultivation_units.plant_species?.name ?? "Tanaman"}
                      {observation.cultivation_units.unit_type === "crop_plot" && " (Petak)"}
                    </p>
                  </div>
                </div>

                {observation.cultivation_units.blocks && (
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-xs text-muted-foreground">Blok</p>
                      <p className="text-sm font-medium">
                        {blockLabel(observation.cultivation_units.blocks.name)} ({observation.cultivation_units.blocks.code})
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {observation.symptom && (
              <div className="flex items-start gap-3">
                <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Gejala</p>
                  <p className="text-sm">{observation.symptom}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Photos */}
        {photos && photos.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Camera className="h-4 w-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Foto</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {photos.map((photo) => (
                  <div key={photo.id} className="relative">
                    <img
                      src={photo.url}
                      alt={photo.caption || "Foto pengamatan"}
                      className="rounded-lg w-full h-32 object-cover border hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => window.open(photo.url, '_blank')}
                    />
                    {photo.caption && (
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                        {photo.caption}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notes */}
        {observation.notes && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Catatan</p>
              </div>
              <p className="text-sm whitespace-pre-wrap">{observation.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}