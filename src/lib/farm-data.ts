import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CultivationUnitRow = {
  id: string;
  code: string;
  name: string;
  unit_type: string;
  quantity: number;
  quantity_unit: string | null;
  status: string;
  health_status: string;
  block_id: string;

  planting_date: string | null;
  description: string | null;
  notes: string | null;

  block: {
    code: string;
    name: string;
  } | null;

  plant_species: {
    id: string;
    name: string;
    code: string;
  } | null;

  plant_varieties: {
    name: string;
  } | null;

  plants: {
    plant_code: string;
    origin: string | null;
    planting_date: string | null;
    height: number | null;
    height_unit: string | null;
    trunk_circumference: number | null;
    trunk_unit: string | null;
    productive_status: string | null;
    notes: string | null;
  } | null;
};
export type FarmRow = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  total_area: number | null;
  area_unit: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

export type BlockRow = {
  id: string;
  code: string;
  name: string;
  area: number | null;
  area_unit: string | null;
  description: string | null;
  status: string;
};

async function unwrap<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return (data ?? []) as T;
}

export const farmQuery = queryOptions({
  queryKey: ["farm"],
  queryFn: async () =>
    unwrap<{ id: string; name: string; code: string; location: string | null }[]>(
      supabase.from("farms").select("id,name,code,location").order("created_at").limit(1) as never,
    ).then((rows) => rows[0] ?? null),
  staleTime: 5 * 60 * 1000,
});

export const farmsQuery = queryOptions({
  queryKey: ["farms"],
  queryFn: async () =>
    unwrap<FarmRow[]>(
      supabase.from("farms").select("*").order("created_at") as never,
    ),
  staleTime: 5 * 60 * 1000,
});

export const blocksQuery = queryOptions({
  queryKey: ["blocks"],
  queryFn: async () =>
    unwrap<BlockRow[]>(
      supabase
        .from("blocks")
        .select("id,farm_id,code,name,area,area_unit,description,status")
        .order("code") as never,
    ),
  staleTime: 5 * 60 * 1000,
});

export const unitsQuery = queryOptions({
  queryKey: ["cultivation_units"],
  queryFn: async () =>
    unwrap<CultivationUnitRow[]>(
      supabase
        .from("cultivation_units")
        .select(`
          id,
          code,
          name,
          unit_type,
          quantity,
          quantity_unit,
          status,
          health_status,
          block_id,
          planting_date,
          description,
          notes,
          block:blocks(code,name),
          plant_species(id,name,code),
          plant_varieties(name),
          plants(
            plant_code,
            origin,
            planting_date,
            height,
            height_unit,
            trunk_circumference,
            trunk_unit,
            productive_status,
            notes
          )
        `)
        .order("code") as never,
    ),
  staleTime: 5 * 60 * 1000,
});

export const observationsQuery = queryOptions({
  queryKey: ["observations"],
  staleTime: 2 * 60 * 1000,
  queryFn: async () => {
    // 1. Ambil semua observations
    const { data: obsData, error: obsError } = await supabase
      .from("observations")
      .select(`
        id,
        observed_at,
        health_status,
        symptom,
        severity,
        notes,
        cultivation_unit_id,
        cultivation_units(code, name),
        profiles:observed_by(full_name)
      `)
      .order("observed_at", { ascending: false })
      .limit(10);

    if (obsError) throw obsError;

    // 2. Ambil semua problem_resolutions
    const { data: resData, error: resError } = await supabase
      .from("problem_resolutions")
      .select("id, resolved_at, cultivation_unit_id");

    if (resError) throw resError;

    // 3. Buat map untuk quick lookup
    const resolutionMap = new Map();
    resData?.forEach((res) => {
      // Jika ada multiple resolution, ambil yang terbaru
      const existing = resolutionMap.get(res.cultivation_unit_id);
      if (!existing || new Date(res.resolved_at) > new Date(existing.resolved_at)) {
        resolutionMap.set(res.cultivation_unit_id, res);
      }
    });

    // 4. Gabungkan data
    const result = obsData?.map((obs) => {
      const resolution = resolutionMap.get(obs.cultivation_unit_id);
      return {
        ...obs,
        resolution_id: resolution?.id || null,
        resolved_at: resolution?.resolved_at || null,
      };
    });

    return result || [];
  },
});

export const activitiesQuery = queryOptions({
  queryKey: ["activities"],
  staleTime: 2 * 60 * 1000,
  queryFn: async () =>
    unwrap<
      {
        id: string;
        activity_date: string;
        notes: string | null;
        status: string;
        activity_types: { name: string } | null;
        cultivation_units: { code: string } | null;
        profiles: { full_name: string | null } | null;
      }[]
    >(
      supabase
        .from("activities")
        .select(
          "id,activity_date,notes,status,activity_types(name),cultivation_units(code),profiles:performed_by(full_name)",
        )
        .order("activity_date", { ascending: false })
        .limit(10) as never,
    ),
});

// Untuk mengambil detail aktivitas dengan inputs-nya
export const activityDetailQuery = (activityId: string) =>
  queryOptions({
    queryKey: ["activity", activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activities")
        .select(`
          *,
          activity_types(name),
          blocks(id, code, name),
          cultivation_units(
            id,
            code,
            name,
            unit_type,
            plant_species(name)
          ),
          profiles:performed_by(full_name)
        `)
        .eq("id", activityId)
        .single();

      if (error) throw error;
      return data;
    },
  });

export const activityInputsQuery = (activityId: string) =>
  queryOptions({
    queryKey: ["activity_inputs", activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_inputs")
        .select("*")
        .eq("activity_id", activityId)
        .order("created_at");

      if (error) throw error;
      return data;
    },
  });
  
export const tasksQuery = queryOptions({
  queryKey: ["tasks"],
  staleTime: 2 * 60 * 1000,
  queryFn: async () =>
    unwrap<
      { id: string; title: string; status: string; priority: string; due_date: string | null }[]
    >(
      supabase
        .from("tasks")
        .select("id,title,status,priority,due_date")
        .order("created_at", { ascending: false }) as never,
    ),
});

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  staleTime: 5 * 60 * 1000,
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return null;
    const { data, error } = await supabase
      .from("profiles")
      .select("id,full_name,role,active")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? { ...data, email: auth.user.email ?? "" } : null;
  },
});

export const allProfilesQuery = queryOptions({
  queryKey: ["profiles"],
  staleTime: 2 * 60 * 1000,
  queryFn: async () =>
    unwrap<{ id: string; full_name: string | null; role: string; active: boolean; email: string | null; created_at: string }[]>(
      supabase.from("profiles").select("id,full_name,role,active,email,created_at").order("created_at") as never,
    ),
});

export function speciesTotals(units: CultivationUnitRow[]) {
  const map = new Map<string, { name: string; population: number; units: number }>();
  for (const u of units) {
    const name = u.plant_species?.name ?? "Lainnya";
    const entry = map.get(name) ?? { name, population: 0, units: 0 };
    entry.population += Number(u.quantity) || 0;
    entry.units += 1;
    map.set(name, entry);
  }
  return [...map.values()].sort((a, b) => b.population - a.population);
}

export function cropModelSummary(units: CultivationUnitRow[]) {
  const individuals = new Map<string, { name: string; count: number }>();
  const plots = new Map<string, { name: string; population: number; plots: number }>();
  for (const u of units) {
    const name = u.plant_species?.name ?? "Lainnya";
    if (u.unit_type === "individual") {
      const entry = individuals.get(name) ?? { name, count: 0 };
      entry.count += 1;
      individuals.set(name, entry);
    } else if (u.unit_type === "crop_plot") {
      const entry = plots.get(name) ?? { name, population: 0, plots: 0 };
      entry.population += Number(u.quantity) || 0;
      entry.plots += 1;
      plots.set(name, entry);
    }
  }
  return {
    individuals: [...individuals.values()].sort((a, b) => b.count - a.count),
    plots: [...plots.values()].sort((a, b) => b.population - a.population),
  };
}

export const healthLabel: Record<string, string> = {
  healthy: "Sehat",
  attention: "Perhatian",
  problem: "Bermasalah",
};

export const unitTypeLabel: Record<string, string> = {
  individual: "Individu",
  crop_plot: "Petak Tanaman",
};

export function blockLabel(name: string | null | undefined) {
  return (name ?? "").replace(/^block\b/i, "Blok");

}

// Tambahkan di bagian bawah farm-data.ts

// Helper untuk cek role
export function getRoleHierarchy(): Record<string, number> {
  return {
    viewer: 0,
    worker: 1,
    manager: 2,
    owner: 3,
  };
}

export function hasMinRole(minRole: string, userRole: string | null | undefined): boolean {
  if (!userRole) return false;
  const hierarchy = getRoleHierarchy();
  const userLevel = hierarchy[userRole] ?? 0;
  const minLevel = hierarchy[minRole] ?? 0;
  return userLevel >= minLevel;
}

export function canDelete(userRole: string | null | undefined): boolean {
  return userRole === 'owner' || userRole === 'manager';
}

export function canEdit(userRole: string | null | undefined): boolean {
  return userRole === 'owner' || userRole === 'manager';
}

export function canCreate(userRole: string | null | undefined): boolean {
  return userRole !== 'viewer';
}

export function isOwner(userRole: string | null | undefined): boolean {
  return userRole === 'owner';
}

// =====================================================
// SISTEM KEWENANGAN (ROLE-BASED ACCESS CONTROL)
// =====================================================

export type Role = 'owner' | 'manager' | 'worker' | 'viewer';

export type Permission =
  | 'farm:create'
  | 'farm:edit'
  | 'farm:delete'
  | 'block:create'
  | 'block:edit'
  | 'block:delete'
  | 'unit:create'
  | 'unit:edit'
  | 'unit:delete'
  | 'activity:create'
  | 'activity:edit'
  | 'activity:delete'
  | 'observation:create'
  | 'observation:edit'
  | 'observation:delete'
  | 'task:create'
  | 'task:edit'
  | 'task:delete'
  | 'documentation:create'
  | 'documentation:edit'
  | 'documentation:delete'
  | 'settings:edit'
  | '*';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: ['*'],
  manager: [
    'farm:edit', 'farm:delete',
    'block:create', 'block:edit', 'block:delete',
    'unit:create', 'unit:edit', 'unit:delete',
    'activity:create', 'activity:edit', 'activity:delete',
    'observation:create', 'observation:edit', 'observation:delete',
    'task:create', 'task:edit', 'task:delete',
    'documentation:create', 'documentation:edit', 'documentation:delete',
    'settings:edit',
  ],
  worker: [
    'activity:create',
    'observation:create',
    'task:create',
    'documentation:create',
  ],
  viewer: [],
};

export function hasPermission(
  role: Role | null | undefined,
  permission: Permission,
): boolean {
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role];
  if (perms.includes('*')) return true;
  return perms.includes(permission);
}

export function canCreateFarm(role: Role | null | undefined): boolean {
  return hasPermission(role, 'farm:create');
}
export function canEditFarm(role: Role | null | undefined): boolean {
  return hasPermission(role, 'farm:edit');
}
export function canDeleteFarm(role: Role | null | undefined): boolean {
  return hasPermission(role, 'farm:delete');
}
export function canCreateBlock(role: Role | null | undefined): boolean {
  return hasPermission(role, 'block:create');
}
export function canCreateUnit(role: Role | null | undefined): boolean {
  return hasPermission(role, 'unit:create');
}
export function canCreateActivity(role: Role | null | undefined): boolean {
  return hasPermission(role, 'activity:create');
}
export function canCreateObservation(role: Role | null | undefined): boolean {
  return hasPermission(role, 'observation:create');
}
export function canCreateTask(role: Role | null | undefined): boolean {
  return hasPermission(role, 'task:create');
}
export function canCreateDocumentation(role: Role | null | undefined): boolean {
  return hasPermission(role, 'documentation:create');
}
export function canEditSettings(role: Role | null | undefined): boolean {
  return hasPermission(role, 'settings:edit');
}