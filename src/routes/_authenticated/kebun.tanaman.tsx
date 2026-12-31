import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/kebun/tanaman")({
  component: TanamanLayout,
});

function TanamanLayout() {
  return <Outlet />;
}