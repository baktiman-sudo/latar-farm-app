import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  Camera,
  Plus,
  X,
  CalendarDays,
  MapPin,
  Package,
  Image as ImageIcon,
  Trash2,
  ExternalLink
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
import { supabase } from "@/integrations/supabase/client";
import { blocksQuery, unitsQuery, blockLabel, profileQuery, hasPermission, type Role } from "@/lib/farm-data";

// =====================================================
// VALIDASI SKEMA (Zod)
// =====================================================
const photoFormSchema = z.object({
  takenAt: z.string().min(1, "Tanggal & waktu wajib diisi"),
  caption: z.string().optional(),
  blockId: z.string().optional(),
  cultivationUnitId: z.string().optional(),
});

// Define photo type - sesuaikan dengan struktur database
interface Photo {
  id: string;
  file_path: string;
  caption: string | null;
  taken_at: string;
  block_id: string | null;
  cultivation_unit_id: string | null;
  activity_id: string | null;
  observation_id: string | null;
  task_id: string | null;
  uploaded_by: string | null;
  blocks?: { id: string; code: string; name: string } | null;
  cultivation_units?: { id: string; code: string; name: string; plant_species: { name: string } } | null;
  created_at: string;
}

export const Route = createFileRoute("/_authenticated/dokumentasi")({
  head: () => ({
    meta: [
      { title: "Dokumentasi — Latar Farm OS" },
      { name: "description", content: "Galeri dokumentasi foto kebun Latar Duren Songgon." },
    ],
  }),
  component: DokumentasiPage,
});

// Photos query
const photosQuery = {
  queryKey: ["photos"],
  queryFn: async (): Promise<Photo[]> => {
    const { data, error } = await supabase
      .from("photos")
      .select(`
        *,
        blocks(id, code, name),
        cultivation_units(
          id,
          code,
          name,
          plant_species(name)
        )
      `)
      .order("taken_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },
};

// Helper untuk mendapatkan URL publik dari Supabase Storage (HANYA SATU!)
function getPhotoUrl(filePath: string) {
  const { data } = supabase.storage.from('photos').getPublicUrl(filePath);
  return data.publicUrl;
}

function DokumentasiPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  // Queries
  const photos = useQuery(photosQuery);
  const blocks = useQuery(blocksQuery);
  const units = useQuery(unitsQuery);
  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;
  const mayCreateDocumentation = hasPermission(userRole, 'documentation:create');
  const mayDeleteDocumentation = hasPermission(userRole, 'documentation:delete');

  // Form state
  const [takenAt, setTakenAt] = useState(
    new Date().toISOString()
  );
  const [caption, setCaption] = useState("");
  const [blockId, setBlockId] = useState("");
  const [cultivationUnitId, setCultivationUnitId] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Filter units by selected block
  const filteredUnits = units.data?.filter((u) => u.block_id === blockId) ?? [];

  // Mutation: Upload photo
  const uploadPhoto = useMutation({
    mutationFn: async () => {
      if (!photoFile) throw new Error("Pilih foto terlebih dahulu");

      // 1. Get current user
      const { data: { user } } = await supabase.auth.getUser();

      // 2. Upload file to storage
      const fileExt = photoFile.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `dokumentasi/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('photos')
        .upload(filePath, photoFile);

      if (uploadError) throw uploadError;

      // 3. Insert photo record - menggunakan file_path, bukan url!
      const { data: photoData, error: photoError } = await supabase
        .from('photos')
        .insert({
          file_path: filePath,
          caption: caption || null,
          taken_at: takenAt,
          block_id: blockId || null,
          cultivation_unit_id: cultivationUnitId || null,
          uploaded_by: user?.id,
        })
        .select()
        .single();

      if (photoError) throw photoError;

      return photoData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
      setShowForm(false);
      resetForm();
      toast.success("Foto berhasil diupload!");
    },
    onError: (error) => {
      console.error("Error uploading photo:", error);
      toast.error(`Gagal mengupload foto: ${error.message}`);
    },
  });

  // Mutation: Delete photo
  const deletePhoto = useMutation({
    mutationFn: async (photoId: string) => {
      // 1. Get photo data
      const { data: photo, error: fetchError } = await supabase
        .from("photos")
        .select("file_path")
        .eq("id", photoId)
        .single();

      if (fetchError) throw fetchError;

      // 2. Delete from storage
      if (photo?.file_path) {
        const { error: storageError } = await supabase.storage
          .from('photos')
          .remove([photo.file_path]);
        
        if (storageError) console.error("Storage delete error:", storageError);
      }

      // 3. Delete from database
      const { error: deleteError } = await supabase
        .from("photos")
        .delete()
        .eq("id", photoId);

      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
      setDeleteDialogOpen(false);
      setSelectedPhotoId(null);
      toast.success("Foto berhasil dihapus!");
    },
    onError: (error) => {
      console.error("Error deleting photo:", error);
      toast.error(`Gagal menghapus foto: ${error.message}`);
    },
  });

  const resetForm = () => {
    setTakenAt(new Date().toISOString());
    setCaption("");
    setBlockId("");
    setCultivationUnitId("");
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validasi ukuran file maksimal 5MB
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
    if (!photoFile) {
      toast.error("Pilih foto terlebih dahulu");
      return;
    }
    const result = photoFormSchema.safeParse({
      takenAt,
      caption,
      blockId,
      cultivationUnitId,
    });
    if (!result.success) {
      toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
      return;
    }
    uploadPhoto.mutate();
  };

  const handleDeleteClick = (photoId: string) => {
    setSelectedPhotoId(photoId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (selectedPhotoId) {
      deletePhoto.mutate(selectedPhotoId);
    }
  };

  const list = photos.data ?? [];

  return (
    <AppShell title="Dokumentasi" subtitle="Galeri dokumentasi foto kebun">
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold">Galeri Foto</h2>
          <p className="text-xs text-muted-foreground">
            Arsip foto kegiatan dan kondisi kebun
          </p>
        </div>

        <Can permission="documentation:create" role={userRole}>
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Upload Foto
          </Button>
        </Can>
      </div>

      {/* Form Dialog */}
      <Can permission="documentation:create" role={userRole}>
        <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Foto</DialogTitle>
            <DialogDescription>
              Tambahkan dokumentasi foto ke galeri kebun.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Photo Upload */}
            <div className="space-y-2">
              <Label>Foto</Label>
              {photoPreview ? (
                <div className="relative">
                  <img 
                    src={photoPreview} 
                    alt="Preview" 
                    className="max-h-64 w-full rounded-lg object-cover border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 h-8 w-8"
                    onClick={removePhoto}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div 
                  className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer"
                  onClick={() => document.getElementById('photo-upload')?.click()}
                >
                  <Camera className="h-12 w-12 mx-auto text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium">Klik untuk pilih foto</p>
                  <p className="text-xs text-muted-foreground">
                    JPG, PNG, WEBP (maks. 5MB)
                  </p>
                  <Input
                    id="photo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                    required
                  />
                </div>
              )}
            </div>

            {/* Tanggal - timestamp with timezone */}
            <div className="space-y-2">
              <Label htmlFor="taken-at">Tanggal & Waktu</Label>
              <Input
                id="taken-at"
                type="datetime-local"
                value={takenAt.slice(0, 16)}
                onChange={(e) => setTakenAt(new Date(e.target.value).toISOString())}
                required
              />
            </div>

            {/* Caption */}
            <div className="space-y-2">
              <Label htmlFor="caption">Keterangan</Label>
              <Textarea
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Contoh: Kondisi durian Blok A setelah pemupukan"
                rows={2}
              />
            </div>

            {/* Blok */}
            <div className="space-y-2">
              <Label htmlFor="block">Blok (Opsional)</Label>
              <Select value={blockId} onValueChange={(value) => {
                setBlockId(value);
                setCultivationUnitId("");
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

            {/* Tanaman/Petak */}
            {blockId && (
              <div className="space-y-2">
                <Label htmlFor="unit">Tanaman/Petak (Opsional)</Label>
                <Select value={cultivationUnitId} onValueChange={setCultivationUnitId}>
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
              <Button type="submit" disabled={uploadPhoto.isPending}>
                {uploadPhoto.isPending ? "Mengupload..." : "Upload Foto"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      </Can>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Foto</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus foto ini? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletePhoto.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Photo Grid */}
      {photos.isLoading ? (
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
      ) : photos.isError ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm font-medium text-destructive">Gagal memuat galeri foto.</p>
            <p className="mt-1 text-xs text-muted-foreground">{String(photos.error)}</p>
          </CardContent>
        </Card>
      ) : list.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <ImageIcon className="h-12 w-12 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Belum ada dokumentasi foto.</p>
            <p className="text-xs text-muted-foreground">
              Gunakan tombol Upload Foto untuk menambahkan dokumentasi.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {list.map((photo) => (
            <Card key={photo.id} className="overflow-hidden hover:shadow-lg transition-shadow group">
              <Link
                to="/dokumentasi/$photoId"
                params={{ photoId: photo.id }}
                className="block"
              >
                <div className="relative aspect-square">
                  <img
                    src={getPhotoUrl(photo.file_path)}
                    alt={photo.caption || "Dokumentasi"}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button variant="secondary" size="sm" className="gap-2">
                      <ExternalLink className="h-4 w-4" />
                      Lihat Detail
                    </Button>
                  </div>
                </div>
              </Link>
              <CardContent className="p-3 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium line-clamp-1 flex-1">
                    {photo.caption || "Tanpa keterangan"}
                  </p>
                  {mayDeleteDocumentation && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-destructive"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDeleteClick(photo.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" />
                    {photo.taken_at ? format(new Date(photo.taken_at), "dd MMM yyyy HH:mm", { locale: id }) : "-"}
                  </span>
                  <Badge variant="outline" className="text-xs">
                    Foto
                  </Badge>
                </div>
                {photo.cultivation_units && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Package className="h-3 w-3" />
                    {photo.cultivation_units.code}
                  </p>
                )}
                {photo.blocks && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {blockLabel(photo.blocks.name)}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}