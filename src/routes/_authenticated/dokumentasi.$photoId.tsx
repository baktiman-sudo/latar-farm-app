import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, MapPin, Package, Tag, Download, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/ui/can";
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
import { blockLabel, profileQuery, hasPermission, type Role } from "@/lib/farm-data";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/dokumentasi/$photoId")({
  head: () => ({
    meta: [
      { title: "Detail Dokumentasi — Latar Farm OS" },
      {
        name: "description",
        content: "Detail dokumentasi foto kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: DokumentasiDetailPage,
});

// Photo types
const photoTypes = [
  { id: "general", name: "Umum" },
  { id: "plant", name: "Tanaman" },
  { id: "activity", name: "Aktivitas" },
  { id: "observation", name: "Pengamatan" },
  { id: "infrastructure", name: "Infrastruktur" },
];

function getPhotoTypeLabel(type: string) {
  const found = photoTypes.find(t => t.id === type);
  return found?.name || type;
}

function DokumentasiDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { photoId } = Route.useParams();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  const { data: photo, isLoading, error } = useQuery({
    queryKey: ["photo", photoId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("photos")
        .select(`
          *,
          blocks(id, code, name),
          cultivation_units(
            id,
            code,
            name,
            unit_type,
            plant_species(name),
            blocks(id, code, name)
          )
        `)
        .eq("id", photoId)
        .single();

      if (error) throw error;
      return data;
    },
  });

  const deletePhoto = useMutation({
    mutationFn: async () => {
      if (!photo) return;

      // 1. Delete from storage
      if (photo.url) {
        const filePath = photo.url.split('/').pop();
        if (filePath) {
          const { error: storageError } = await supabase.storage
            .from('photos')
            .remove([`dokumentasi/${filePath}`]);
          
          if (storageError) console.error("Storage delete error:", storageError);
        }
      }

      // 2. Delete from database
      const { error: deleteError } = await supabase
        .from("photos")
        .delete()
        .eq("id", photoId);

      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
      navigate({ to: "/dokumentasi" });
    },
    onError: (error) => {
      console.error("Error deleting photo:", error);
      toast.error("Gagal menghapus foto. Silakan coba lagi.");
    },
  });

  const handleDownload = () => {
    if (photo?.url) {
      window.open(photo.url, '_blank');
    }
  };

  if (isLoading) {
    return (
      <AppShell title="Detail Dokumentasi" subtitle="Memuat...">
        <p className="text-sm text-muted-foreground">Memuat detail foto...</p>
      </AppShell>
    );
  }

  if (error || !photo) {
    return (
      <AppShell title="Detail Dokumentasi" subtitle="Error">
        <div className="space-y-4">
          <Link
            to="/dokumentasi"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dokumentasi
          </Link>
          <p className="text-sm text-destructive">
            {error?.message || "Foto tidak ditemukan"}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={photo.caption || "Dokumentasi"}
      subtitle={format(new Date(photo.taken_at), "dd MMMM yyyy", { locale: id })}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <Link
            to="/dokumentasi"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dokumentasi
          </Link>
          
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            <Can permission="documentation:delete" role={userRole}>
              <Button variant="destructive" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Hapus
              </Button>
            </Can>
          </div>
        </div>

        {/* Photo */}
        <Card>
          <CardContent className="p-0">
            <img
              src={photo.url}
              alt={photo.caption || "Dokumentasi"}
              className="w-full max-h-[70vh] object-contain rounded-lg"
            />
          </CardContent>
        </Card>

        {/* Info */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <CalendarDays className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Tanggal</p>
                <p className="text-sm font-medium">
                  {format(new Date(photo.taken_at), "dd MMMM yyyy", { locale: id })}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Tag className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Kategori</p>
                <Badge variant="outline" className="mt-1">
                  {getPhotoTypeLabel(photo.photo_type)}
                </Badge>
              </div>
            </div>

            {photo.blocks && (
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Blok</p>
                  <p className="text-sm font-medium">
                    {blockLabel(photo.blocks.name)} ({photo.blocks.code})
                  </p>
                </div>
              </div>
            )}

            {photo.cultivation_units && (
              <div className="flex items-start gap-3">
                <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Tanaman/Petak</p>
                  <p className="text-sm font-medium">
                    {photo.cultivation_units.code} -{" "}
                    {photo.cultivation_units.plant_species?.name ?? "Tanaman"}
                    {photo.cultivation_units.unit_type === "crop_plot" && " (Petak)"}
                  </p>
                </div>
              </div>
            )}

            {photo.caption && (
              <div className="flex items-start gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Keterangan</p>
                  <p className="text-sm mt-1">{photo.caption}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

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
              onClick={() => deletePhoto.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletePhoto.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}