import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Package,
  User,
  FileText,
  Flag,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Edit2,
  Trash2
} from "lucide-react";
import { format, isBefore, differenceInDays } from "date-fns";
import { id } from "date-fns/locale";

import { AppShell } from "@/components/farm/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/ui/can";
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
import { supabase } from "@/integrations/supabase/client";
import { blockLabel, profileQuery, hasPermission, type Role } from "@/lib/farm-data";

export const Route = createFileRoute("/_authenticated/tugas/$taskId")({
  head: () => ({
    meta: [
      { title: "Detail Tugas — Latar Farm OS" },
      {
        name: "description",
        content: "Detail tugas kebun Latar Duren Songgon.",
      },
    ],
  }),
  component: TugasDetailPage,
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
    medium: { label: "Sedang", className: "bg-yellow-50 text-yellow-700 border-yellow-200" },
    high: { label: "Tinggi", className: "bg-orange-50 text-orange-700 border-orange-200" },
    critical: { label: "Kritis", className: "bg-red-50 text-red-700 border-red-200" },
  };

  const config = priorityMap[priority] || priorityMap.medium;

  return (
    <Badge variant="outline" className={`font-medium ${config.className}`}>
      <Flag className="h-3 w-3 mr-1" />
      {config.label}
    </Badge>
  );
}

function TugasDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { taskId } = Route.useParams();

  const { data: profile } = useQuery(profileQuery);
  const userRole: Role | null = (profile?.role ?? null) as Role | null;
  const mayEditTask = hasPermission(userRole, 'task:edit');
  const mayDeleteTask = hasPermission(userRole, 'task:delete');
  const [isEditing, setIsEditing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState("");

  const { data: task, isLoading, error } = useQuery({
    queryKey: ["task", taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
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
          ),
          profiles:created_by(full_name)
        `)
        .eq("id", taskId)
        .single();

      if (error) throw error;
      return data;
    },
  });

  // Mutation: Update task status
  const updateStatus = useMutation({
    mutationFn: async (status: string) => {
      const { error } = await supabase
        .from("tasks")
        .update({ status })
        .eq("id", taskId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task", taskId] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setIsEditing(false);
    },
    onError: (error) => {
      console.error("Error updating task:", error);
      toast.error("Gagal mengupdate status tugas.");
    },
  });

  // Mutation: Delete task
  const deleteTask = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      navigate({ to: "/tugas" });
    },
    onError: (error) => {
      console.error("Error deleting task:", error);
      toast.error("Gagal menghapus tugas.");
    },
  });

  const handleStatusUpdate = () => {
    if (newStatus) {
      updateStatus.mutate(newStatus);
    }
  };

  const isOverdue = task?.due_date && 
    task.status !== "completed" && 
    task.status !== "cancelled" &&
    isBefore(new Date(task.due_date), new Date());

  if (isLoading) {
    return (
      <AppShell title="Detail Tugas" subtitle="Memuat...">
        <p className="text-sm text-muted-foreground">Memuat detail tugas...</p>
      </AppShell>
    );
  }

  if (error || !task) {
    return (
      <AppShell title="Detail Tugas" subtitle="Error">
        <div className="space-y-4">
          <Link
            to="/tugas"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Tugas
          </Link>
          <p className="text-sm text-destructive">
            {error?.message || "Tugas tidak ditemukan"}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={task.title}
      subtitle={task.status}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <Link
            to="/tugas"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Tugas
          </Link>
          
          <div className="flex gap-2">
            <Can permission="task:edit" role={userRole}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
              >
                <Edit2 className="mr-2 h-4 w-4" />
                Update Status
              </Button>
            </Can>
            <Can permission="task:delete" role={userRole}>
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

        {/* Status Update */}
        {isEditing && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <Label htmlFor="status-update">Update Status</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger id="status-update">
                      <SelectValue placeholder="Pilih status baru" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">Sedang Berjalan</SelectItem>
                      <SelectItem value="completed">Selesai</SelectItem>
                      <SelectItem value="cancelled">Dibatalkan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  className="mt-6" 
                  onClick={handleStatusUpdate}
                  disabled={updateStatus.isPending || !newStatus}
                >
                  {updateStatus.isPending ? "Menyimpan..." : "Simpan"}
                </Button>
                <Button 
                  variant="outline" 
                  className="mt-6" 
                  onClick={() => setIsEditing(false)}
                >
                  Batal
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Status & Info */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge status={task.status} />
                  {task.priority && <PriorityBadge priority={task.priority} />}
                  {isOverdue && (
                    <Badge variant="destructive" className="text-xs">
                      Terlambat!
                    </Badge>
                  )}
                </div>
              </div>
              {task.profiles?.full_name && (
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Dibuat oleh</p>
                  <p className="mt-1 text-sm font-medium flex items-center gap-1">
                    <User className="h-4 w-4" />
                    {task.profiles.full_name}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Detail */}
        <Card>
          <CardContent className="p-4 space-y-3">
            {task.due_date && (
              <div className="flex items-start gap-3">
                <CalendarDays className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Deadline</p>
                  <p className="text-sm font-medium">
                    {format(new Date(task.due_date), "dd MMMM yyyy", { locale: id })}
                    {isOverdue && (
                      <span className="text-destructive ml-2">
                        (Terlambat {differenceInDays(new Date(), new Date(task.due_date))} hari)
                      </span>
                    )}
                  </p>
                </div>
              </div>
            )}

            {task.assignee && (
              <div className="flex items-start gap-3">
                <User className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Penanggung Jawab</p>
                  <p className="text-sm font-medium">{task.assignee}</p>
                </div>
              </div>
            )}

            {task.blocks && (
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Blok</p>
                  <p className="text-sm font-medium">
                    {blockLabel(task.blocks.name)} ({task.blocks.code})
                  </p>
                </div>
              </div>
            )}

            {task.cultivation_units && (
              <div className="flex items-start gap-3">
                <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Tanaman/Petak</p>
                  <p className="text-sm font-medium">
                    {task.cultivation_units.code} -{" "}
                    {task.cultivation_units.plant_species?.name ?? "Tanaman"}
                    {task.cultivation_units.unit_type === "crop_plot" && " (Petak)"}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Description */}
        {task.description && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Deskripsi</p>
              </div>
              <p className="text-sm whitespace-pre-wrap">{task.description}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Tugas</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus tugas "{task.title}"? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteTask.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteTask.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}