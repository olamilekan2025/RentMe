
"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth, type UserRole } from "@/context/auth-context";

const dashboardRoutes: Record<UserRole, string> = {
  USER: "/dashboard/user",
  LANDLORD: "/dashboard/landlord",
  AGENT: "/dashboard/agent",
  SUPER_ADMIN: "/dashboard/admin",
};

const dashboardRoles: Record<string, UserRole> = {
  "/dashboard/user": "USER",
  "/dashboard/landlord": "LANDLORD",
  "/dashboard/agent": "AGENT",
  "/dashboard/admin": "SUPER_ADMIN",
};

export default function DashboardGuard({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const isDashboardEntry = pathname === "/dashboard";

  const requiredRole = Object.entries(dashboardRoles).find(
    ([route]) => pathname === route || pathname.startsWith(`${route}/`)
  )?.[1];

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.status !== "ACTIVE") {
      router.replace("/login");
      return;
    }

    if (isDashboardEntry) {
      router.replace(dashboardRoutes[user.role]);
      return;
    }

    if (requiredRole && user.role !== requiredRole) {
      router.replace(dashboardRoutes[user.role]);
    }
  }, [
    user,
    isLoading,
    pathname,
    requiredRole,
    isDashboardEntry,
    router,
  ]);

  const canAccess =
    !isLoading &&
    Boolean(user) &&
    user?.status === "ACTIVE" &&
    !isDashboardEntry &&
    (!requiredRole || user?.role === requiredRole);

  if (!canAccess) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black px-5">
        <div className="text-center">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#2563EB]" />
          <p className="mt-4 text-sm text-zinc-400">
            Verifying dashboard access...
          </p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
