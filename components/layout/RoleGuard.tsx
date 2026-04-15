"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Rol } from "@/types";

interface RoleGuardProps {
  userRol: Rol | null;
  allowedRoles: Rol[];
  children: React.ReactNode;
}

const ROL_DEFAULT_REDIRECT: Record<Rol, string> = {
  superadmin: "/app/superadmin/dashboard",
  admin_empresa: "/app/admin/dashboard",
  lider: "/app/lider/dashboard",
};

export function RoleGuard({ userRol, allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();

  useEffect(() => {
    if (!userRol) {
      router.replace("/auth/login");
      return;
    }
    if (!allowedRoles.includes(userRol)) {
      router.replace(ROL_DEFAULT_REDIRECT[userRol]);
    }
  }, [userRol, allowedRoles, router]);

  if (!userRol || !allowedRoles.includes(userRol)) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: "#0f1117" }}>
        <div className="text-center space-y-3">
          <div
            className="w-10 h-10 rounded-full mx-auto animate-spin border-2 border-t-transparent"
            style={{ borderColor: "#1e6deb", borderTopColor: "transparent" }}
          />
          <p style={{ color: "#6b6f82" }} className="text-sm">
            Redirigiendo...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
