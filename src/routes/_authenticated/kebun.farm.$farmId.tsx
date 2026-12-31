import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  MapPin,
  Edit2,
  Trash2,
  CalendarDays,
  Package,
  Plus,
} from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Can } from "@/components/ui/can";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { blocksQuery, blockLabel, profileQuery, hasPermission, type Role } from "@/lib/farm-data";

// =====================================================
// ROUTE DEFINISI
// =====================================================
export const Route = createFileRoute("/_authenticated/kebun/farm/$farmId")({
  component: FarmDetailPage,
});

// =====================================================
// VALIDASI SKEMA (Zod) – untuk edit farm
// =====================================================
const farmEditSchema = z.object({
  name: z.string().min(1, "Nama farm wajib diisi"),
  code: z.string().min(1, "Kode farm wajib diisi"),
  description: z.string().optional(),
  location: z.string().optional(),
  latitude: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Latitude harus berupa angka" }
  ),
  longitude: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Longitude harus berupa angka" }
  ),
  totalArea: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Luas total harus berupa angka" }
  ),
  areaUnit: z.enum(["m2", "ha", "acre"]),
  status: z.enum(["active", "inactive"]),
});

// =====================================================
// KOMPONEN UTAMA
// =====================================================
function FarmDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { farmId } = Route.useParams();

  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;
  const mayEditFarm = hasPermission(userRole, 'farm:edit');
  const mayDeleteFarm = hasPermission(userRole, 'farm:delete');

  const [editMode, setEditMode] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editLatitude, setEditLatitude] = useState("");
  const [editLongitude, setEditLongitude] = useState("");
  const [editTotalArea, setEditTotalArea] = useState("");
  const [editAreaUnit, setEditAreaUnit] = useState("m2");
  const [editStatus, setEditStatus] = useState("active");

  // Queries
  const farm = useQuery({
    queryKey: ["farm", farmId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("farms")
        .select("*")
        .eq("id", farmId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!farmId,
  });

  const blocks = useQuery(blocksQuery);
  const farmBlocks = (blocks.data ?? []).filter((b) => b.farm_id === farmId);

  // Mutation: Update farm
  const updateFarm = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("farms")
        .update({
          name: editName.trim(),
          code: editCode.trim().toUpperCase(),
          description: editDescription || null,
          location: editLocation || null,
          latitude: editLatitude ? parseFloat(editLatitude) : null,
          longitude: editLongitude ? parseFloat(editLongitude) : null,
          total_area: editTotalArea ? parseFloat(editTotalArea) : null,
          area_unit: editAreaUnit,
          status: editStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", farmId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farm", farmId] });
      queryClient.invalidateQueries({ queryKey: ["farms"] });
      queryClient.invalidateQueries({ queryKey: ["blocks"] });
      setEditMode(false);
      toast.success("Data farm berhasil diperbarui!");
    },
    onError: (error) => {
      console.error("Error updating farm:", error);
      toast.error(`Gagal memperbarui farm: ${error.message}`);
    },
  });

  // Mutation: Delete farm
  const deleteFarm = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("farms").delete().eq("id", farmId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farms"] });
      queryClient.invalidateQueries({ queryKey: ["blocks"] });
      setDeleteDialogOpen(false);
      toast.success("Farm berhasil dihapus!");
      navigate({ to: "/kebun/farm" });
    },
    onError: (error) => {
      console.error("Error deleting farm:", error);
      toast.error(`Gagal menghapus farm: ${error.message}`);
    },
  });

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = farmEditSchema.safeParse({
      name: editName,
      code: editCode,
      description: editDescription,
      location: editLocation,
      latitude: editLatitude,
      longitude: editLongitude,
      totalArea: editTotalArea,
      areaUnit: editAreaUnit,
      status: editStatus,
    });
    if (!result.success) {
      toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
      return;
    }
    updateFarm.mutate();
  };

  const f = farm.data;

  if (farm.isLoading) {
    return (
      <AppShell title="Detail Farm" subtitle="Memuat...">
        <Card>
          <CardContent className="py-10">
            <div className="flex flex-col gap-4">
              <div className="h-8 w-3/4"><Skeleton /></div>
              <div className="h-8 w-1/2"><Skeleton /></div>
              <div className="h-8 w-3/4"><Skeleton /></div>
            </div>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  if (farm.error || !f) {
    return (
      <AppShell title="Detail Farm" subtitle="Error">
        <div className="space-y-4">
          <Link
            to="/kebun/farm"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Farm
          </Link>
          <p className="text-sm text-destructive">
            {farm.error?.message || "Farm tidak ditemukan"}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={f.name}
      subtitle={`Kode: ${f.code} · ${f.status === "active" ? "Aktif" : "Tidak Aktif"}`}
    >
      <div className="space-y-4">
        {/* Header aksi */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <Link
            to="/kebun/farm"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Farm
          </Link>

          <div className="flex gap-2">
            <Can permission="farm:edit" role={userRole}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditName(f.name);
                  setEditCode(f.code);
                  setEditDescription(f.description ?? "");
                  setEditLocation(f.location ?? "");
                  setEditLatitude(String(f.latitude ?? ""));
                  setEditLongitude(String(f.longitude ?? ""));
                  setEditTotalArea(String(f.total_area ?? ""));
                  setEditAreaUnit(f.area_unit ?? "m2");
                  setEditStatus(f.status);
                  setEditMode(true);
                }}
              >
                <Edit2 className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </Can>
            <Can permission="farm:delete" role={userRole}>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Hapus
              </Button>
            </Can>
          </div>
        </div>

        {/* Info Farm */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Nama Farm</p>
                <p className="font-semibold">{f.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Kode Farm</p>
                <p className="font-semibold">{f.code}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <Badge
                  variant={f.status === "active" ? "default" : "secondary"}
                >
                  {f.status === "active" ? "Aktif" : "Tidak Aktif"}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Luas Total</p>
                <p className="font-semibold">
                  {f.total_area ? `${f.total_area} ${f.area_unit ?? ""}` : "—"}
                </p>
              </div>
              {f.location && (
                <div>
                  <p className="text-xs text-muted-foreground">Lokasi</p>
                  <p className="font-semibold">{f.location}</p>
                </div>
              )}
              {(f.latitude || f.longitude) && (
                <div>
                  <p className="text-xs text-muted-foreground">Koordinat</p>
                  <p className="font-semibold text-sm">
                    {f.latitude}, {f.longitude}
                  </p>
                </div>
              )}
            </div>

            {f.description && (
              <div className="mt-3">
                <p className="text-xs text-muted-foreground">Deskripsi</p>
                <p className="mt-1 text-sm">{f.description}</p>
              </div>
            )}

            <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarDays className="h-3 w-3" />
              <span>Dibuat: {format(new Date(f.created_at), "dd MMM yyyy", { locale: id })}</span>
            </div>
          </CardContent>
        </Card>

        {/* Daftar Blok dalam Farm */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Blok dalam Farm
          </h2>
          {farmBlocks.length > 0 && (
            <span className="text-xs font-medium text-muted-foreground">
              {farmBlocks.length} blok
            </span>
          )}
        </div>

        {blocks.isLoading ? (
          <Card>
            <CardContent className="py-10">
              <div className="flex flex-col gap-4">
                <div className="h-8 w-3/4"><Skeleton /></div>
                <div className="h-8 w-1/2"><Skeleton /></div>
              </div>
            </CardContent>
          </Card>
        ) : farmBlocks.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <Package className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada blok dalam farm ini.
              </p>
              <Button
                size="sm"
                onClick={() => navigate({ to: "/kebun/blok/baru" })}
              >
                <Plus className="mr-1 h-3 w-3" />
                Tambah Blok
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {farmBlocks.map((b) => (
              <Link
                key={b.id}
                to="/kebun/blok/$blockId"
                params={{ blockId: b.id }}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40"
              >
                <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                  {b.code}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{blockLabel(b.name)}</p>
                  <p className="text-xs text-muted-foreground">
                    {b.area ? `${b.area} ${b.area_unit ?? ""}` : "—"} · Status:{" "}
                    {b.status === "active" ? "Aktif" : "Tidak Aktif"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Edit Mode Dialog */}
      {editMode && (
        <Card>
          <CardContent className="p-4">
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">
                    Nama Farm <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit-name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-code">
                    Kode Farm <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit-code"
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-location">Lokasi</Label>
                  <Input
                    id="edit-location"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-status">Status</Label>
                  <Select value={editStatus} onValueChange={setEditStatus}>
                    <SelectTrigger id="edit-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Aktif</SelectItem>
                      <SelectItem value="inactive">Tidak Aktif</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-lat">Latitude</Label>
                  <Input
                    id="edit-lat"
                    type="number"
                    step="0.000001"
                    value={editLatitude}
                    onChange={(e) => setEditLatitude(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-lon">Longitude</Label>
                  <Input
                    id="edit-lon"
                    type="number"
                    step="0.000001"
                    value={editLongitude}
                    onChange={(e) => setEditLongitude(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-area">Luas Total</Label>
                  <div className="flex flex-col sm:flex-row gap-2 items-end sm:items-start">
                    <Input
                      id="edit-area"
                      type="number"
                      step="0.01"
                      value={editTotalArea}
                      onChange={(e) => setEditTotalArea(e.target.value)}
                      className="flex-1 min-w-0"
                    />
                    <Select value={editAreaUnit} onValueChange={setEditAreaUnit} className="w-full sm:w-auto">
                      <SelectTrigger id="edit-area-unit" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="m2">m²</SelectItem>
                        <SelectItem value="ha">Ha</SelectItem>
                        <SelectItem value="acre">Acre</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-desc">Deskripsi</Label>
                  <Textarea
                    id="edit-desc"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    rows={2}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditMode(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={updateFarm.isPending}>
                  {updateFarm.isPending ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Farm</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus farm "{f.name}"? Semua blok dan
              data terkait juga akan terhapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteFarm.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteFarm.isPending ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
