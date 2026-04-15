import Link from "next/link";

// ── Icons ─────────────────────────────────────────────────────────────────────

function IconBot() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v4" />
      <line x1="8" y1="16" x2="8" y2="16" strokeWidth="3" />
      <line x1="12" y1="16" x2="12" y2="16" strokeWidth="3" />
      <line x1="16" y1="16" x2="16" y2="16" strokeWidth="3" />
    </svg>
  );
}

function IconChart() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  );
}

function IconTarget() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

function IconUsers() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconArrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

// ── Data ──────────────────────────────────────────────────────────────────────

const features = [
  {
    icon: <IconBot />,
    title: "Coaching conversacional con IA",
    description:
      "Tus líderes practican situaciones reales de liderazgo en desafíos conversacionales con GPT-4o. Feedback inmediato, sin juicio.",
    color: "from-blue-500/20 to-blue-600/5",
    border: "border-blue-500/20",
    iconBg: "bg-blue-500/10 text-blue-400",
  },
  {
    icon: <IconChart />,
    title: "Evaluación automática con IA",
    description:
      "Claude Sonnet analiza cada sesión y genera un Coaching Report con puntajes por criterio, radar de competencias y evolución en el tiempo.",
    color: "from-purple-500/20 to-purple-600/5",
    border: "border-purple-500/20",
    iconBg: "bg-purple-500/10 text-purple-400",
  },
  {
    icon: <IconTarget />,
    title: "Programas de desarrollo estructurados",
    description:
      "Crea programas con temas por mes, criterios ponderados y fechas de desbloqueo. Cada líder avanza a su ritmo dentro de un plan definido.",
    color: "from-emerald-500/20 to-emerald-600/5",
    border: "border-emerald-500/20",
    iconBg: "bg-emerald-500/10 text-emerald-400",
  },
  {
    icon: <IconUsers />,
    title: "Analytics para tu empresa",
    description:
      "Dashboards en tiempo real con ranking de líderes, progreso por programa y métricas de engagement. Todo lo que necesitas para tomar decisiones.",
    color: "from-amber-500/20 to-amber-600/5",
    border: "border-amber-500/20",
    iconBg: "bg-amber-500/10 text-amber-400",
  },
];

const steps = [
  {
    number: "01",
    title: "Configura tu programa",
    description:
      "Define los temas de liderazgo, los criterios de evaluación y el timeline de meses. Invita a tus líderes con un click.",
  },
  {
    number: "02",
    title: "Los líderes practican",
    description:
      "Cada líder accede a su desafío del mes: lee el briefing, dialoga con la IA y recibe orientación en tiempo real.",
  },
  {
    number: "03",
    title: "Mide y evoluciona",
    description:
      "Tras cada sesión se genera un Coaching Report automático. Tú ves la evolución de cada líder y del equipo completo.",
  },
];

const plans = [
  {
    name: "Starter",
    price: "Gratis",
    period: "",
    description: "Para probar la plataforma",
    tokens: "500 tokens / mes",
    features: [
      "1 programa activo",
      "Hasta 5 líderes",
      "Chat con GPT-4o",
      "Evaluación automática",
      "Historial de sesiones",
    ],
    cta: "Empezar gratis",
    href: "/auth/signup",
    highlighted: false,
  },
  {
    name: "Growth",
    price: "$49",
    period: "/ mes",
    description: "Para equipos en crecimiento",
    tokens: "5.000 tokens / mes",
    features: [
      "Programas ilimitados",
      "Hasta 25 líderes",
      "Acceso a Claude Sonnet",
      "Analytics avanzados",
      "Soporte prioritario",
    ],
    cta: "Comenzar prueba",
    href: "/auth/signup",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "Para grandes organizaciones",
    tokens: "Tokens a medida",
    features: [
      "Todo lo de Growth",
      "Líderes ilimitados",
      "SSO / SAML",
      "Onboarding dedicado",
      "SLA garantizado",
    ],
    cta: "Contactar ventas",
    href: "mailto:hola@leaderbot.ai",
    highlighted: false,
  },
];

// ── Component ─────────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0f1117] text-[#e8e9ed] overflow-x-hidden">

      {/* ── Navbar ── */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#0f1117]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1e6deb] flex items-center justify-center text-white font-bold text-sm">
              LB
            </div>
            <span className="font-semibold text-lg">LeaderBot</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm text-[#8b8fa3]">
            <a href="#features" className="hover:text-white transition-colors">Características</a>
            <a href="#how" className="hover:text-white transition-colors">Cómo funciona</a>
            <a href="#pricing" className="hover:text-white transition-colors">Planes</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="text-sm text-[#8b8fa3] hover:text-white transition-colors px-3 py-1.5"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/auth/signup"
              className="text-sm bg-[#1e6deb] hover:bg-[#1a5fd4] text-white px-4 py-2 rounded-lg transition-colors font-medium"
            >
              Comenzar gratis
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative pt-32 pb-24 px-6">
        {/* Background glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-[#1e6deb]/10 rounded-full blur-[120px]" />
          <div className="absolute top-20 left-1/4 w-[300px] h-[300px] bg-purple-500/5 rounded-full blur-[80px]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-[#1e6deb]/10 border border-[#1e6deb]/20 rounded-full px-4 py-1.5 text-sm text-[#4d94ff] mb-8">
            <span className="w-1.5 h-1.5 bg-[#4d94ff] rounded-full animate-pulse" />
            Powered by GPT-4o + Claude Sonnet
          </div>

          <h1 className="text-5xl md:text-6xl font-bold leading-tight mb-6 tracking-tight">
            Desarrolla líderes con{" "}
            <span className="bg-gradient-to-r from-[#4d94ff] to-[#a78bfa] bg-clip-text text-transparent">
              inteligencia artificial
            </span>
          </h1>

          <p className="text-xl text-[#8b8fa3] max-w-2xl mx-auto mb-10 leading-relaxed">
            LeaderBot transforma el potencial de tus líderes con coaching conversacional con IA,
            evaluaciones automáticas y programas de desarrollo estructurados. Todo en una plataforma.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/auth/signup"
              className="flex items-center gap-2 bg-[#1e6deb] hover:bg-[#1a5fd4] text-white px-7 py-3.5 rounded-xl font-semibold text-base transition-all hover:shadow-lg hover:shadow-[#1e6deb]/25 hover:-translate-y-0.5"
            >
              Empezar gratis
              <IconArrow />
            </Link>
            <Link
              href="/auth/login"
              className="flex items-center gap-2 bg-[#1a1f2e] hover:bg-[#1e2436] border border-white/8 text-[#e8e9ed] px-7 py-3.5 rounded-xl font-semibold text-base transition-all hover:-translate-y-0.5"
            >
              Iniciar sesión
            </Link>
          </div>

          <p className="mt-5 text-sm text-[#6b6f82]">
            Sin tarjeta de crédito · 500 tokens gratis al registrarte
          </p>
        </div>

        {/* Hero image / mockup */}
        <div className="relative max-w-5xl mx-auto mt-16">
          <div className="rounded-2xl border border-white/8 bg-[#1a1f2e] overflow-hidden shadow-2xl shadow-black/50">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/6 bg-[#141820]">
              <div className="w-3 h-3 rounded-full bg-[#ef4444]/60" />
              <div className="w-3 h-3 rounded-full bg-[#f59e0b]/60" />
              <div className="w-3 h-3 rounded-full bg-[#22c55e]/60" />
              <div className="flex-1 mx-4 bg-[#0f1117] rounded-md px-3 py-1 text-xs text-[#6b6f82] text-center">
                app.leaderbot.ai/lider/dashboard
              </div>
            </div>
            {/* Mock dashboard */}
            <div className="p-6 grid grid-cols-3 gap-4">
              <div className="col-span-2 space-y-4">
                <div className="bg-[#141820] rounded-xl p-4 border border-white/5">
                  <div className="text-xs text-[#6b6f82] mb-2">Desafío del mes</div>
                  <div className="text-sm font-medium mb-3">Comunicación efectiva en equipos remotos</div>
                  <div className="flex gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-[#1e6deb]/30">
                      <div className="h-full w-3/4 rounded-full bg-[#1e6deb]" />
                    </div>
                    <span className="text-xs text-[#6b6f82]">75%</span>
                  </div>
                </div>
                <div className="bg-[#141820] rounded-xl p-4 border border-white/5 space-y-2">
                  <div className="flex gap-3">
                    <div className="w-7 h-7 rounded-full bg-[#1e6deb]/20 flex-shrink-0" />
                    <div className="flex-1 bg-[#1e6deb]/10 rounded-lg rounded-tl-none p-2.5 text-xs text-[#8b8fa3]">
                      Tu equipo lleva 3 semanas sin reunirse presencialmente. ¿Cómo abordas la situación?
                    </div>
                  </div>
                  <div className="flex gap-3 justify-end">
                    <div className="flex-1 bg-[#1a1f2e] rounded-lg rounded-tr-none p-2.5 text-xs border border-white/5">
                      Organizaría una videollamada de team building primero para reconectar…
                    </div>
                    <div className="w-7 h-7 rounded-full bg-[#22c55e]/20 flex-shrink-0" />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="bg-[#141820] rounded-xl p-4 border border-white/5">
                  <div className="text-xs text-[#6b6f82] mb-3">Última sesión</div>
                  <div className="text-2xl font-bold text-[#22c55e] mb-1">87</div>
                  <div className="text-xs text-[#6b6f82]">puntos</div>
                </div>
                <div className="bg-[#141820] rounded-xl p-4 border border-white/5">
                  <div className="text-xs text-[#6b6f82] mb-2">Progreso</div>
                  {["Comunicación", "Empatía", "Decisión"].map((label, i) => (
                    <div key={label} className="mb-2">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#8b8fa3]">{label}</span>
                        <span className="text-[#6b6f82]">{[82, 91, 74][i]}%</span>
                      </div>
                      <div className="h-1 rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-[#1e6deb]"
                          style={{ width: `${[82, 91, 74][i]}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* Glow under mockup */}
          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-3/4 h-16 bg-[#1e6deb]/15 blur-2xl rounded-full" />
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Todo lo que necesitas para desarrollar líderes
            </h2>
            <p className="text-[#8b8fa3] text-lg max-w-xl mx-auto">
              Una plataforma completa que combina lo mejor de la IA con las mejores prácticas de desarrollo de liderazgo.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className={`relative rounded-2xl border ${f.border} bg-gradient-to-br ${f.color} p-6 overflow-hidden group hover:-translate-y-1 transition-transform duration-200`}
              >
                <div className={`inline-flex p-3 rounded-xl ${f.iconBg} mb-4`}>
                  {f.icon}
                </div>
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-[#8b8fa3] text-sm leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how" className="py-24 px-6 bg-[#0a0b10]/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">¿Cómo funciona?</h2>
            <p className="text-[#8b8fa3] text-lg">Tres pasos para transformar tu equipo de liderazgo.</p>
          </div>

          <div className="relative">
            {/* Connector line */}
            <div className="absolute left-8 top-12 bottom-12 w-px bg-gradient-to-b from-[#1e6deb]/50 via-[#1e6deb]/20 to-transparent hidden md:block" />

            <div className="space-y-8">
              {steps.map((step, i) => (
                <div key={step.number} className="flex gap-6 items-start">
                  <div className="relative flex-shrink-0">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-lg border ${
                      i === 0
                        ? "bg-[#1e6deb]/20 border-[#1e6deb]/40 text-[#4d94ff]"
                        : "bg-[#1a1f2e] border-white/8 text-[#6b6f82]"
                    }`}>
                      {step.number}
                    </div>
                  </div>
                  <div className="flex-1 pt-3 pb-8">
                    <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                    <p className="text-[#8b8fa3] leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Planes simples y transparentes</h2>
            <p className="text-[#8b8fa3] text-lg">Empieza gratis, escala cuando lo necesites.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-2xl p-6 flex flex-col ${
                  plan.highlighted
                    ? "bg-[#1e6deb] border-2 border-[#4d94ff]/50 shadow-xl shadow-[#1e6deb]/20"
                    : "bg-[#1a1f2e] border border-white/8"
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white text-[#1e6deb] text-xs font-bold px-3 py-1 rounded-full">
                    POPULAR
                  </div>
                )}
                <div className="mb-6">
                  <div className={`text-sm font-medium mb-1 ${plan.highlighted ? "text-blue-100" : "text-[#8b8fa3]"}`}>
                    {plan.name}
                  </div>
                  <div className="flex items-end gap-1 mb-1">
                    <span className={`text-4xl font-bold ${plan.highlighted ? "text-white" : "text-[#e8e9ed]"}`}>
                      {plan.price}
                    </span>
                    {plan.period && (
                      <span className={`text-sm pb-1 ${plan.highlighted ? "text-blue-200" : "text-[#6b6f82]"}`}>
                        {plan.period}
                      </span>
                    )}
                  </div>
                  <div className={`text-xs ${plan.highlighted ? "text-blue-100/80" : "text-[#6b6f82]"}`}>
                    {plan.tokens}
                  </div>
                </div>

                <ul className="space-y-3 flex-1 mb-8">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2.5 text-sm">
                      <span className={plan.highlighted ? "text-blue-200" : "text-[#22c55e]"}>
                        <IconCheck />
                      </span>
                      <span className={plan.highlighted ? "text-blue-50" : "text-[#8b8fa3]"}>{feat}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.href}
                  className={`w-full text-center py-3 rounded-xl font-semibold text-sm transition-all ${
                    plan.highlighted
                      ? "bg-white text-[#1e6deb] hover:bg-blue-50"
                      : "bg-[#0f1117] hover:bg-[#141820] border border-white/8 text-[#e8e9ed]"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="relative rounded-2xl bg-gradient-to-br from-[#1e6deb]/20 to-purple-500/10 border border-[#1e6deb]/20 p-12 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-[#1e6deb]/5 to-transparent" />
            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                ¿Listo para transformar tu equipo?
              </h2>
              <p className="text-[#8b8fa3] text-lg mb-8">
                Únete a las empresas que ya desarrollan sus líderes con IA. Empieza hoy, gratis.
              </p>
              <Link
                href="/auth/signup"
                className="inline-flex items-center gap-2 bg-[#1e6deb] hover:bg-[#1a5fd4] text-white px-8 py-4 rounded-xl font-semibold text-base transition-all hover:shadow-lg hover:shadow-[#1e6deb]/30 hover:-translate-y-0.5"
              >
                Comenzar gratis ahora
                <IconArrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/5 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-[#1e6deb] flex items-center justify-center text-white font-bold text-xs">
              LB
            </div>
            <span className="font-semibold">LeaderBot</span>
          </div>
          <p className="text-sm text-[#6b6f82]">
            © {new Date().getFullYear()} LeaderBot. Todos los derechos reservados.
          </p>
          <div className="flex gap-6 text-sm text-[#6b6f82]">
            <Link href="/auth/login" className="hover:text-white transition-colors">Iniciar sesión</Link>
            <Link href="/auth/signup" className="hover:text-white transition-colors">Registrarse</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
