import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Heart,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Search,
  CalendarDays,
  MapPin,
  Package,
  ArrowRight,
  Filter,
  X
} from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { unitsQuery, blocksQuery, healthLabel, blockLabel } from "@/lib/farm-data";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/kesehatan")({
  head: () => ({
    meta: [
      { title: "Kesehatan Tanaman — Latar Farm OS" },
      {
        name: "description",
        content: "Monitor kesehatan tanaman di kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: KesehatanPage,
});

// Type definitions
type HealthStatus = "healthy" | "attention" | "problem";

interface UnitWithObservation {
  id: string;
  code: string;
  name: string;
  health_status: HealthStatus;
  block_id: string | null;
  blocks: { code: string; name: string } | null;
  plant_species: { name: string } | null;
  plant_varieties: { name: string } | null;
  latest_observation?: {
    id: string;
    observed_at: string;
    health_status: HealthStatus;
    symptom: string | null;
    severity: "low" | "medium" | "high" | "critical" | null;
    notes: string | null;
  };
}

function HealthStatusBadge({ status }: { status: HealthStatus }) {
  const statusMap: Record<HealthStatus, { label: string; icon: React.ReactNode; className: string }> = {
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

  const config = statusMap[status];

  return (
    <Badge variant="outline" className={`flex items-center gap-1 font-medium ${config.className}`}>
      {config.icon}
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

  const config = severityMap[severity] || severityMap.medium;

  return (
    <Badge variant="outline" className={`font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}

function KesehatanPage() {
  const navigate = useNavigate();
  const [filterStatus, setFilterStatus] = useState<HealthStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBlock, setFilterBlock] = useState("");

  // Queries
  const units = useQuery(unitsQuery);
  const blocks = useQuery(blocksQuery);

  // Get latest observation for each unit
  const unitsWithObservation = useQuery({
    queryKey: ["units_with_observation"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("observations")
        .select(`
          id,
          observed_at,
          health_status,
          symptom,
          severity,
          notes,
          cultivation_unit_id
        `)
        .order("observed_at", { ascending: false });

      if (error) throw error;

      // Group by cultivation_unit_id
      const latestPerUnit = data.reduce((acc, obs) => {
        if (!acc[obs.cultivation_unit_id] || 
            new Date(obs.observed_at) > new Date(acc[obs.cultivation_unit_id].observed_at)) {
          acc[obs.cultivation_unit_id] = obs;
        }
        return acc;
      }, {} as Record<string, typeof data[0]>);

      return latestPerUnit;
    },
  });

  // Get all units with their latest observation
  const unitList = (units.data ?? [])
    .filter(u => u.health_status) // Only units with health_status
    .map((unit): UnitWithObservation => {
      const latestObs = unitsWithObservation.data?.[unit.id];
      return {
        ...unit,
        latest_observation: latestObs ? {
          id: latestObs.id,
          observed_at: latestObs.observed_at,
          health_status: latestObs.health_status,
          symptom: latestObs.symptom,
          severity: latestObs.severity,
          notes: latestObs.notes,
        } : undefined,
      };
    });

  // Apply filters
  const filteredUnits = unitList.filter((unit) => {
    // Status filter
    if (filterStatus !== "all" && unit.health_status !== filterStatus) return false;
    
    // Block filter
    if (filterBlock && unit.block_id !== filterBlock) return false;
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesCode = unit.code?.toLowerCase().includes(query);
      const matchesName = unit.name?.toLowerCase().includes(query);
      const matchesSpecies = unit.plant_species?.name?.toLowerCase().includes(query);
      if (!matchesCode && !matchesName && !matchesSpecies) return false;
    }
    
    return true;
  });

  // Calculate stats
  const stats = {
    total: unitList.length,
    healthy: unitList.filter(u => u.health_status === "healthy").length,
    attention: unitList.filter(u => u.health_status === "attention").length,
    problem: unitList.filter(u => u.health_status === "problem").length,
    critical: unitList.filter(u => 
      u.latest_observation?.severity === "high" || 
      u.latest_observation?.severity === "critical"
    ).length,
    noObservation: unitList.filter(u => !u.latest_observation).length,
  };

  const isLoading = units.isLoading || unitsWithObservation.isLoading;

  return (
    <AppShell 
      title="Kesehatan Tanaman" 
      subtitle="Monitor kondisi kesehatan seluruh tanaman"
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div 
          className="text-center p-4 rounded-lg bg-green-50 border border-green-200 cursor-pointer hover:bg-green-100 transition-colors"
          onClick={() => setFilterStatus("healthy")}
        >
          <p className="text-2xl font-bold text-green-700">{stats.healthy}</p>
          <p className="text-xs text-green-600 flex items-center justify-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Sehat
          </p>
          {filterStatus === "healthy" && (
            <Badge variant="outline" className="mt-1 text-[10px] bg-green-100">
              Aktif
            </Badge>
          )}
        </div>

        <div 
          className="text-center p-4 rounded-lg bg-yellow-50 border border-yellow-200 cursor-pointer hover:bg-yellow-100 transition-colors"
          onClick={() => setFilterStatus("attention")}
        >
          <p className="text-2xl font-bold text-yellow-700">{stats.attention}</p>
          <p className="text-xs text-yellow-600 flex items-center justify-center gap-1">
            <AlertTriangle className="h-3 w-3" />
            Perhatian
          </p>
          {filterStatus === "attention" && (
            <Badge variant="outline" className="mt-1 text-[10px] bg-yellow-100">
              Aktif
            </Badge>
          )}
        </div>

        <div 
          className="text-center p-4 rounded-lg bg-red-50 border border-red-200 cursor-pointer hover:bg-red-100 transition-colors"
          onClick={() => setFilterStatus("problem")}
        >
          <p className="text-2xl font-bold text-red-700">{stats.problem}</p>
          <p className="text-xs text-red-600 flex items-center justify-center gap-1">
            <AlertCircle className="h-3 w-3" />
            Bermasalah
          </p>
          {filterStatus === "problem" && (
            <Badge variant="outline" className="mt-1 text-[10px] bg-red-100">
              Aktif
            </Badge>
          )}
        </div>
      </div>

      {/* Critical Alert */}
      {stats.critical > 0 && (
        <div className="mb-4 p-3 rounded-lg bg-red-100 border border-red-300 text-red-700 flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          <span className="text-sm font-medium">
            {stats.critical} tanaman dalam kondisi kritis! Perlu tindakan segera.
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="mb-4 flex flex-col sm:flex-row gap-3">
        <div className="flex flex-wrap gap-2 flex-1">
          <Button
            variant={filterStatus === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterStatus("all")}
          >
            Semua ({stats.total})
          </Button>
          <Button
            variant={filterStatus === "healthy" ? "default" : "outline"}
            size="sm"
            className="bg-green-50 hover:bg-green-100"
            onClick={() => setFilterStatus("healthy")}
          >
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Sehat ({stats.healthy})
          </Button>
          <Button
            variant={filterStatus === "attention" ? "default" : "outline"}
            size="sm"
            className="bg-yellow-50 hover:bg-yellow-100"
            onClick={() => setFilterStatus("attention")}
          >
            <AlertTriangle className="h-3 w-3 mr-1" />
            Perhatian ({stats.attention})
          </Button>
          <Button
            variant={filterStatus === "problem" ? "default" : "outline"}
            size="sm"
            className="bg-red-50 hover:bg-red-100"
            onClick={() => setFilterStatus("problem")}
          >
            <AlertCircle className="h-3 w-3 mr-1" />
            Bermasalah ({stats.problem})
          </Button>
        </div>

        <div className="flex gap-2 flex-1 sm:flex-none">
          <div className="relative flex-1 sm:w-48">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari tanaman..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>

          <Select value={filterBlock} onValueChange={setFilterBlock}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Semua Blok" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Semua Blok</SelectItem>
              {blocks.data?.map((block) => (
                <SelectItem key={block.id} value={block.id}>
                  {blockLabel(block.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(filterStatus !== "all" || searchQuery || filterBlock) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFilterStatus("all");
                setSearchQuery("");
                setFilterBlock("");
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm text-muted-foreground">Memuat data kesehatan tanaman...</p>
          </CardContent>
        </Card>
      ) : filteredUnits.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <Heart className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              {filterStatus !== "all" 
                ? `Tidak ada tanaman dengan status ${filterStatus}`
                : "Belum ada data tanaman"}
            </p>
            {filterStatus !== "all" && (
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => setFilterStatus("all")}
              >
                Lihat Semua
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredUnits.map((unit) => {
            const isProblem = unit.health_status === "problem" || unit.health_status === "attention";
            const isCritical = unit.latest_observation?.severity === "high" || 
                             unit.latest_observation?.severity === "critical";
            const hasObservation = !!unit.latest_observation;

            return (
              <Card 
                key={unit.id} 
                className={`hover:shadow-md transition-shadow ${
                  isCritical ? 'border-red-300 bg-red-50/30' : ''
                }`}
              >
                <CardContent className="p-4">
                  <Link
                    to="/kebun/tanaman/$unitId"
                    params={{ unitId: unit.id }}
                    className="block"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        {/* Header */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-sm font-bold text-primary">
                            {unit.code}
                          </span>
                          <span className="font-semibold text-sm">
                            {unit.name || unit.plant_species?.name || "Tanaman"}
                          </span>
                          <HealthStatusBadge status={unit.health_status} />
                          {isCritical && (
                            <Badge variant="destructive" className="text-xs">
                              Kritis!
                            </Badge>
                          )}
                        </div>

                        {/* Info */}
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          {unit.plant_species?.name && (
                            <span>{unit.plant_species.name}</span>
                          )}
                          {unit.plant_varieties?.name && (
                            <span>· {unit.plant_varieties.name}</span>
                          )}
                          {unit.blocks && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {blockLabel(unit.blocks.name)}
                            </span>
                          )}
                        </div>

                        {/* Observation details */}
                        {hasObservation && isProblem && (
                          <div className="mt-2 space-y-1">
                            {unit.latest_observation?.symptom && (
                              <p className="text-sm font-medium text-red-600">
                                Gejala: {unit.latest_observation.symptom}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              {unit.latest_observation?.severity && (
                                <SeverityBadge severity={unit.latest_observation.severity} />
                              )}
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <CalendarDays className="h-3 w-3" />
                                Terakhir: {format(
                                  new Date(unit.latest_observation.observed_at),
                                  "dd MMM yyyy",
                                  { locale: id }
                                )}
                              </span>
                            </div>
                            {unit.latest_observation?.notes && (
                              <p className="text-xs text-muted-foreground line-clamp-1">
                                {unit.latest_observation.notes}
                              </p>
                            )}
                          </div>
                        )}

                        {!hasObservation && (
                          <p className="mt-2 text-xs text-muted-foreground">
                            ⚠️ Belum ada pengamatan untuk tanaman ini
                          </p>
                        )}
                      </div>

                      {/* Action */}
                      <div className="shrink-0 self-end sm:self-center">
                        <Button variant="ghost" size="sm" className="gap-1">
                          Lihat Detail
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Additional Stats */}
      {!isLoading && unitList.length > 0 && (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <p className="text-lg font-bold">{stats.total}</p>
            <p className="text-xs text-muted-foreground">Total Tanaman</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <p className="text-lg font-bold text-yellow-600">{stats.attention + stats.problem}</p>
            <p className="text-xs text-muted-foreground">Perlu Perhatian</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <p className="text-lg font-bold text-red-600">{stats.critical}</p>
            <p className="text-xs text-muted-foreground">Kritis</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <p className="text-lg font-bold text-blue-600">{stats.noObservation}</p>
            <p className="text-xs text-muted-foreground">Belum Diamati</p>
          </div>
        </div>
      )}
    </AppShell>
  );
}