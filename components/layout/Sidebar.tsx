"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Rol } from "@/types";

interface NavItem {
  href: string;
  label: string;
  icon: string;
}

const NAV_LIDER: NavItem[] = [
  { href: "/app/lider/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/app/lider/programa", label: "Mi programa", icon: "📅" },
  { href: "/app/lider/historial", label: "Historial", icon: "📋" },
  { href: "/app/lider/evolucion", label: "Mi evolución", icon: "📈" },
];

const NAV_ADMIN: NavItem[] = [
  { href: "/app/admin/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/app/admin/lideres", label: "Progreso", icon: "📈" },
  { href: "/app/admin/usuarios", label: "Líderes", icon: "👥" },
  { href: "/app/admin/analytics", label: "Analytics", icon: "📊" },
];

const NAV_SUPERADMIN: NavItem[] = [
  { href: "/app/superadmin/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/app/superadmin/empresas", label: "Empresas", icon: "🏢" },
  { href: "/app/superadmin/programas", label: "Programas", icon: "📅" },
  { href: "/app/superadmin/temas", label: "Temas", icon: "📚" },
  { href: "/app/superadmin/usuarios", label: "Usuarios", icon: "👥" },
  { href: "/app/superadmin/analytics", label: "Analytics", icon: "📊" },
  { href: "/app/superadmin/planes", label: "Planes", icon: "💳" },
];

function getNavItems(rol: Rol): NavItem[] {
  switch (rol) {
    case "superadmin": return NAV_SUPERADMIN;
    case "admin_empresa": return NAV_ADMIN;
    case "lider": return NAV_LIDER;
  }
}

interface SidebarProps {
  rol: Rol;
  nombreEmpresa?: string;
}

export function Sidebar({ rol, nombreEmpresa }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const navItems = getNavItems(rol);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
  }

  const rolLabel = {
    superadmin: "Super Admin",
    admin_empresa: nombreEmpresa ?? "Admin",
    lider: nombreEmpresa ?? "Empresa",
  }[rol];

  return (
    <aside
      className="flex flex-col h-screen w-60 shrink-0 fixed left-0 top-0 z-30"
      style={{ background: "#0a0b10", borderRight: "1px solid rgba(255,255,255,0.06)" }}
    >
      {/* Logo */}
      <div className="px-6 py-5 border-b" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
            style={{ background: "#1e6deb" }}
          >
            L
          </div>
          <span className="font-semibold text-sm" style={{ color: "#e8e9ed" }}>
            LeaderBot
          </span>
        </div>
        {rolLabel && (
          <p className="text-xs mt-1 ml-10" style={{ color: "#6b6f82" }}>
            {rolLabel}
          </p>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            pathname.startsWith(item.href + "/") ||
            (item.href.includes("/analytics") && pathname.includes("/analytics")) ||
            (item.href === "/app/lider/programa" &&
              (pathname.startsWith("/app/lider/tema/") || pathname.startsWith("/app/lider/desafio/")));
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all"
              style={{
                background: isActive ? "rgba(30,109,235,0.15)" : "transparent",
                color: isActive ? "#4d94ff" : "#8b8fa3",
                border: isActive ? "1px solid rgba(30,109,235,0.25)" : "1px solid transparent",
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all"
          style={{ color: "#6b6f82" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = "#ef4444";
            e.currentTarget.style.background = "rgba(239,68,68,0.08)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = "#6b6f82";
            e.currentTarget.style.background = "transparent";
          }}
        >
          <span>🚪</span>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}
