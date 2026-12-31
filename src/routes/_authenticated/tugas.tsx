import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  CheckSquare,
  Plus,
  CalendarDays,
  MapPin,
  Package,
  User,
  Flag,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  ListTodo
} from "lucide-react";
import { format, isBefore, differenceInDays } from "date-fns";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { blocksQuery, unitsQuery, blockLabel, tasksQuery, profileQuery, type Role } from "@/lib/farm-data";

// =====================================================
// VALIDASI SKEMA (Zod)
// =====================================================
const taskFormSchema = z.object({
  title: z.string().min(1, "Judul tugas wajib diisi"),
  description: z.string().optional(),
  blockId: z.string().optional(),
  cultivationUnitId: z.string().optional(),
  assignedTo: z.string().optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  dueDate: z.string().optional(),
  status: z.enum(["pending", "in_progress", "completed", "cancelled"]),
});

export const Route = createFileRoute("/_authenticated/tugas")({
  head: () => ({
    meta: [
      { title: "Tugas — Latar Farm OS" },
      { name: "description", content: "Daftar tugas tim kebun Latar Duren Songgon." },
    ],
  }),
  component: TugasPage,
});

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
    pending: { 
      label: "Pending", 
      icon: <Clock className="h-3 w-3" />,
      className: "bg-gray-50 text-gray-700 border-gray-200"
    },
    in_progress: { 
      label: "Berjalan", 
      icon: <AlertCircle className="h-3 w-3" />,
      className: "bg-blue-50 text-blue-700 border-blue-200"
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

  const config = statusMap[status] || statusMap.pending;

  return (
    <Badge variant="outline" className={`flex items-center gap-1 font-medium ${config.className}`}>
      {config.icon}
      {config.label}
    </Badge>
  );
}

// Priority badge component
function PriorityBadge({ priority }: { priority: string | null }) {
  if (!priority) return null;
  
  const priorityMap: Record<string, { label: string; className: string }> = {
    low: { label: "Rendah", className: "bg-blue-50 text-blue-700 border-blue-200" },
    normal: { label: "Normal", className: "bg-green-50 text-green-700 border-green-200" },
    high: { label: "Tinggi", className: "bg-orange-50 text-orange-700 border-orange-200" },
    urgent: { label: "Urgent", className: "bg-red-50 text-red-700 border-red-200" },
  };

  const config = priorityMap[priority] || priorityMap.normal;

  return (
    <Badge variant="outline" className={`font-medium ${config.className}`}>
      <Flag className="h-3 w-3 mr-1" />
      {config.label}
    </Badge>
  );
}

function TugasPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");

  // Queries
  const tasks = useQuery(tasksQuery);
  const blocks = useQuery(blocksQuery);
  const units = useQuery(unitsQuery);
  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [blockId, setBlockId] = useState("");
  const [cultivationUnitId, setCultivationUnitId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [priority, setPriority] = useState("normal");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState("pending");

  // Filter units by selected block
  const filteredUnits = units.data?.filter((u) => u.block_id === blockId) ?? [];

  // Mutation: Create task
  const createTask = useMutation({
    mutationFn: async () => {
      // 1. Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      // 2. Get farm_id (WAJIB!)
      const { data: farmData, error: farmError } = await supabase
        .from('farms')
        .select('id')
        .limit(1)
        .single();

      if (farmError) throw farmError;
      if (!farmData) throw new Error('Tidak ada data farm');

      // 3. Validate title
      if (!title.trim()) {
        throw new Error('Judul tugas wajib diisi');
      }

      // 4. Insert task with farm_id (WAJIB!)
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          farm_id: farmData.id,  // <-- WAJIB!
          title: title.trim(),
          description: description || null,
          block_id: blockId || null,
          cultivation_unit_id: cultivationUnitId || null,
          assigned_to: assignedTo || null,  // <-- UUID, bukan text!
          created_by: user?.id,
          priority: priority,  // 'low', 'normal', 'high', 'urgent'
          due_date: dueDate || null,
          status: status,  // 'pending', 'in_progress', 'completed', 'cancelled'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setShowForm(false);
      resetForm();
      toast.success("Tugas berhasil disimpan!");
    },
    onError: (error) => {
      console.error("Error creating task:", error);
      toast.error(`Gagal menyimpan tugas: ${error.message}`);
    },
  });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setBlockId("");
    setCultivationUnitId("");
    setAssignedTo("");
    setPriority("normal");
    setDueDate("");
    setStatus("pending");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = taskFormSchema.safeParse({
      title,
      description,
      blockId,
      cultivationUnitId,
      assignedTo,
      priority,
      dueDate,
      status,
    });
    if (!result.success) {
      toast.error(result.error.errors[0]?.message ?? "Data tidak valid");
      return;
    }
    createTask.mutate();
  };

  const list = tasks.data ?? [];

  const filteredTasks = filterStatus === "all" 
    ? list 
    : list.filter(t => t.status === filterStatus);

  const getOverdueTasks = () => {
    const today = new Date();
    return list.filter(t => {
      if (!t.due_date) return false;
      if (t.status === "completed" || t.status === "cancelled") return false;
      return isBefore(new Date(t.due_date), today);
    });
  };

  const overdueTasks = getOverdueTasks();
  const pendingCount = list.filter(t => t.status === "pending").length;
  const inProgressCount = list.filter(t => t.status === "in_progress").length;
  const completedCount = list.filter(t => t.status === "completed").length;

  return (
    <AppShell title="Tugas" subtitle="Penugasan kerja kebun">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums">{pendingCount}</p>
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <Clock className="h-3 w-3" />
            Pending
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums">{inProgressCount}</p>
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <AlertCircle className="h-3 w-3" />
            Berjalan
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums">{completedCount}</p>
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Selesai
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-destructive">{overdueTasks.length}</p>
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <AlertCircle className="h-3 w-3" />
            Terlambat
          </p>
        </div>
      </div>

      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold">Daftar Tugas</h2>
          <p className="text-xs text-muted-foreground">
            Kelola tugas operasional kebun
          </p>
        </div>

        <Can permission="task:create" role={userRole}>
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Tugas
          </Button>
        </Can>
      </div>

      {/* Form Dialog */}
      <Can permission="task:create" role={userRole}>
        <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle>Tambah Tugas</DialogTitle>
            <DialogDescription>
              Buat tugas baru untuk tim kebun.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Judul */}
            <div className="space-y-2">
              <Label htmlFor="title">Judul Tugas <span className="text-destructive">*</span></Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pemupukan durian Blok A"
                required
              />
            </div>

            {/* Deskripsi */}
            <div className="space-y-2">
              <Label htmlFor="description">Deskripsi</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detail tugas..."
                rows={3}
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

            {/* Penanggung Jawab - UUID dari profiles */}
            <div className="space-y-2">
              <Label htmlFor="assigned-to">Penanggung Jawab (Opsional)</Label>
              <Input
                id="assigned-to"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                placeholder="ID profile (contoh: 123e4567-e89b-12d3-a456-426614174000)"
              />
              <p className="text-xs text-muted-foreground">
                Masukkan UUID dari tabel profiles (bisa dikosongkan)
              </p>
            </div>

            {/* Prioritas */}
            <div className="space-y-2">
              <Label htmlFor="priority">Prioritas</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Rendah</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">Tinggi</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Deadline */}
            <div className="space-y-2">
              <Label htmlFor="due-date">Deadline</Label>
              <Input
                id="due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            {/* Status */}
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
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
              <Button type="submit" disabled={createTask.isPending}>
                {createTask.isPending ? "Menyimpan..." : "Simpan Tugas"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      </Can>

      {/* Filter Tabs */}
      <Tabs defaultValue="all" className="mb-4" onValueChange={setFilterStatus}>
        <TabsList>
          <TabsTrigger value="all">Semua ({list.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({pendingCount})</TabsTrigger>
          <TabsTrigger value="in_progress">Berjalan ({inProgressCount})</TabsTrigger>
          <TabsTrigger value="completed">Selesai ({completedCount})</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Task List */}
      {tasks.isLoading ? (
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
      ) : tasks.isError ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm font-medium text-destructive">Gagal memuat tugas.</p>
            <p className="mt-1 text-xs text-muted-foreground">{String(tasks.error)}</p>
          </CardContent>
        </Card>
      ) : filteredTasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <ListTodo className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {filterStatus === "all" 
                ? "Belum ada tugas tercatat." 
                : `Belum ada tugas dengan status ${filterStatus}.`}
            </p>
            <p className="text-xs text-muted-foreground">
              Gunakan tombol Tambah Tugas untuk membuat tugas baru.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const isOverdue = task.due_date && 
              task.status !== "completed" && 
              task.status !== "cancelled" &&
              isBefore(new Date(task.due_date), new Date());

            return (
              <Card key={task.id} className={`hover:shadow-md transition-shadow ${isOverdue ? 'border-destructive/50' : ''}`}>
                <CardContent className="p-4">
                  <Link
                    to="/tugas/$taskId"
                    params={{ taskId: task.id }}
                    className="block"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-sm">
                            {task.title}
                          </p>
                          <StatusBadge status={task.status} />
                          {task.priority && (
                            <PriorityBadge priority={task.priority} />
                          )}
                          {isOverdue && (
                            <Badge variant="destructive" className="text-xs">
                              Terlambat!
                            </Badge>
                          )}
                        </div>
                        
                        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                          {task.due_date && (
                            <span className="flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" />
                              Deadline: {format(new Date(task.due_date), "dd MMM yyyy", {
                                locale: id,
                              })}
                              {isOverdue && (
                                <span className="text-destructive">
                                  (Terlambat {differenceInDays(new Date(), new Date(task.due_date))} hari)
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                        
                        {task.description && (
                          <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                            {task.description}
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
            );
          })}
        </div>
      )}
    </AppShell>
  );
}