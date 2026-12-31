import { hasPermission, type Permission, type Role } from '@/lib/farm-data';

interface CanProps {
  permission: Permission;
  role: Role | null | undefined;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function Can({ permission, role, children, fallback }: CanProps) {
  const allowed = hasPermission(role, permission);
  if (allowed) return <>{children}</>;
  return <>{fallback ?? null}</>;
}
