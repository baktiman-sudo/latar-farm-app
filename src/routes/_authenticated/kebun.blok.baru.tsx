import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Save, MapPin } from "lucide-react";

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
import { supabase } from "@/integrations/supabase/client";
import { blocksQuery, profileQuery, hasPermission, type Role } from "@/lib/farm-data";

// =====================================================
// QUERY: Semua farm (untuk dipilih sebagai parent blok)
// =====================================================
const farmsQuery = {
  queryKey: ["farms"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("farms")
      .select("id,name,code,location")
      .order("created_at");
    if (error) throw error;
    return data || [];
  },
  staleTime: 5 * 60 * 1000,
};

// =====================================================
// ROUTE DEFINISI
// =====================================================
export const Route = createFileRoute("/_authenticated/kebun/blok/baru")({
  component: TambahBlokPage,
});

// =====================================================
// VALIDASI SKEMA (Zod)
// =====================================================
const blokFormSchema = z.object({
  code: z.string().min(1, "Kode blok wajib diisi"),
  name: z.string().min(1, "Nama blok wajib diisi"),
  area: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Luas harus berupa angka" }
  ),
  areaUnit: z.enum(["m2", "ha", "acre"]),
  description: z.string().optional(),
  latitude: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Latitude harus berupa angka" }
  ),
  longitude: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Longitude harus berupa angka" }
  ),
  status: z.enum(["active", "inactive"]),
});

// =====================================================
// KOMPONEN UTAMA
// =====================================================
function TambahBlokPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  if (!hasPermission(userRole, 'block:create')) {
    return (
      <AppShell title="Tambah Blok" subtitle="Akses dibatasi">
        <Card>
          <CardContent className="py-12 text-center">
            <Badge variant="destructive" className="mb-3">
              Akses Dibatasi
            </Badge>
            <h3 className="font-semibold mb-2">Hanya Pemilik atau Manajer yang dapat menambah blok</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Fitur ini hanya dapat diakses oleh pengguna dengan peran Pemilik atau Manajer.
            </p>
            <Button onClick={() => navigate({ to: "/kebun/blok" })}>
              Kembali ke Daftar Blok
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  // Query untuk daftar farm (dipilih sebagai parent blok)
  const farms = useQuery(farmsQuery);

  // State form
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [farmId, setFarmId] = useState("");
  const [area, setArea] = useState("");
  const [areaUnit, setAreaUnit] = useState("m2");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [status, setStatus] = useState("active");

  const farmList = farms.data ?? [];
  const selectedFarm = farmList.find((f) => f.id === farmId);

  // Mutation: Simpan blok
  const createBlok = useMutation({
    mutationFn: async () => {
      if (!code.trim()) throw new Error("Kode blok wajib diisi");
      if (!name.trim()) throw new Error("Nama blok wajib diisi");
      if (!farmId) throw new Error("Farm wajib dipilih");

      const { data: blokData, error: blokError } = await supabase
        .from("blocks")
        .insert({
          farm_id: farmId,
          code: code.trim().toUpperCase(),
          name: name.trim(),
          area: area ? parseFloat(area) : null,
          area_unit: areaUnit || "m2",
          description: description || null,
          latitude: latitude ? parseFloat(latitude) : null,
          longitude: longitude ? parseFloat(longitude) : null,
          status: status,
        })
        .select()
        .single();

      if (blokError) throw blokError;

      return blokData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blocks"] });
      toast.success("Blok berhasil ditambahkan!");
      navigate({ to: "/kebun/blok" });
    },
    onError: (error) => {
      console.error("Error creating block:", error);
      toast.error(`Gagal menambahkan blok: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = blokFormSchema.safeParse({
      code,
      name,
      area,
      areaUnit,
      description,
      latitude,
      longitude,
      status,
    });
    if (!result.success) {
      toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
      return;
    }
    if (!farmId) {
      toast.error("Farm wajib dipilih");
      return;
    }
    createBlok.mutate();
  };

  return (
    <AppShell title="Tambah Blok" subtitle="Tambah blok kebun baru">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ to: "/kebun/blok" })}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Blok
          </Button>

          <Badge variant="outline" className="gap-1">
            <MapPin className="h-3 w-3" />
            Blok Baru
          </Badge>
        </div>

        {farms.isLoading ? (
          <Card>
            <CardContent className="py-10">
              <div className="flex flex-col gap-4">
                <div className="h-8 w-3/4"><Skeleton /></div>
                <div className="h-8 w-1/2"><Skeleton /></div>
                <div className="h-8 w-3/4"><Skeleton /></div>
              </div>
            </CardContent>
          </Card>
        ) : farmList.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <div className="flex flex-col items-center gap-3">
                <MapPin className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  Belum ada data farm
                </p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Blok harus terkait dengan sebuah farm. Silakan tambahkan data farm
                  terlebih dahulu melalui database atau hubungi administrator.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* PILIHAN FARM */}
                <div className="space-y-2">
                  <Label htmlFor="farm">
                    Farm <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    id="farm"
                    value={farmId}
                    onValueChange={setFarmId}
                    required
                  >
                    <SelectTrigger id="farm-select">
                      <SelectValue placeholder="Pilih farm" />
                    </SelectTrigger>
                    <SelectContent>
                      {farmList.map((f) => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.name} ({f.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* INFORMASI DASAR */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="code">
                      Kode Blok <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Contoh: A-01"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="name">
                      Nama Blok <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Blok Durian Utara"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="area">Luas</Label>
                    <div className="flex gap-2 items-end">
                      <Input
                        id="area"
                        type="number"
                        step="0.01"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        placeholder="Contoh: 1000"
                        className="flex-1 min-w-[150px]"
                      />
                      <Select value={areaUnit} onValueChange={setAreaUnit} className="w-auto min-w-[100px] sm:w-[120px] flex-shrink-0">
                        <SelectTrigger id="area-unit">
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
                    placeholder="Deskripsi tambahan tentang blok ini..."
                    rows={2}
                  />
                </div>

                {/* KOORDINAT */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                </div>

                {/* INFO FARM TERPILIH */}
                {selectedFarm && (
                  <div className="bg-muted/50 rounded-lg p-3 border border-border/50">
                    <p className="text-xs text-muted-foreground">
                      Blok akan dibuat dalam farm{" "}
                      <strong>{selectedFarm.name}</strong> ({selectedFarm.code}).
                    </p>
                  </div>
                )}

                {/* TOMBOL */}
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate({ to: "/kebun/blok" })}
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={createBlok.isPending || !farmId}>
                    <Save className="mr-2 h-4 w-4" />
                    {createBlok.isPending ? "Menyimpan..." : "Simpan Blok"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
