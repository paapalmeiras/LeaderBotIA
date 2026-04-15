"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError("Credenciales incorrectas. Verifica tu email y contraseña.");
      setLoading(false);
      return;
    }

    // La página raíz redirige según rol
    router.push("/");
    router.refresh();
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "#0f1117" }}
    >
      <div className="w-full max-w-sm space-y-8">
        {/* Logo */}
        <div className="text-center space-y-3">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold mx-auto"
            style={{ background: "#1e6deb" }}
          >
            L
          </div>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>
              LeaderBot
            </h1>
            <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
              Plataforma de desarrollo de líderes
            </p>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleLogin}
          className="rounded-2xl p-8 space-y-5"
          style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="space-y-1">
            <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@empresa.cl"
              className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
              style={{
                background: "#0f1117",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#e8e9ed",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#1e6deb")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>
              Contraseña
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
              style={{
                background: "#0f1117",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#e8e9ed",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#1e6deb")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
          </div>

          {error && (
            <div
              className="rounded-xl px-4 py-3 text-sm"
              style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-medium text-sm transition-all"
            style={{
              background: loading ? "rgba(30,109,235,0.5)" : "#1e6deb",
              color: "#ffffff",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Ingresando..." : "Ingresar"}
          </button>

          <p className="text-center text-xs" style={{ color: "#6b6f82" }}>
            ¿Olvidaste tu contraseña?{" "}
            <a href="/auth/forgot-password" style={{ color: "#4d94ff" }}>
              Recupérala aquí
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}
