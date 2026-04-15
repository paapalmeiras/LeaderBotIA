import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0f1117] text-[#e8e9ed] flex flex-col items-center justify-center px-6">
      {/* Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-[#1e6deb]/8 rounded-full blur-[100px]" />
      </div>

      <div className="relative text-center">
        {/* 404 */}
        <div className="text-[120px] md:text-[160px] font-bold leading-none bg-gradient-to-b from-[#1e6deb]/40 to-[#1e6deb]/5 bg-clip-text text-transparent select-none mb-2">
          404
        </div>

        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-[#1e6deb] flex items-center justify-center text-white font-bold text-sm">
            LB
          </div>
          <span className="font-semibold text-lg">LeaderBot</span>
        </div>

        <h1 className="text-2xl font-semibold mb-3">Página no encontrada</h1>
        <p className="text-[#8b8fa3] mb-8 max-w-sm mx-auto">
          La página que buscas no existe o fue movida a otra dirección.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="px-6 py-3 bg-[#1e6deb] hover:bg-[#1a5fd4] text-white font-medium rounded-xl text-sm transition-all hover:-translate-y-0.5"
          >
            Ir al inicio
          </Link>
          <Link
            href="/auth/login"
            className="px-6 py-3 bg-[#1a1f2e] hover:bg-[#1e2436] border border-white/8 text-[#8b8fa3] font-medium rounded-xl text-sm transition-all"
          >
            Iniciar sesión
          </Link>
        </div>
      </div>
    </div>
  );
}
