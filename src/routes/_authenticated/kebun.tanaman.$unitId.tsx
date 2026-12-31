import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  CalendarDays, 
  Package, 
  Camera, 
  ClipboardList, 
  Eye, 
  Plus,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Trash2,
  Edit2,
  Save,
  X,
  ChevronDown
} from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { Can } from "@/components/ui/can";
import {
  blockLabel,
  healthLabel,
  unitsQuery,
  profileQuery,
  hasPermission,
  type Role,
} from "@/lib/farm-data";

// =====================================================
// ROUTE DEFINISI
// =====================================================
export const Route = createFileRoute(
  "/_authenticated/kebun/tanaman/$unitId",
)({
  validateSearch: (search) => ({
    tab: search.tab === "issues" ? "issues" : "info",
    action: search.action === "resolve" ? "resolve" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Detail Tanaman — Latar Farm OS" },
      {
        name: "description",
        content: "Detail tanaman individu di kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: TanamanDetailPage,
});

// =====================================================
// TIPE DATA
// =====================================================
interface Observation {
  id: string;
  observed_at: string;
  health_status: string | null;
  symptom: string | null;
  severity: string | null;
  notes: string | null;
  observed_by: string | null;
  profiles: { full_name: string | null } | null;
}

interface Resolution {
  id: string;
  action_taken: string;
  notes: string | null;
  resolved_at: string;
  resolved_by: string | null;
  status_before: string;
  status_after: string;
  profiles: { full_name: string | null } | null;
}

interface Activity {
  id: string;
  activity_date: string;
  notes: string | null;
  status: string;
  activity_types: { name: string } | null;
  profiles: { full_name: string | null } | null;
}

interface Photo {
  id: string;
  file_path: string;
  caption: string | null;
  taken_at: string;
  photo_type: string;
}

// =====================================================
// KOMPONEN BADGE STATUS
// =====================================================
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

  const config = severityMap[severity] || severityMap.medium;

  return (
    <Badge variant="outline" className={`font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}

function DetailItem({ label, value }: { label: string; value: string | React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-0.5 text-sm font-medium">{value}</div>
    </div>
  );
}

// =====================================================
// KOMPONEN UTAMA
// =====================================================
function TanamanDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { unitId } = Route.useParams();
  const search = Route.useSearch();
  const units = useQuery(unitsQuery);
  const { data: profile } = useQuery(profileQuery);

  // State untuk tab aktif
  const [activeTab, setActiveTab] = useState(search.tab || "info");
  const [showResolutionForm, setShowResolutionForm] = useState(false);
  const [resolutionAction, setResolutionAction] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // State untuk edit mode (sederhana)
  const [isEditing, setIsEditing] = useState(false);
  const [editNotes, setEditNotes] = useState("");
  const [editDescription, setEditDescription] = useState("");

// State untuk dialog tambah pengamatan (lokal, tanpa redirect)
const [showObservationDialog, setShowObservationDialog] = useState(false);
const [obsObservedAt, setObsObservedAt] = useState<string>(
  new Date().toISOString().split("T")[0]!
);
const [obsHealthStatus, setObsHealthStatus] = useState("healthy");
const [obsSymptom, setObsSymptom] = useState("");
const [obsSeverity, setObsSeverity] = useState("");
const [obsNotes, setObsNotes] = useState("");

  // Query: Ambil data unit
  const unit = (units.data ?? []).find((u) => u.id === unitId);

  // Query: Pengamatan untuk unit ini
  const observations = useQuery({
    queryKey: ["observations", unitId],
    queryFn: async (): Promise<Observation[]> => {
      const { data, error } = await supabase
        .from("observations")
        .select(`
          id,
          observed_at,
          health_status,
          symptom,
          severity,
          notes,
          observed_by,
          profiles:observed_by(full_name)
        `)
        .eq("cultivation_unit_id", unitId)
        .order("observed_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!unit,
  });

  // Query: Riwayat penyelesaian masalah
  const resolutions = useQuery({
    queryKey: ["problem_resolutions", unitId],
    queryFn: async (): Promise<Resolution[]> => {
      const { data, error } = await supabase
        .from("problem_resolutions")
        .select(`
          id,
          action_taken,
          notes,
          resolved_at,
          resolved_by,
          status_before,
          status_after,
          profiles:resolved_by(full_name)
        `)
        .eq("cultivation_unit_id", unitId)
        .order("resolved_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!unit,
  });

  // Query: Aktivitas untuk unit ini
  const activities = useQuery({
    queryKey: ["activities", unitId],
    queryFn: async (): Promise<Activity[]> => {
      const { data, error } = await supabase
        .from("activities")
        .select(`
          id,
          activity_date,
          notes,
          status,
          activity_types(name),
          profiles:performed_by(full_name)
        `)
        .eq("cultivation_unit_id", unitId)
        .order("activity_date", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!unit,
  });

  // Query: Foto untuk unit ini
  const photos = useQuery({
    queryKey: ["photos", unitId],
    queryFn: async (): Promise<Photo[]> => {
      const { data, error } = await supabase
        .from("photos")
        .select(`
          id,
          file_path,
          caption,
          taken_at,
          photo_type
        `)
        .eq("cultivation_unit_id", unitId)
        .order("taken_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!unit,
  });

  // Skema validasi form pengamatan lokal
  const localObservationSchema = z.object({
    observedAt: z.string().min(1, "Tanggal pengamatan wajib diisi"),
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
      (data) => data.healthStatus === "healthy" || data.severity !== "",
      {
        message: "Tingkat keparahan wajib dipilih jika kondisi tanaman tidak sehat",
        path: ["severity"],
      }
    );

  // Mutation: Selesaikan masalah
  const resolveIssue = useMutation({
    mutationFn: async () => {
      if (!unit) throw new Error("Unit tidak ditemukan");
      if (!resolutionAction.trim()) throw new Error("Tindakan harus diisi");

      const { data: { user } } = await supabase.auth.getUser();
      const statusBefore = unit.health_status;

      const { data: resolutionData, error: resolutionError } = await supabase
        .from("problem_resolutions")
        .insert({
          cultivation_unit_id: unitId,
          action_taken: resolutionAction.trim(),
          notes: resolutionNotes || null,
          resolved_by: user?.id,
          status_before: statusBefore,
          status_after: 'healthy',
        })
        .select()
        .single();

      if (resolutionError) throw resolutionError;

      const { error: updateError } = await supabase
        .from("cultivation_units")
        .update({
          health_status: 'healthy',
          updated_at: new Date().toISOString(),
        })
        .eq('id', unitId);

      if (updateError) throw updateError;

      return resolutionData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["problem_resolutions", unitId] });
      queryClient.invalidateQueries({ queryKey: ["cultivation_units"] });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      queryClient.invalidateQueries({ queryKey: ["observations", unitId] });
      
      setShowResolutionForm(false);
      setResolutionAction("");
      setResolutionNotes("");
      toast.success("Masalah telah diselesaikan! Status tanaman berubah menjadi Sehat.");
    },
    onError: (error) => {
      console.error("Error resolving issue:", error);
      toast.error(`Gagal menyelesaikan masalah: ${error.message}`);
    },
  });

  // Mutation: Buat pengamatan baru untuk unit ini (lokal, tanpa redirect)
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

      const { data: obsData, error: obsError } = await supabase
        .from("observations")
        .insert({
          farm_id: farmData.id,
          observed_at: obsObservedAt,
          cultivation_unit_id: unitId,
          health_status: obsHealthStatus,
          symptom: obsSymptom || null,
          severity: obsSeverity || null,
          notes: obsNotes || null,
          observed_by: user?.id ?? null,
        })
        .select()
        .single();

      if (obsError) throw obsError;

      // Update status kesehatan cultivation_unit sesuai hasil pengamatan
      const { error: updateError } = await supabase
        .from('cultivation_units')
        .update({
          health_status: obsHealthStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', unitId);

      if (updateError) throw updateError;

      return obsData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["observations", unitId] });
      queryClient.invalidateQueries({ queryKey: ["cultivation_units"] });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      setShowObservationDialog(false);
      resetObservationForm();
      toast.success("Pengamatan berhasil disimpan! Status tanaman telah diperbarui.");
    },
    onError: (error) => {
      console.error("Error creating observation:", error);
      toast.error(`Gagal menyimpan pengamatan: ${error.message}`);
    },
  });

  const resetObservationForm = () => {
    setObsObservedAt(new Date().toISOString().split("T")[0]!);
    setObsHealthStatus("healthy");
    setObsSymptom("");
    setObsSeverity("");
    setObsNotes("");
  };

  // Mutation: Hapus tanaman
  const deleteUnit = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('cultivation_units')
        .delete()
        .eq('id', unitId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cultivation_units"] });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      queryClient.invalidateQueries({ queryKey: ["blocks"] });
      toast.success("Tanaman berhasil dihapus!");
      navigate({ to: "/kebun/tanaman" });
    },
    onError: (error) => {
      console.error("Error deleting unit:", error);
      toast.error(`Gagal menghapus: ${error.message}`);
    },
  });

  // Mutation: Update tanaman (sederhana)
  const updateUnit = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('cultivation_units')
        .update({
          notes: editNotes || null,
          description: editDescription || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', unitId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cultivation_units"] });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      toast.success("Data tanaman berhasil diperbarui!");
      setIsEditing(false);
    },
    onError: (error) => {
      console.error("Error updating unit:", error);
      toast.error(`Gagal memperbarui: ${error.message}`);
    },
  });

  // Efek untuk membuka form resolusi jika action=resolve
  useEffect(() => {
    if (search.action === 'resolve' && unit?.health_status !== 'healthy') {
      setShowResolutionForm(true);
    }
  }, [search.action, unit]);

  // Efek untuk set edit data
  useEffect(() => {
    if (unit) {
      setEditNotes(unit.notes || "");
      setEditDescription(unit.description || "");
    }
  }, [unit]);

  // =====================================================
  // RENDER
  // =====================================================
  if (!unit && !units.isLoading) {
    return (
      <AppShell title="Tanaman" subtitle="">
        <div className="space-y-4">
          <Link
            to="/kebun/tanaman"
            search={{ type: "individual" }}
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Tanaman
          </Link>
          <p className="text-sm text-muted-foreground">Tanaman tidak ditemukan.</p>
        </div>
      </AppShell>
    );
  }

  if (!unit) {
    return (
      <AppShell title="Tanaman" subtitle="Memuat data...">
        <p className="text-sm text-muted-foreground">Memuat data tanaman...</p>
      </AppShell>
    );
  }

  const plant = unit.plants;
  const observationList = observations.data ?? [];
  const resolutionList = resolutions.data ?? [];
  const activityList = activities.data ?? [];
  const photoList = photos.data ?? [];

  const latestObservation = observationList.length > 0 ? observationList[0] : null;
  const hasProblem = unit.health_status === 'problem' || unit.health_status === 'attention';

  const getPhotoUrl = (filePath: string) => {
    const { data } = supabase.storage.from('photos').getPublicUrl(filePath);
    return data.publicUrl;
  };

  const plantTypeLabel = unit.unit_type === "individual" ? "Pohon" : "Petak";
  const userRole: Role | null = (profile?.role ?? null) as Role | null;
  const canEdit = hasPermission(userRole, 'unit:edit');
  const canDelete = hasPermission(userRole, 'unit:delete');

  // =====================================================
  // TAB LIST UNTUK MOBILE & DESKTOP
  // =====================================================
  const tabItems = [
    { value: "info", label: "Informasi" },
    { value: "observations", label: `Pengamatan (${observationList.length})` },
    { value: "issues", label: `⚠️ Masalah (${hasProblem ? 1 : 0})` },
    { value: "activities", label: `Aktivitas (${activityList.length})` },
    { value: "photos", label: `Dokumentasi (${photoList.length})` },
  ];

  const getActiveTabLabel = () => {
    const found = tabItems.find(item => item.value === activeTab);
    return found ? found.label : "Informasi";
  };

  return (
    <AppShell title={unit.name || unit.code} subtitle={unit.code}>
      <div className="space-y-4">
        {/* Header with Back button and Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/kebun/tanaman"
            search={{ type: "individual" }}
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">Kembali ke Tanaman</span>
            <span className="sm:hidden">Kembali</span>
          </Link>
          
          <div className="flex gap-2 flex-wrap">
            {canEdit && (
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setIsEditing(!isEditing)}
                className="text-xs px-3"
              >
                {isEditing ? <X className="h-3 w-3 mr-1" /> : <Edit2 className="h-3 w-3 mr-1" />}
                {isEditing ? "Batal" : "Edit"}
              </Button>
            )}
            
            {hasProblem && (
              <Button 
                size="sm" 
                variant="default"
                onClick={() => setShowResolutionForm(true)}
                className="gap-1 text-xs px-3"
              >
                <CheckCircle2 className="h-3 w-3" />
                <span className="hidden sm:inline">Selesaikan Masalah</span>
                <span className="sm:hidden">Selesaikan</span>
              </Button>
            )}
            
            <Can permission="unit:delete" role={userRole}>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDeleteDialogOpen(true)}
                className="text-xs px-3"
              >
                <Trash2 className="h-3 w-3 mr-1" />
                <span className="hidden sm:inline">Hapus</span>
              </Button>
            </Can>
          </div>
        </div>

        {/* Edit Mode */}
        {isEditing && (
          <Card className="border-blue-200 bg-blue-50/30">
            <CardContent className="p-3 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-blue-700">✏️ Edit Catatan</p>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => setIsEditing(false)}
                    className="text-xs"
                  >
                    Batal
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={() => updateUnit.mutate()}
                    disabled={updateUnit.isPending}
                    className="text-xs"
                  >
                    <Save className="h-3 w-3 mr-1" />
                    {updateUnit.isPending ? "Menyimpan..." : "Simpan"}
                  </Button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="edit-desc" className="text-xs">Deskripsi</Label>
                  <Textarea
                    id="edit-desc"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Deskripsi tanaman..."
                    rows={2}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-notes" className="text-xs">Catatan</Label>
                  <Textarea
                    id="edit-notes"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Catatan internal..."
                    rows={2}
                    className="text-sm"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus Tanaman?</AlertDialogTitle>
              <AlertDialogDescription>
                Apakah Anda yakin ingin menghapus <span className="font-semibold">{unit.name || unit.code}</span>?
                Tindakan ini akan menghapus semua data terkait:
                <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                  <li>Data tanaman</li>
                  <li>Riwayat pengamatan</li>
                  <li>Riwayat aktivitas</li>
                  <li>Dokumentasi foto</li>
                </ul>
                <p className="text-destructive font-medium mt-2">
                  Tindakan ini tidak dapat dibatalkan!
                </p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => deleteUnit.mutate()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteUnit.isPending ? "Menghapus..." : "Ya, Hapus"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* =====================================================
            TABS - MOBILE FRIENDLY
            ===================================================== */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Desktop Tabs - Grid */}
          <TabsList className="hidden sm:grid grid-cols-5 w-full">
            {tabItems.map((item) => (
              <TabsTrigger key={item.value} value={item.value} className="text-xs md:text-sm">
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Mobile Tabs - Tanpa cn, tanpa dropdown */}
<div className="sm:hidden">
  <div className="flex overflow-x-auto gap-1 pb-2 scrollbar-hide">
    {tabItems.map((item) => {
      const isActive = activeTab === item.value;
      return (
        <button
          key={item.value}
          onClick={() => setActiveTab(item.value)}
          className={`shrink-0 px-3 py-1.5 text-xs rounded-full border transition-colors whitespace-nowrap ${
            isActive
              ? "bg-green-600 text-white border-green-600"
              : "bg-white text-gray-600 border-gray-200"
          }`}
        >
          {item.label}
        </button>
      );
    })}
  </div>
</div>

          {/* =====================================================
              TAB 1: INFORMASI
              ===================================================== */}
          <TabsContent value="info" className="space-y-4 mt-4">
            <Card>
              <CardContent className="space-y-4 p-3 sm:p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Identitas {plantTypeLabel}</p>
                  <h2 className="mt-1 text-base sm:text-lg font-bold">{unit.name || unit.code}</h2>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <DetailItem label="Kode" value={plant?.plant_code ?? unit.code} />
                  <DetailItem label="Jenis" value={unit.plant_species?.name ?? "—"} />
                  <DetailItem label="Varietas" value={unit.plant_varieties?.name ?? "—"} />
                  <DetailItem
                    label="Blok"
                    value={unit.block ? `${blockLabel(unit.block.name)} (${unit.block.code})` : "—"}
                  />
                  <DetailItem label="Status" value={unit.status} />
                  <DetailItem
                    label="Kesehatan"
                    value={<HealthStatusBadge status={unit.health_status} />}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-4 p-3 sm:p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Pertumbuhan</p>
                  <h2 className="mt-1 font-semibold text-sm sm:text-base">Data Tanaman</h2>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <DetailItem
                    label="Tinggi"
                    value={
                      plant?.height != null
                        ? `${plant.height} ${plant.height_unit ?? "m"}`
                        : "—"
                    }
                  />
                  <DetailItem
                    label="Lingkar Batang"
                    value={
                      plant?.trunk_circumference != null
                        ? `${plant.trunk_circumference} ${plant.trunk_unit ?? "cm"}`
                        : "—"
                    }
                  />
                  <DetailItem label="Status Produktif" value={plant?.productive_status ?? "—"} />
                  <DetailItem
                    label="Tanggal Tanam"
                    value={plant?.planting_date ?? unit.planting_date ?? "—"}
                  />
                  <DetailItem label="Asal" value={plant?.origin ?? "—"} />
                </div>
              </CardContent>
            </Card>

            {(unit.description || unit.notes || plant?.notes) && (
              <Card>
                <CardContent className="space-y-3 p-3 sm:p-4">
                  <p className="text-xs text-muted-foreground">Catatan</p>
                  {unit.description && (
                    <div>
                      <p className="text-xs font-medium">Deskripsi</p>
                      <p className="mt-1 text-sm text-muted-foreground">{unit.description}</p>
                    </div>
                  )}
                  {unit.notes && (
                    <div>
                      <p className="text-xs font-medium">Catatan Unit</p>
                      <p className="mt-1 text-sm text-muted-foreground">{unit.notes}</p>
                    </div>
                  )}
                  {plant?.notes && (
                    <div>
                      <p className="text-xs font-medium">Catatan Tanaman</p>
                      <p className="mt-1 text-sm text-muted-foreground">{plant.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* =====================================================
              TAB 2: PENGAMATAN
              ===================================================== */}
          <TabsContent value="observations" className="space-y-4 mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                {observationList.length === 0 
                  ? "Belum ada pengamatan untuk tanaman ini." 
                  : `${observationList.length} pengamatan tercatat`}
              </p>
              <Can permission="observation:create" role={userRole}>
                <Button size="sm" onClick={() => setShowObservationDialog(true)} className="text-xs">
                  <Plus className="mr-1 h-3 w-3" />
                  Tambah
                </Button>
              </Can>
            </div>

            {observations.isLoading ? (
              <p className="text-sm text-muted-foreground">Memuat pengamatan...</p>
            ) : observationList.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <Eye className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Belum ada pengamatan</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {observationList.map((obs) => (
                  <Card key={obs.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-3 sm:p-4">
                      <Link
                        to="/pengamatan/$observationId"
                        params={{ observationId: obs.id }}
                        className="block"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <HealthStatusBadge status={obs.health_status} />
                              {obs.severity && <SeverityBadge severity={obs.severity} />}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <CalendarDays className="h-3 w-3" />
                                {format(new Date(obs.observed_at), "dd MMM yyyy", { locale: id })}
                              </span>
                              {obs.profiles?.full_name && (
                                <span>Oleh: {obs.profiles.full_name}</span>
                              )}
                            </div>
                            {obs.symptom && (
                              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                                Gejala: {obs.symptom}
                              </p>
                            )}
                            {obs.notes && (
                              <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                                {obs.notes}
                              </p>
                            )}
                          </div>
                          <Badge variant="outline" className="shrink-0 text-xs">
                            Lihat →
                          </Badge>
                        </div>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* =====================================================
              TAB 3: MASALAH & PENYELESAIAN
              ===================================================== */}
          <TabsContent value="issues" className="space-y-4 mt-4">
            {!hasProblem ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-2" />
                  <p className="text-sm font-medium text-green-700">Tanaman dalam kondisi sehat</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Tidak ada masalah yang perlu ditangani.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <Card className={`border-2 ${unit.health_status === 'problem' ? 'border-red-300 bg-red-50/30' : 'border-yellow-300 bg-yellow-50/30'}`}>
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex items-start gap-3">
                      {unit.health_status === 'problem' ? (
                        <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5 shrink-0" />
                      )}
                      <div>
                        <p className={`font-semibold text-sm ${unit.health_status === 'problem' ? 'text-red-700' : 'text-yellow-700'}`}>
                          {unit.health_status === 'problem' ? '⚠️ Bermasalah' : '⚠️ Perhatian'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Tanaman ini memerlukan tindakan. Catat penyelesaian setelah dilakukan.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {latestObservation && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Pengamatan Terakhir</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 p-3 sm:p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <HealthStatusBadge status={latestObservation.health_status} />
                        {latestObservation.severity && (
                          <SeverityBadge severity={latestObservation.severity} />
                        )}
                      </div>
                      {latestObservation.symptom && (
                        <p className="text-sm">
                          <span className="font-medium">Gejala:</span> {latestObservation.symptom}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(latestObservation.observed_at), "dd MMM yyyy HH:mm", { locale: id })}
                      </p>
                      {latestObservation.notes && (
                        <p className="text-sm text-muted-foreground">{latestObservation.notes}</p>
                      )}
                    </CardContent>
                  </Card>
                )}

                {resolutionList.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Riwayat Penyelesaian
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 p-3 sm:p-4">
                      {resolutionList.map((res) => (
                        <div key={res.id} className="border-b border-border last:border-0 pb-3 last:pb-0">
                          <p className="text-sm font-medium">{res.action_taken}</p>
                          {res.notes && (
                            <p className="text-sm text-muted-foreground">{res.notes}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              Sebelum: {res.status_before === 'problem' ? 'Bermasalah' : 'Perhatian'}
                            </Badge>
                            <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                              → Sehat
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Selesai: {format(new Date(res.resolved_at), "dd MMM yyyy HH:mm", { locale: id })}
                            {res.profiles?.full_name && ` oleh ${res.profiles.full_name}`}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                <Button 
                  className="w-full gap-2"
                  onClick={() => setShowResolutionForm(true)}
                  disabled={resolveIssue.isPending}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {resolveIssue.isPending ? "Memproses..." : "Selesaikan Masalah"}
                </Button>
              </div>
            )}
          </TabsContent>

          {/* =====================================================
              TAB 4: AKTIVITAS
              ===================================================== */}
          <TabsContent value="activities" className="space-y-4 mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                {activityList.length === 0 
                  ? "Belum ada aktivitas untuk tanaman ini." 
                  : `${activityList.length} aktivitas tercatat`}
              </p>
              <Button 
                size="sm" 
                onClick={() => navigate({ 
                  to: "/aktivitas", 
                  search: { unitId: unit.id } 
                })}
                className="text-xs"
              >
                <Plus className="mr-1 h-3 w-3" />
                Tambah
              </Button>
            </div>

            {activities.isLoading ? (
              <p className="text-sm text-muted-foreground">Memuat aktivitas...</p>
            ) : activityList.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Belum ada aktivitas</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {activityList.map((act) => (
                  <Card key={act.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-3 sm:p-4">
                      <Link
                        to="/aktivitas/$activityId"
                        params={{ activityId: act.id }}
                        className="block"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm">
                              {act.activity_types?.name ?? "Aktivitas"}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <CalendarDays className="h-3 w-3" />
                                {format(new Date(act.activity_date), "dd MMM yyyy", { locale: id })}
                              </span>
                              {act.profiles?.full_name && (
                                <span>Oleh: {act.profiles.full_name}</span>
                              )}
                            </div>
                            {act.notes && (
                              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                                {act.notes}
                              </p>
                            )}
                          </div>
                          <Badge variant="outline" className="shrink-0 text-xs">
                            Lihat →
                          </Badge>
                        </div>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* =====================================================
              TAB 5: DOKUMENTASI
              ===================================================== */}
          <TabsContent value="photos" className="space-y-4 mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                {photoList.length === 0 
                  ? "Belum ada dokumentasi untuk tanaman ini." 
                  : `${photoList.length} foto tersedia`}
              </p>
              <Button 
                size="sm" 
                onClick={() => navigate({ 
                  to: "/dokumentasi", 
                  search: { unitId: unit.id } 
                })}
                className="text-xs"
              >
                <Plus className="mr-1 h-3 w-3" />
                Tambah
              </Button>
            </div>

            {photos.isLoading ? (
              <p className="text-sm text-muted-foreground">Memuat dokumentasi...</p>
            ) : photoList.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <Camera className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Belum ada dokumentasi</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
                {photoList.map((photo) => (
                  <Link
                    key={photo.id}
                    to="/dokumentasi/$photoId"
                    params={{ photoId: photo.id }}
                    className="block"
                  >
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                      <div className="aspect-square">
                        <img
                          src={getPhotoUrl(photo.file_path)}
                          alt={photo.caption || "Dokumentasi"}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      <CardContent className="p-1.5 sm:p-2">
                        <p className="text-xs line-clamp-1">{photo.caption || "Tanpa keterangan"}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(photo.taken_at), "dd MMM yyyy", { locale: id })}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialog: Form Penyelesaian Masalah */}
      <Dialog open={showResolutionForm} onOpenChange={setShowResolutionForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Selesaikan Masalah
            </DialogTitle>
            <DialogDescription>
              Catat tindakan yang telah dilakukan untuk menyelesaikan masalah pada tanaman ini.
              Status tanaman akan berubah menjadi <span className="font-medium text-green-600">Sehat</span>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => {
            e.preventDefault();
            if (!resolutionAction.trim()) {
              toast.error("Tindakan harus diisi");
              return;
            }
            resolveIssue.mutate();
          }} className="space-y-4">
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm">
                <span className="font-medium">Tanaman:</span> {unit.name || unit.code}
              </p>
              <p className="text-sm">
                <span className="font-medium">Status:</span>{' '}
                <HealthStatusBadge status={unit.health_status} />
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="action" className="font-medium">
                Tindakan yang Dilakukan <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="action"
                placeholder="Contoh: Disemprot fungisida, dipangkas bagian yang terserang, diberikan pupuk..."
                value={resolutionAction}
                onChange={(e) => setResolutionAction(e.target.value)}
                rows={3}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Catatan Tambahan</Label>
              <Textarea
                id="notes"
                placeholder="Catatan tambahan (opsional)..."
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowResolutionForm(false)}
                disabled={resolveIssue.isPending}
              >
                Batal
              </Button>
              <Button type="submit" disabled={resolveIssue.isPending || !resolutionAction.trim()}>
                {resolveIssue.isPending ? "Menyimpan..." : "Tandai Selesai"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Form Tambah Pengamatan (lokal) */}
      <Dialog open={showObservationDialog} onOpenChange={setShowObservationDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Tambah Pengamatan
            </DialogTitle>
            <DialogDescription>
              Catat kondisi tanaman saat pengamatan lapangan untuk{" "}
              <span className="font-medium">{unit.name || unit.code}</span>.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const result = localObservationSchema.safeParse({
                observedAt: obsObservedAt,
                healthStatus: obsHealthStatus,
                symptom: obsSymptom,
                severity: obsSeverity,
                notes: obsNotes,
              });
              if (!result.success) {
                toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
                return;
              }
              createObservation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="obs-observed-at">Tanggal Pengamatan</Label>
              <Input
                id="obs-observed-at"
                type="date"
                value={obsObservedAt}
                onChange={(e) => setObsObservedAt(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="obs-health-status">Kondisi Tanaman</Label>
              <Select
                value={obsHealthStatus}
                onValueChange={setObsHealthStatus}
              >
                <SelectTrigger id="obs-health-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="healthy">✅ Sehat</SelectItem>
                  <SelectItem value="attention">⚠️ Perhatian</SelectItem>
                  <SelectItem value="problem">❌ Bermasalah</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {obsHealthStatus !== "healthy" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="obs-symptom">Gejala</Label>
                  <Textarea
                    id="obs-symptom"
                    value={obsSymptom}
                    onChange={(e) => setObsSymptom(e.target.value)}
                    placeholder="Contoh: daun menguning, bercak pada daun, serangan hama..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="obs-severity">Tingkat Keparahan</Label>
                  <Select value={obsSeverity} onValueChange={setObsSeverity}>
                    <SelectTrigger id="obs-severity">
                      <SelectValue />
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

            <div className="space-y-2">
              <Label htmlFor="obs-notes">Catatan</Label>
              <Textarea
                id="obs-notes"
                value={obsNotes}
                onChange={(e) => setObsNotes(e.target.value)}
                placeholder="Catatan tambahan..."
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowObservationDialog(false)}
                disabled={createObservation.isPending}
              >
                Batal
              </Button>
              <Button type="submit" disabled={createObservation.isPending}>
                {createObservation.isPending ? "Menyimpan..." : "Simpan Pengamatan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}