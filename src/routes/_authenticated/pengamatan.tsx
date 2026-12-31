import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  Eye,
  Plus,
  CalendarDays,
  Package,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Camera,
  X
} from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { observationsQuery, unitsQuery, blockLabel } from "@/lib/farm-data";

// =====================================================
// VALIDASI SKEMA (Zod)
// =====================================================
const observationFormSchema = z.object({
  observedAt: z.string().min(1, "Tanggal pengamatan wajib diisi"),
  plantGroup: z.enum(["annual", "intercrop"], {
    required_error: "Pilih kelompok tanaman terlebih dahulu",
  }),
  cultivationUnitId: z.string().min(1, "Pilih unit budidaya terlebih dahulu"),
  healthStatus: z.enum(["healthy", "attention", "problem"]),
  symptom: z.string().optional(),
  severity: z.string().optional(),
  notes: z.string().optional(),
})
  .refine(
    (data) => data.healthStatus === "healthy" || (data.symptom ?? "").trim() !== "",
    {
      message: "Gejala wajib diisi jika kondisi tanaman tidak sehat",
      path: ["symptom"],
    }
  )
  .refine(
    (data) => data.healthStatus === "healthy" || (data.severity ?? "") !== "",
    {
      message: "Tingkat keparahan wajib dipilih jika kondisi tanaman tidak sehat",
      path: ["severity"],
    }
  );

export const Route = createFileRoute("/_authenticated/pengamatan")({
  head: () => ({
    meta: [
      { title: "Pengamatan — Latar Farm OS" },
      {
        name: "description",
        content: "Catatan pengamatan kondisi tanaman di kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: PengamatanPage,
});

// Health status badge component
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

// Severity badge component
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

// Status penyelesaian badge - PERBAIKAN
function ResolutionStatusBadge({ 
  healthStatus, 
  resolutionId 
}: { 
  healthStatus: string | null; 
  resolutionId: string | null;
}) {
  // Jika sudah ada resolution_id → selesai
  if (resolutionId) {
    return (
      <Badge className="bg-green-100 text-green-700 border-green-200 flex items-center gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Selesai
      </Badge>
    );
  }
  
  // Jika status healthy → sehat (tidak perlu tindakan)
  if (healthStatus === 'healthy') {
    return (
      <Badge className="bg-green-100 text-green-700 border-green-200 flex items-center gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Sehat
      </Badge>
    );
  }
  
  // Jika status problem/attention dan belum ada resolution → perlu tindakan
  return (
    <Badge className="bg-orange-100 text-orange-700 border-orange-200 flex items-center gap-1">
      <AlertCircle className="h-3 w-3" />
      Perlu Tindakan
    </Badge>
  );
}

function PengamatanPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");

  // Queries
  const observations = useQuery(observationsQuery);
  const units = useQuery(unitsQuery);

  // Form state
  const [observedAt, setObservedAt] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [plantGroup, setPlantGroup] = useState("");
  const [cultivationUnitId, setCultivationUnitId] = useState("");
  const [healthStatus, setHealthStatus] = useState("healthy");
  const [symptom, setSymptom] = useState("");
  const [severity, setSeverity] = useState("");
  const [notes, setNotes] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Filter units by plant group
  const filteredUnits = (units.data ?? []).filter((unit) => {
    if (!plantGroup) return false;
    if (plantGroup === "annual") return unit.unit_type === "individual";
    if (plantGroup === "intercrop") return unit.unit_type === "crop_plot";
    return false;
  });

  // Mutation: Create observation
  const createObservation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data: farmData, error: farmError } = await supabase
        .from('farms')
        .select('id')
        .limit(1)
        .single();

      if (farmError) throw farmError;
      if (!farmData) throw new Error('Tidak ada data farm');

      if (!observedAt) {
        throw new Error('Tanggal pengamatan harus diisi');
      }

      const { data: obsData, error: obsError } = await supabase
        .from("observations")
        .insert({
          farm_id: farmData.id,
          observed_at: observedAt,
          cultivation_unit_id: cultivationUnitId,
          health_status: healthStatus,
          symptom: symptom || null,
          severity: severity || null,
          notes: notes || null,
          observed_by: user?.id,
        })
        .select()
        .single();

      if (obsError) throw obsError;

      // Update cultivation_unit health_status
      const { error: updateError } = await supabase
        .from('cultivation_units')
        .update({ 
          health_status: healthStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', cultivationUnitId);

      if (updateError) {
        console.error("Error updating cultivation_unit:", updateError);
      }

      // Upload photo if any
      if (photoFile && obsData) {
        const fileExt = photoFile.name.split('.').pop();
        const fileName = `${obsData.id}.${fileExt}`;
        const filePath = `observations/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('photos')
          .upload(filePath, photoFile);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('photos')
          .getPublicUrl(filePath);

        const { error: photoError } = await supabase
          .from('photos')
          .insert({
            observation_id: obsData.id,
            file_path: filePath,
            caption: `Foto pengamatan ${format(new Date(observedAt), "dd MMM yyyy")}`,
            taken_at: observedAt,
          });

        if (photoError) throw photoError;
      }

      return obsData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["observations"] });
      queryClient.invalidateQueries({ queryKey: ["cultivation_units"] });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      setShowForm(false);
      resetForm();
      toast.success("Pengamatan berhasil disimpan! Status tanaman telah diperbarui.");
    },
    onError: (error) => {
      console.error("Error creating observation:", error);
      toast.error(`Gagal menyimpan pengamatan: ${error.message}`);
    },
  });

  const resetForm = () => {
    setObservedAt(new Date().toISOString().split("T")[0]);
    setPlantGroup("");
    setCultivationUnitId("");
    setHealthStatus("healthy");
    setSymptom("");
    setSeverity("");
    setNotes("");
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Ukuran file maksimal 5MB");
        return;
      }
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = observationFormSchema.safeParse({
      observedAt,
      plantGroup,
      cultivationUnitId,
      healthStatus,
      symptom,
      severity,
      notes,
    });
    if (!result.success) {
      toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
      return;
    }
    createObservation.mutate();
  };

  const list = observations.data ?? [];

// Filter berdasarkan status penyelesaian
const filteredList = list.filter((obs) => {
  if (filterStatus === "all") return true;
  if (filterStatus === "pending") {
    // Perlu Tindakan: status attention/problem DAN belum ada resolution_id
    return obs.health_status !== 'healthy' && !obs.resolution_id;
  }
  if (filterStatus === "resolved") {
    // Selesai: sudah ada resolution_id ATAU status healthy
    return obs.resolution_id !== null || obs.health_status === 'healthy';
  }
  return true;
});

const pendingCount = list.filter(
  (obs) => obs.health_status !== 'healthy' && !obs.resolution_id
).length;

const resolvedCount = list.filter(
  (obs) => obs.resolution_id !== null || obs.health_status === 'healthy'
).length;

  const handleNavigateToDetail = (unitId: string, tab: string = 'issues') => {
    navigate({
      to: "/kebun/tanaman/$unitId",
      params: { unitId },
      search: { tab }
    });
  };

  return (
    <AppShell title="Pengamatan" subtitle="Catatan kondisi tanaman di kebun">
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold">Riwayat Pengamatan</h2>
          <p className="text-xs text-muted-foreground">
            Catatan kondisi tanaman di kebun
          </p>
        </div>

        <Button size="sm" onClick={() => setShowForm(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Pengamatan
        </Button>
      </div>

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle>Tambah Pengamatan</DialogTitle>
            <DialogDescription>
              Catat kondisi tanaman saat pengamatan lapangan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Tanggal */}
            <div className="space-y-2">
              <Label htmlFor="observed-at">Tanggal Pengamatan</Label>
              <Input
                id="observed-at"
                type="date"
                value={observedAt}
                onChange={(e) => setObservedAt(e.target.value)}
                required
              />
            </div>

            {/* Kelompok Tanaman */}
            <div className="space-y-2">
              <Label>Kelompok Tanaman</Label>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant={plantGroup === "annual" ? "default" : "outline"}
                  className="h-auto justify-start px-3 py-3 text-left"
                  onClick={() => {
                    setPlantGroup("annual");
                    setCultivationUnitId("");
                  }}
                >
                  <span className="mr-2 text-lg">🌳</span>
                  <span>
                    <span className="block text-sm font-semibold">Tanaman Tahunan</span>
                    <span className="block text-xs opacity-70">Durian, kelapa, alpukat</span>
                  </span>
                </Button>

                <Button
                  type="button"
                  variant={plantGroup === "intercrop" ? "default" : "outline"}
                  className="h-auto justify-start px-3 py-3 text-left"
                  onClick={() => {
                    setPlantGroup("intercrop");
                    setCultivationUnitId("");
                  }}
                >
                  <span className="mr-2 text-lg">🌱</span>
                  <span>
                    <span className="block text-sm font-semibold">Tanaman Sela</span>
                    <span className="block text-xs opacity-70">Cabai, sayur, dll.</span>
                  </span>
                </Button>
              </div>
            </div>

            {/* Unit Budidaya */}
            {plantGroup && (
              <div className="space-y-2">
                <Label htmlFor="cultivation-unit">Unit Budidaya</Label>
                <Select value={cultivationUnitId} onValueChange={setCultivationUnitId} required>
                  <SelectTrigger id="cultivation-unit">
                    <SelectValue placeholder="Pilih unit budidaya" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredUnits.map((unit) => (
                      <SelectItem key={unit.id} value={unit.id}>
                        {unit.code} — {unit.name} ({unit.plant_species?.name ?? "Tanaman"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Status Kesehatan */}
            <div className="space-y-2">
              <Label htmlFor="health-status">Kondisi Tanaman</Label>
              <Select value={healthStatus} onValueChange={setHealthStatus}>
                <SelectTrigger id="health-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="healthy">✅ Sehat</SelectItem>
                  <SelectItem value="attention">⚠️ Perhatian</SelectItem>
                  <SelectItem value="problem">❌ Bermasalah</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Gejala (jika tidak sehat) */}
            {healthStatus !== "healthy" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="symptom">Gejala</Label>
                  <Textarea
                    id="symptom"
                    value={symptom}
                    onChange={(e) => setSymptom(e.target.value)}
                    placeholder="Contoh: daun menguning, bercak pada daun, serangan hama..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="severity">Tingkat Keparahan</Label>
                  <Select value={severity} onValueChange={setSeverity}>
                    <SelectTrigger id="severity">
                      <SelectValue placeholder="Pilih tingkat keparahan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Rendah</SelectItem>
                      <SelectItem value="medium">Sedang</SelectItem>
                      <SelectItem value="high">Tinggi</SelectItem>
                      <SelectItem value="critical">Kritis</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* Catatan */}
            <div className="space-y-2">
              <Label htmlFor="notes">Catatan</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan tambahan..."
                rows={3}
              />
            </div>

            {/* Foto */}
            <div className="space-y-2">
              <Label>Foto (Opsional)</Label>
              {photoPreview ? (
                <div className="relative">
                  <img 
                    src={photoPreview} 
                    alt="Preview" 
                    className="max-h-48 rounded-lg object-cover border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 h-6 w-6"
                    onClick={removePhoto}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('photo-upload')?.click()}
                  >
                    <Camera className="mr-2 h-4 w-4" />
                    Pilih Foto
                  </Button>
                  <Input
                    id="photo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                  <span className="text-xs text-muted-foreground">
                    Maksimal 5MB, format JPG/PNG
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Batal
              </Button>
              <Button type="submit" disabled={createObservation.isPending}>
                {createObservation.isPending ? "Menyimpan..." : "Simpan Pengamatan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

{/* Filter Tabs */}
<div className="mb-4">
  <Tabs defaultValue="all" onValueChange={setFilterStatus}>
    <TabsList>
      <TabsTrigger value="all">Semua ({list.length})</TabsTrigger>
      <TabsTrigger value="pending" className="text-orange-600">
        ⚠️ Perlu Tindakan ({pendingCount})
      </TabsTrigger>
      <TabsTrigger value="resolved" className="text-green-600">
        ✅ Selesai ({resolvedCount})
      </TabsTrigger>
    </TabsList>
  </Tabs>
</div>

      {/* Observation List */}
      {observations.isLoading ? (
        <Card>
          <CardContent className="py-10">
            <div className="flex flex-col gap-4">
              <div className="h-8 w-3/4"><Skeleton /></div>
              <div className="h-8 w-1/2"><Skeleton /></div>
              <div className="h-8 w-3/4"><Skeleton /></div>
              <div className="h-8 w-full"><Skeleton /></div>
            </div>
          </CardContent>
        </Card>
      ) : observations.isError ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm font-medium text-destructive">Gagal memuat data pengamatan.</p>
            <p className="mt-1 text-xs text-muted-foreground">{String(observations.error)}</p>
          </CardContent>
        </Card>
      ) : filteredList.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <Eye className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {filterStatus === "all" 
                ? "Belum ada pengamatan tercatat." 
                : filterStatus === "pending" 
                  ? "Semua pengamatan sudah selesai ditangani. 🎉"
                  : "Belum ada pengamatan yang selesai."}
            </p>
            <p className="text-xs text-muted-foreground">
              Gunakan tombol Tambah Pengamatan untuk mencatat kondisi tanaman.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredList.map((observation) => {
            const needsAction = observation.health_status !== 'healthy' && !observation.resolution_id;
            const isResolved = observation.resolution_id !== null || observation.health_status === 'healthy';

            return (
              <Card key={observation.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-col gap-2">
                    {/* Header: Nama tanaman + status badges */}
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-sm">
                            {observation.cultivation_units?.name ?? "Unit Budidaya"}
                          </p>
                          <HealthStatusBadge status={observation.health_status} />
                          {observation.severity && (
                            <SeverityBadge severity={observation.severity} />
                          )}
                          <ResolutionStatusBadge 
                            healthStatus={observation.health_status} 
                            resolutionId={observation.resolution_id} 
                          />
                        </div>
                        
                        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <CalendarDays className="h-3 w-3" />
                            {format(new Date(observation.observed_at), "dd MMM yyyy", {
                              locale: id,
                            })}
                          </span>
                          {observation.cultivation_units?.code && (
                            <span className="flex items-center gap-1">
                              <Package className="h-3 w-3" />
                              {observation.cultivation_units.code}
                            </span>
                          )}
                          {observation.profiles?.full_name && (
                            <span className="text-muted-foreground">
                              Oleh: {observation.profiles.full_name}
                            </span>
                          )}
                        </div>
                        
                        {observation.symptom && (
                          <p className="mt-2 text-sm text-muted-foreground">
                            Gejala: {observation.symptom}
                          </p>
                        )}
                        
                        {observation.notes && (
                          <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                            {observation.notes}
                          </p>
                        )}

                        {isResolved && observation.resolution_id && (
                          <p className="mt-1 text-xs text-green-600 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Masalah telah diselesaikan
                          </p>
                        )}
                      </div>
                    </div>

{/* Action Buttons */}
<div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-border">
  {observation.cultivation_unit_id && (
    <Button 
      size="sm" 
      variant="outline"
      onClick={() => handleNavigateToDetail(observation.cultivation_unit_id!, 'info')}
    >
      <Eye className="h-3 w-3 mr-1" />
      Lihat Detail Tanaman
    </Button>
  )}
  
  {/* Tombol "Selesaikan Masalah" hanya muncul jika:
      1. Ada cultivation_unit_id
      2. Status tidak sehat (attention/problem)
      3. Belum ada resolution_id (belum selesai)
  */}
  {observation.cultivation_unit_id && 
   observation.health_status !== 'healthy' && 
   !observation.resolution_id && (
    <Button 
      size="sm"
      variant="default"
      onClick={() => handleNavigateToDetail(observation.cultivation_unit_id!, 'issues')}
      className="gap-1"
    >
      <CheckCircle2 className="h-3 w-3" />
      Selesaikan Masalah
    </Button>
  )}
</div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}