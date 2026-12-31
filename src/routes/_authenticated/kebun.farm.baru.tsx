import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Save, MapPin } from "lucide-react";

import { AppShell } from "@/components/farm/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery, isOwner } from "@/lib/farm-data";

// =====================================================
// ROUTE DEFINISI
// =====================================================
export const Route = createFileRoute("/_authenticated/kebun/farm/baru")({
  component: TambahFarmPage,
});

// =====================================================
// VALIDASI SKEMA (Zod)
// =====================================================
const farmFormSchema = z.object({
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
function TambahFarmPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery(profileQuery);
  const userRole = profile?.role;
  const userIsOwner = isOwner(userRole);

  if (!userIsOwner) {
    return (
      <AppShell title="Tambah Farm" subtitle="Akses dibatasi">
        <Card>
          <CardContent className="py-12 text-center">
            <Badge variant="destructive" className="mb-3">
              Akses Dibatasi
            </Badge>
            <h3 className="font-semibold mb-2">Hanya Pemilik yang dapat menambah farm</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Fitur ini hanya dapat diakses oleh pengguna dengan peran Pemilik (Owner).
            </p>
            <Button onClick={() => navigate({ to: "/kebun/farm" })}>
              Kembali ke Daftar Farm
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  // State form
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [totalArea, setTotalArea] = useState("");
  const [areaUnit, setAreaUnit] = useState("m2");
  const [status, setStatus] = useState("active");

  // Mutation: Simpan farm
  const createFarm = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Nama farm wajib diisi");
      if (!code.trim()) throw new Error("Kode farm wajib diisi");

      const { data: farmData, error: farmError } = await supabase
        .from("farms")
        .insert({
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description || null,
          location: location || null,
          latitude: latitude ? parseFloat(latitude) : null,
          longitude: longitude ? parseFloat(longitude) : null,
          total_area: totalArea ? parseFloat(totalArea) : null,
          area_unit: areaUnit,
          status: status,
        })
        .select()
        .single();

      if (farmError) throw farmError;

      return farmData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farms"] });
      toast.success("Farm berhasil ditambahkan!");
      navigate({ to: "/kebun/farm" });
    },
    onError: (error) => {
      console.error("Error creating farm:", error);
      toast.error(`Gagal menambahkan farm: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = farmFormSchema.safeParse({
      name,
      code,
      description,
      location,
      latitude,
      longitude,
      totalArea,
      areaUnit,
      status,
    });
    if (!result.success) {
      toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
      return;
    }
    createFarm.mutate();
  };

  return (
    <AppShell title="Tambah Farm" subtitle="Tambah farm baru">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ to: "/kebun/farm" })}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Farm
          </Button>

          <Badge variant="outline" className="gap-1">
            <MapPin className="h-3 w-3" />
            Farm Baru
          </Badge>
        </div>

        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* INFORMASI DASAR */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    Nama Farm <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Latar Duren Songgon"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="code">
                    Kode Farm <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Contoh: LDS001"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Lokasi</Label>
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Contoh: Duren Songgon"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Aktif</SelectItem>
                      <SelectItem value="inactive">Tidak Aktif</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* DESKRIPSI */}
              <div className="space-y-2">
                <Label htmlFor="description">Deskripsi</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Deskripsi singkat tentang farm..."
                  rows={2}
                />
              </div>

              {/* KOORDINAT DAN LUAS */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                <div className="space-y-2">
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="0.000001"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="Contoh: -7.123456"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="0.000001"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="Contoh: 110.123456"
                  />
                </div>

                {/* Luas dan satuan ditumpuk vertikal di mobile */}
                <div className="space-y-2">
                  <Label htmlFor="total-area">Luas Total</Label>
                  <div className="flex flex-col sm:flex-row gap-2 items-end sm:items-start">
                    <Input
                      id="total-area"
                      type="number"
                      step="0.01"
                      value={totalArea}
                      onChange={(e) => setTotalArea(e.target.value)}
                      placeholder="Contoh: 50000"
                      className="flex-1 min-w-[150px]"
                    />
                    <Select
                      value={areaUnit}
                      onValueChange={setAreaUnit}
                      className="w-auto min-w-[100px] sm:w-[120px] flex-shrink-0"
                    >
                      <SelectTrigger id="area-unit" className="w-full">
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
              </div>

              {/* TOMBOL */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate({ to: "/kebun/farm" })}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={createFarm.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {createFarm.isPending ? "Menyimpan..." : "Simpan Farm"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
