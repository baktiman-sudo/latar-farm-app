import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  ClipboardList,
  Plus,
  X,
  CalendarDays,
  Package,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle
} from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Can } from "@/components/ui/can";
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
import { supabase } from "@/integrations/supabase/client";
import { blocksQuery, unitsQuery, activitiesQuery, blockLabel, profileQuery, hasPermission, type Role } from "@/lib/farm-data";

// =====================================================
// VALIDASI SKEMA (Zod)
// =====================================================
const activityFormSchema = z.object({
  activityDate: z.string().min(1, "Tanggal aktivitas wajib diisi"),
  activityTypeId: z.string().min(1, "Pilih jenis aktivitas terlebih dahulu"),
  blockId: z.string().optional(),
  unitId: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["planned", "in_progress", "completed", "cancelled"]),
});

export const Route = createFileRoute("/_authenticated/aktivitas")({
  head: () => ({
    meta: [
      { title: "Aktivitas — Latar Farm OS" },
      {
        name: "description",
        content: "Riwayat pekerjaan yang sudah dilakukan di kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: AktivitasPage,
});

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
    planned: { 
      label: "Direncanakan", 
      icon: <Clock className="h-3 w-3" />,
      className: "bg-blue-50 text-blue-700 border-blue-200"
    },
    in_progress: { 
      label: "Sedang Berjalan", 
      icon: <AlertCircle className="h-3 w-3" />,
      className: "bg-yellow-50 text-yellow-700 border-yellow-200"
    },
    completed: { 
      label: "Selesai", 
      icon: <CheckCircle2 className="h-3 w-3" />,
      className: "bg-green-50 text-green-700 border-green-200"
    },
    cancelled: { 
      label: "Dibatalkan", 
      icon: <XCircle className="h-3 w-3" />,
      className: "bg-red-50 text-red-700 border-red-200"
    },
  };

  const config = statusMap[status] || statusMap.planned;

  return (
    <Badge variant="outline" className={`flex items-center gap-1 font-medium ${config.className}`}>
      {config.icon}
      {config.label}
    </Badge>
  );
}

function AktivitasPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);

  // Queries
  const activities = useQuery(activitiesQuery);
  const blocks = useQuery(blocksQuery);
  const units = useQuery(unitsQuery);
  const { data: profile } = useQuery(profileQuery);

  const userRole: Role | null = (profile?.role ?? null) as Role | null;
  const mayCreateActivity = hasPermission(userRole, 'activity:create');

  // Form state
  const [activityDate, setActivityDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [activityTypeId, setActivityTypeId] = useState("");
  const [blockId, setBlockId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [materials, setMaterials] = useState<{ name: string; quantity: string; unit: string }[]>(
    [{ name: "", quantity: "", unit: "" }]
  );
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("planned");

  // Filter units by selected block
  const filteredUnits = units.data?.filter((u) => u.block_id === blockId) ?? [];

  // Activity types (static for MVP)
  const activityTypes = [
    { id: "69d4f3b2-cf72-42ed-bfc2-10aa5050893f", name: "Penyiraman" },
    { id: "6ac3d413-19f8-4adb-b82b-ae8b0dd6cda4", name: "Pemupukan" },
    { id: "182cfad3-10c6-42d5-a142-872558bb3540", name: "Pemangkasan" },
    { id: "9a91de94-ff51-40d7-8cdb-9ee3c8d2e423", name: "Penyiangan" },
    { id: "25ad19e3-c2e3-4b77-9bd8-a990ea233f4f", name: "Pengendalian Hama" },
    { id: "04c2dee1-813b-49ca-a9ef-830034f43fe9", name: "Pengendalian Penyakit" },
    { id: "02fb536f-42a9-4cae-9aa0-d8675fe92b3d", name: "Penanaman" },
    { id: "ae84ff6b-136c-4038-a4ab-36930de3da53", name: "Pengamatan" },
    { id: "84606625-3a6d-4be1-9c80-2d6e79971361", name: "Pengamatan Bunga" },
    { id: "84427922-d151-4434-80ca-95028c1bc89c", name: "Pengamatan Buah" },
    { id: "0c1af977-dea6-4773-951b-2c1423e2ac70", name: "Panen" },
    { id: "b86e638c-53c9-43fe-9537-df9548eff940", name: "Dokumentasi" },
    { id: "d8a3154c-6a26-47db-b230-73693c9e9458", name: "Lainnya" },
  ];

  // Mutation: Create activity
  const createActivity = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data: farmData, error: farmError } = await supabase
        .from('farms')
        .select('id')
        .limit(1)
        .single();

      if (farmError) throw farmError;
      if (!farmData) throw new Error('Tidak ada data farm');

      if (!activityDate) {
        throw new Error('Tanggal aktivitas harus diisi');
      }

      const { data: activityData, error: activityError } = await supabase
        .from("activities")
        .insert({
          farm_id: farmData.id,
          activity_date: activityDate,
          activity_type_id: activityTypeId,
          block_id: blockId || null,
          cultivation_unit_id: unitId || null,
          notes: notes || null,
          status: status,
          performed_by: user?.id,
        })
        .select()
        .single();

      if (activityError) throw activityError;

      const validMaterials = materials.filter(
        (m) => m.name.trim() !== "" && m.quantity.trim() !== ""
      );

      if (validMaterials.length > 0 && activityData) {
        const inputs = validMaterials.map((m) => ({
          activity_id: activityData.id,
          material_name: m.name.trim(),
          quantity: parseFloat(m.quantity) || 0,
          unit: m.unit.trim() || "unit",
        }));

        const { error: inputsError } = await supabase
          .from("activity_inputs")
          .insert(inputs);

        if (inputsError) throw inputsError;
      }

      return activityData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      setShowForm(false);
      resetForm();
      toast.success("Aktivitas berhasil disimpan!");
    },
    onError: (error) => {
      console.error("Error creating activity:", error);
      toast.error(`Gagal menyimpan aktivitas: ${error.message}`);
    },
  });

  const resetForm = () => {
    setActivityDate(new Date().toISOString().split("T")[0]);
    setActivityTypeId("");
    setBlockId("");
    setUnitId("");
    setMaterials([{ name: "", quantity: "", unit: "" }]);
    setNotes("");
    setStatus("planned");
  };

  const addMaterial = () => {
    setMaterials([...materials, { name: "", quantity: "", unit: "" }]);
  };

  const removeMaterial = (index: number) => {
    if (materials.length === 1) return;
    setMaterials(materials.filter((_, i) => i !== index));
  };

  const updateMaterial = (
    index: number,
    field: keyof typeof materials[0],
    value: string
  ) => {
    const updated = [...materials];
    updated[index][field] = value;
    setMaterials(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = activityFormSchema.safeParse({
      activityDate,
      activityTypeId,
      blockId,
      unitId,
      notes,
      status,
    });
    if (!result.success) {
      toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
      return;
    }
    createActivity.mutate();
  };

  const list = activities.data ?? [];

  return (
    <AppShell title="Aktivitas" subtitle="Riwayat pekerjaan yang sudah dilakukan">
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold">Riwayat Aktivitas</h2>
          <p className="text-xs text-muted-foreground">
            Catatan pekerjaan yang sudah dilakukan di kebun
          </p>
        </div>

        <Can permission="activity:create" role={userRole}>
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Aktivitas
          </Button>
        </Can>
      </div>

      {/* Form Dialog - hanya muncul jika bisa create */}
      {mayCreateActivity && (
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
            <DialogHeader>
              <DialogTitle>Tambah Aktivitas</DialogTitle>
              <DialogDescription>
                Catat pekerjaan yang sudah dilakukan di kebun.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="activity-date">Tanggal</Label>
                <Input
                  id="activity-date"
                  type="date"
                  value={activityDate}
                  onChange={(e) => setActivityDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="activity-type">Jenis Aktivitas</Label>
                <Select value={activityTypeId} onValueChange={setActivityTypeId} required>
                  <SelectTrigger id="activity-type">
                    <SelectValue placeholder="Pilih jenis aktivitas" />
                  </SelectTrigger>
                  <SelectContent>
                    {activityTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id}>
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="block">Blok (Opsional)</Label>
                <Select value={blockId} onValueChange={(value) => {
                  setBlockId(value);
                  setUnitId("");
                }}>
                  <SelectTrigger id="block">
                    <SelectValue placeholder="Pilih blok" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Tanpa Blok</SelectItem>
                    {blocks.data?.map((block) => (
                      <SelectItem key={block.id} value={block.id}>
                        {blockLabel(block.name)} ({block.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {blockId && (
                <div className="space-y-2">
                  <Label htmlFor="unit">Tanaman/Petak (Opsional)</Label>
                  <Select value={unitId} onValueChange={setUnitId}>
                    <SelectTrigger id="unit">
                      <SelectValue placeholder="Pilih tanaman/petak" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Tanpa Tanaman</SelectItem>
                      {filteredUnits.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>
                          {unit.code} - {unit.plant_species?.name ?? "Tanaman"}
                          {unit.unit_type === "crop_plot" && ` (Petak)`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>Material/Input yang Digunakan</Label>
                {materials.map((material, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder="Nama material"
                      value={material.name}
                      onChange={(e) => updateMaterial(index, "name", e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      placeholder="Jumlah"
                      type="number"
                      step="0.01"
                      value={material.quantity}
                      onChange={(e) => updateMaterial(index, "quantity", e.target.value)}
                      className="w-24"
                    />
                    <Input
                      placeholder="Unit"
                      value={material.unit}
                      onChange={(e) => updateMaterial(index, "unit", e.target.value)}
                      className="w-20"
                    />
                    {materials.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeMaterial(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMaterial}
                  className="mt-2"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah Material
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Catatan</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Pemupukan durian Blok A menggunakan..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planned">Direncanakan</SelectItem>
                    <SelectItem value="in_progress">Sedang Berjalan</SelectItem>
                    <SelectItem value="completed">Selesai</SelectItem>
                    <SelectItem value="cancelled">Dibatalkan</SelectItem>
                  </SelectContent>
                </Select>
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
                <Button type="submit" disabled={createActivity.isPending}>
                  {createActivity.isPending ? "Menyimpan..." : "Simpan Aktivitas"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Activity List */}
      {activities.isLoading ? (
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
      ) : activities.isError ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm font-medium text-destructive">Gagal memuat aktivitas.</p>
            <p className="mt-1 text-xs text-muted-foreground">{String(activities.error)}</p>
          </CardContent>
        </Card>
      ) : list.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <ClipboardList className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
            <p className="text-xs text-muted-foreground">
              {mayCreateActivity
                ? "Gunakan tombol Tambah Aktivitas untuk mencatat pekerjaan."
                : "Hubungi manajer untuk menambahkan aktivitas."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((activity) => (
            <Card key={activity.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <Link
                  to="/aktivitas/$activityId"
                  params={{ activityId: activity.id }}
                  className="block"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">
                          {activity.activity_types?.name ?? "Aktivitas"}
                        </p>
                        <StatusBadge status={activity.status} />
                      </div>
                      
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          {format(new Date(activity.activity_date), "dd MMM yyyy", {
                            locale: id,
                          })}
                        </span>
                        {activity.cultivation_units?.code && (
                          <span className="flex items-center gap-1">
                            <Package className="h-3 w-3" />
                            {activity.cultivation_units.code}
                          </span>
                        )}
                        {activity.profiles?.full_name && (
                          <span className="text-muted-foreground">
                            Oleh: {activity.profiles.full_name}
                          </span>
                        )}
                      </div>
                      
                      {activity.notes && (
                        <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                          {activity.notes}
                        </p>
                      )}
                    </div>
                    
                    <div className="shrink-0">
                      <Badge variant="outline" className="text-xs">
                        Lihat →
                      </Badge>
                    </div>
                  </div>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}