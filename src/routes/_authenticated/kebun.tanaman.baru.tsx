import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Save, Trees, Sprout } from "lucide-react";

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
import { blocksQuery, unitsQuery, blockLabel, profileQuery, hasPermission, type Role } from "@/lib/farm-data";

// =====================================================
// VALIDASI SKEMA (Zod)
// =====================================================
const plantFormSchema = z.object({
  code: z.string().min(1, "Kode wajib diisi"),
  name: z.string().min(1, "Nama wajib diisi"),
  blockId: z.string().min(1, "Blok wajib dipilih"),
  speciesId: z.string().optional(),
  varietyId: z.string().optional(),
  plantingDate: z.string().optional(),
  healthStatus: z.enum(["healthy", "attention", "problem"]),
  description: z.string().optional(),
  notes: z.string().optional(),
  height: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Tinggi harus berupa angka" }
  ),
  trunkCircumference: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Lingkar batang harus berupa angka" }
  ),
  productiveStatus: z.string().optional(),
  origin: z.string().optional(),
  area: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Luas harus berupa angka" }
  ),
  quantity: z.string().optional().refine(
    (val) => val === "" || !isNaN(parseFloat(val)),
    { message: "Populasi harus berupa angka" }
  ),
  estimatedHarvestDate: z.string().optional(),
});

// =====================================================
// ROUTE DEFINISI
// =====================================================
export const Route = createFileRoute("/_authenticated/kebun/tanaman/baru")({
  validateSearch: (search) => ({
    type:
      search.type === "individual" || search.type === "crop_plot"
        ? search.type
        : "individual",
  }),
  component: TambahTanamanPage,
});

// =====================================================
// KOMPONEN UTAMA
// =====================================================
function TambahTanamanPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  if (!hasPermission(userRole, 'unit:create')) {
    return (
      <AppShell title="Tambah Tanaman" subtitle="Akses dibatasi">
        <Card>
          <CardContent className="py-12 text-center">
            <Badge variant="destructive" className="mb-3">
              Akses Dibatasi
            </Badge>
            <h3 className="font-semibold mb-2">Hanya Pemilik atau Manajer yang dapat menambah tanaman</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Fitur ini hanya dapat diakses oleh pengguna dengan peran Pemilik atau Manajer.
            </p>
            <Button onClick={() => navigate({ to: "/kebun/tanaman" })}>
              Kembali ke Daftar Tanaman
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const { type } = Route.useSearch<{ type: 'individual' | 'crop_plot' }>();
  
  const isIndividual = type === 'individual';
  const isCropPlot = type === 'crop_plot';

  // =====================================================
  // QUERY: Data pendukung
  // =====================================================
  const blocks = useQuery(blocksQuery);
  const units = useQuery(unitsQuery);

  // Query untuk species - FILTER berdasarkan plant_type
  const species = useQuery({
    queryKey: ["plant_species", type],
    queryFn: async () => {
      // Tentukan plant_type berdasarkan jenis tanaman
      // individual = annual (tahunan), crop_plot = seasonal (sela)
      const plantType = type === 'individual' ? 'annual' : 'seasonal';
      
      const { data, error } = await supabase
        .from("plant_species")
        .select("*")
        .eq("plant_type", plantType)  // ← FILTER INI
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const [speciesId, setSpeciesId] = useState("");

  // Query untuk varieties (berdasarkan species yang dipilih)
  const varieties = useQuery({
    queryKey: ["plant_varieties", speciesId],
    queryFn: async () => {
      if (!speciesId) return [];
      const { data, error } = await supabase
        .from("plant_varieties")
        .select("*")
        .eq("species_id", speciesId)
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!speciesId,
  });

  // =====================================================
  // STATE FORM
  // =====================================================
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [blockId, setBlockId] = useState("");
  const [varietyId, setVarietyId] = useState("");
  const [plantingDate, setPlantingDate] = useState("");
  const [healthStatus, setHealthStatus] = useState("healthy");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  
  const [height, setHeight] = useState("");
  const [trunkCircumference, setTrunkCircumference] = useState("");
  const [productiveStatus, setProductiveStatus] = useState("");
  const [origin, setOrigin] = useState("");
  
  const [area, setArea] = useState("");
  const [quantity, setQuantity] = useState("");
  const [estimatedHarvestDate, setEstimatedHarvestDate] = useState("");

  // =====================================================
  // AUTO-GENERATE CODE
  // =====================================================
  useEffect(() => {
    if (blockId && !code) {
      generateCode();
    }
  }, [blockId]);

  const generateCode = async () => {
    if (!blockId) return;
    const block = blocks.data?.find(b => b.id === blockId);
    if (!block) return;

    const existing = units.data?.filter(u => u.block_id === blockId) ?? [];
    const count = existing.length + 1;
    
    const prefix = isIndividual ? 'P' : 'PT';
    const newCode = `${block.code}-${prefix}${String(count).padStart(3, '0')}`;
    setCode(newCode);
  };

  // =====================================================
  // MUTATION: Simpan tanaman
  // =====================================================
  const createUnit = useMutation({
    mutationFn: async () => {
      if (!code.trim()) throw new Error("Kode wajib diisi");
      if (!name.trim()) throw new Error("Nama wajib diisi");
      if (!blockId) throw new Error("Blok wajib dipilih");

      // Insert ke cultivation_units (TANPA farm_id!)
      const { data: unitData, error: unitError } = await supabase
        .from('cultivation_units')
        .insert({
          code: code.trim(),
          name: name.trim(),
          block_id: blockId,
          unit_type: type,
          species_id: speciesId || null,
          variety_id: varietyId || null,
          planting_date: plantingDate || null,
          health_status: healthStatus,
          description: description || null,
          notes: notes || null,
          quantity: isCropPlot ? parseFloat(quantity) || 0 : 1,
          area: isCropPlot ? parseFloat(area) || 0 : null,
        })
        .select()
        .single();

      if (unitError) throw unitError;

      // Jika tanaman tahunan
      if (isIndividual && unitData) {
        const { error: plantError } = await supabase
          .from('plants')
          .insert({
            cultivation_unit_id: unitData.id,
            plant_code: code.trim(),
            origin: origin || null,
            height: parseFloat(height) || null,
            trunk_circumference: parseFloat(trunkCircumference) || null,
            productive_status: productiveStatus || null,
            planting_date: plantingDate || null,
          });

        if (plantError) throw plantError;
      }

      // Jika tanaman sela
      if (isCropPlot && unitData) {
        const { error: batchError } = await supabase
          .from('crop_batches')
          .insert({
            cultivation_unit_id: unitData.id,
            batch_code: `${code.trim()}-B1`,
            planting_date: plantingDate || null,
            initial_quantity: parseFloat(quantity) || 0,
            current_quantity: parseFloat(quantity) || 0,
            estimated_harvest_date: estimatedHarvestDate || null,
            status: 'active',
          });

        if (batchError) throw batchError;
      }

      return unitData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cultivation_units"] });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      queryClient.invalidateQueries({ queryKey: ["blocks"] });

      toast.success(`${isIndividual ? 'Pohon' : 'Petak'} berhasil ditambahkan!`);
      navigate({ to: "/kebun/tanaman" });
    },
    onError: (error) => {
      console.error("Error creating unit:", error);
      toast.error(`Gagal menambahkan: ${error.message}`);
    },
  });

  // =====================================================
  // HANDLER SUBMIT
  // =====================================================
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = plantFormSchema.safeParse({
      code,
      name,
      blockId,
      speciesId,
      varietyId,
      plantingDate,
      healthStatus,
      description,
      notes,
      height,
      trunkCircumference,
      productiveStatus,
      origin,
      area,
      quantity,
      estimatedHarvestDate,
    });
    if (!result.success) {
      toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
      return;
    }
    createUnit.mutate();
  };

  // =====================================================
  // RENDER
  // =====================================================
  return (
    <AppShell 
      title={isIndividual ? "Tambah Pohon" : "Tambah Petak"} 
      subtitle={isIndividual ? "Tanaman tahunan individu" : "Tanaman sela (petak)"}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ to: "/kebun/tanaman" })}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Tanaman
          </Button>
          
          <Badge variant="outline" className="gap-1">
            {isIndividual ? (
              <Trees className="h-3 w-3" />
            ) : (
              <Sprout className="h-3 w-3" />
            )}
            {isIndividual ? 'Tanaman Tahunan' : 'Tanaman Sela'}
          </Badge>
        </div>

        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* INFORMASI DASAR */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="code">
                    Kode <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Contoh: A-P001"
                      required
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateCode}
                      disabled={!blockId}
                      className="shrink-0"
                    >
                      Auto
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">
                    Nama <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Durian Montong"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="block">
                    Blok <span className="text-destructive">*</span>
                  </Label>
                  <Select value={blockId} onValueChange={setBlockId}>
                    <SelectTrigger id="block">
                      <SelectValue placeholder="Pilih blok" />
                    </SelectTrigger>
                    <SelectContent>
                      {blocks.data?.map((block) => (
                        <SelectItem key={block.id} value={block.id}>
                          {blockLabel(block.name)} ({block.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* SPESIES - FILTERED */}
                <div className="space-y-2">
                  <Label htmlFor="species">Spesies</Label>
                  <Select value={speciesId} onValueChange={(value) => {
                    setSpeciesId(value);
                    setVarietyId("");
                  }}>
                    <SelectTrigger id="species">
                      <SelectValue placeholder="Pilih spesies" />
                    </SelectTrigger>
                    <SelectContent>
                      {species.data?.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                      {species.data?.length === 0 && (
                        <div className="px-2 py-1 text-sm text-muted-foreground">
                          Belum ada spesies untuk jenis ini
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {isIndividual ? 'Menampilkan spesies tanaman tahunan' : 'Menampilkan spesies tanaman sela'}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="variety">Varietas</Label>
                  <Select value={varietyId} onValueChange={setVarietyId}>
                    <SelectTrigger id="variety">
                      <SelectValue placeholder="Pilih varietas" />
                    </SelectTrigger>
                    <SelectContent>
                      {varieties.data?.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="planting-date">Tanggal Tanam</Label>
                  <Input
                    id="planting-date"
                    type="date"
                    value={plantingDate}
                    onChange={(e) => setPlantingDate(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="health-status">Status Kesehatan</Label>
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
              </div>

              {/* FIELD TANAMAN TAHUNAN */}
              {isIndividual && (
                <div className="border-t pt-4 mt-4">
                  <p className="text-sm font-medium mb-4">Data Pohon</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="height">Tinggi (m)</Label>
                      <Input
                        id="height"
                        type="number"
                        step="0.01"
                        value={height}
                        onChange={(e) => setHeight(e.target.value)}
                        placeholder="Contoh: 2.5"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="trunk">Lingkar Batang (cm)</Label>
                      <Input
                        id="trunk"
                        type="number"
                        step="0.1"
                        value={trunkCircumference}
                        onChange={(e) => setTrunkCircumference(e.target.value)}
                        placeholder="Contoh: 15.5"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="productive">Status Produktif</Label>
                      <Select value={productiveStatus} onValueChange={setProductiveStatus}>
                        <SelectTrigger id="productive">
                          <SelectValue placeholder="Pilih status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="belum_produktif">Belum Produktif</SelectItem>
                          <SelectItem value="produktif">Produktif</SelectItem>
                          <SelectItem value="sangat_produktif">Sangat Produktif</SelectItem>
                          <SelectItem value="tidak_produktif">Tidak Produktif</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="origin">Asal Bibit</Label>
                      <Input
                        id="origin"
                        value={origin}
                        onChange={(e) => setOrigin(e.target.value)}
                        placeholder="Contoh: Okulasi, Grafting, Seedling"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* FIELD TANAMAN SELA */}
              {isCropPlot && (
                <div className="border-t pt-4 mt-4">
                  <p className="text-sm font-medium mb-4">Data Petak</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="area">Luas (m²)</Label>
                      <Input
                        id="area"
                        type="number"
                        step="0.01"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        placeholder="Contoh: 100"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Populasi</Label>
                      <Input
                        id="quantity"
                        type="number"
                        step="1"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="Contoh: 500"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="harvest-date">Estimasi Panen</Label>
                      <Input
                        id="harvest-date"
                        type="date"
                        value={estimatedHarvestDate}
                        onChange={(e) => setEstimatedHarvestDate(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* DESKRIPSI & CATATAN */}
              <div className="border-t pt-4 mt-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="description">Deskripsi</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Deskripsi tambahan tentang tanaman..."
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Catatan</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Catatan internal..."
                      rows={2}
                    />
                  </div>
                </div>
              </div>

              {/* TOMBOL */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate({ to: "/kebun/tanaman" })}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={createUnit.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {createUnit.isPending ? "Menyimpan..." : `Simpan ${isIndividual ? 'Pohon' : 'Petak'}`}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}