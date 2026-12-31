import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  healthLabel,
  unitTypeLabel,
  type CultivationUnitRow,
} from "@/lib/farm-data";

const healthClass: Record<string, string> = {
  healthy: "border-primary/30 bg-primary/10 text-primary",
  attention: "border-chart-4/40 bg-chart-4/15 text-chart-3",
  problem: "border-destructive/30 bg-destructive/10 text-destructive",
};

type ViewMode = "list" | "grid";

export function UnitList({
  units,
  view = "grid",
}: {
  units: CultivationUnitRow[];
  view?: ViewMode;
}) {
  if (units.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        Belum ada unit budidaya.
      </p>
    );
  }

  if (view === "grid") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {units.map((u) => (
          <Link
            key={u.id}
            to="/kebun/tanaman/$unitId"
            params={{ unitId: u.id }}
            className="flex flex-col gap-2 p-3 rounded-xl border border-border bg-card hover:border-primary/50 hover:shadow-sm transition-colors group"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold truncate">{u.code}</p>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
            </div>

            <p className="text-xs text-muted-foreground truncate">
              {u.plant_species?.name ?? "—"}
            </p>

            <div className="mt-auto flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary" className="font-medium text-xs">
                {unitTypeLabel[u.unit_type] ?? u.unit_type}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "font-medium text-xs",
                  healthClass[u.health_status],
                )}
              >
                {healthLabel[u.health_status] ?? u.health_status}
              </Badge>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {units.map((u) => (
        <li key={u.id}>
          <Link
            to="/kebun/tanaman/$unitId"
            params={{ unitId: u.id }}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {u.code}
              </p>

              <p className="truncate text-xs text-muted-foreground">
                {u.plant_species?.name ?? "—"}

                {u.unit_type === "crop_plot"
                  ? ` · ${Number(u.quantity) || 0} ${
                      u.quantity_unit ?? "tanaman"
                    }`
                  : ""}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="flex flex-wrap justify-end gap-1.5">
                <Badge variant="secondary" className="font-medium">
                  {unitTypeLabel[u.unit_type] ?? u.unit_type}
                </Badge>

                <Badge
                  variant="outline"
                  className={cn(
                    "font-medium",
                    healthClass[u.health_status],
                  )}
                >
                  {healthLabel[u.health_status] ??
                    u.health_status}
                </Badge>
              </div>

              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}