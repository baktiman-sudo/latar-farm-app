import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Trees,
  MapPin,
  Sprout,
  ClipboardList,
  CheckSquare,
  Images,
  Settings,
  LogOut,
  Leaf,
  Eye,
  Heart,
  Building2,
} from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/farm-data";
import { Button } from "@/components/ui/button";

type NavItem = {
  to: string;
  label: string;
  icon: typeof Leaf;
  group?: string;
  search?: string;
};

const nav: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },

  { to: "/kebun/farm", label: "Farm", icon: Building2, group: "Kebun" },
  { to: "/kebun/blok", label: "Blok", icon: MapPin, group: "Kebun" },
  { to: "/kebun/tanaman", label: "Tanaman", icon: Sprout, group: "Kebun" },
  { to: "/kesehatan", label: "Kesehatan", icon: Heart, group: "Kebun" },

  { to: "/aktivitas", label: "Aktivitas", icon: ClipboardList, group: "Operasional" },
  { to: "/pengamatan", label: "Pengamatan", icon: Eye, group: "Operasional" },
  { to: "/tugas", label: "Tugas", icon: CheckSquare, group: "Operasional" },
  { to: "/dokumentasi", label: "Dokumentasi", icon: Images, group: "Operasional" },

  { to: "/pengaturan", label: "Pengaturan", icon: Settings, group: "Sistem" },
];

const mobileNav: NavItem[] = [
  { to: "/dashboard", label: "Beranda", icon: LayoutDashboard },
  { to: "/kebun/blok", label: "Kebun", icon: Trees },
  { to: "/aktivitas", label: "Aktivitas", icon: ClipboardList },
  { to: "/tugas", label: "Tugas", icon: CheckSquare },
  { to: "/pengaturan", label: "Lainnya", icon: Settings },
];

const roleLabel: Record<string, string> = {
  owner: "Pemilik",
  manager: "Manajer",
  worker: "Pekerja",
  viewer: "Pengamat",
};

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: profile } = useQuery(profileQuery);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth" as never, replace: true });
  }

  const isActive = (item: NavItem) => {
    const pathMatch = pathname === item.to || pathname.startsWith(item.to + "/");
    if (!pathMatch) return false;
    if (!item.search) return true;
    const currentJenis = new URLSearchParams(window.location.search).get("jenis");
    return currentJenis === item.search;
  };

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3 px-5 py-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-sidebar-accent">
            <Leaf className="size-5 text-sidebar-primary" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight">Latar Farm OS</p>
            <p className="truncate text-xs text-sidebar-foreground/70">Latar Duren Songgon</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {nav.map((item, i) => (
            <div key={item.to}>
              {item.group && nav[i - 1]?.group !== item.group && (
                <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                  {item.group}
                </p>
              )}
              <Link
                to={item.to as never}
                search={
                  item.search
                    ? ({ jenis: item.search } as never)
                    : undefined
                }
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(item)
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            </div>
          ))}
        </nav>
        <div className="border-t border-sidebar-border px-3 py-4">
          <div className="px-2 pb-2">
            <p className="truncate text-sm font-medium">{profile?.full_name ?? "Pengguna"}</p>
            <p className="truncate text-xs text-sidebar-foreground/70">
              {roleLabel[profile?.role ?? ""] ?? "—"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={signOut}
            className="w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
          >
            <LogOut className="mr-2 size-4" /> Keluar
          </Button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
          <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 sm:px-6">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">{title}</h1>
              {subtitle && (
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
              )}
            </div>
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary lg:hidden">
              {(profile?.full_name ?? "U").slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {mobileNav.map((item) => (
            <Link
              key={item.to}
              to={item.to as never}
              className={cn(
                "flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-medium",
                pathname === item.to || pathname.startsWith(item.to + "/")
                  ? "text-primary"
                  : "text-muted-foreground",
              )}
            >
              <item.icon className="size-5" />
              <span className="truncate">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}