"use client";

import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Rol } from "@/types";

interface AppShellProps {
  rol: Rol;
  nombreUsuario: string;
  nombreEmpresa?: string;
  avatarUrl?: string | null;
  children: React.ReactNode;
}

export function AppShell({
  rol,
  nombreUsuario,
  nombreEmpresa,
  avatarUrl,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen" style={{ background: "#0f1117" }}>
      <Sidebar rol={rol} nombreEmpresa={nombreEmpresa} />
      <div className="flex-1 flex flex-col ml-60 min-w-0">
        <Header
          nombreUsuario={nombreUsuario}
          nombreEmpresa={nombreEmpresa}
          avatarUrl={avatarUrl}
        />
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
