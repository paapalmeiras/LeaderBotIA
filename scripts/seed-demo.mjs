/**
 * LeaderBot — Seed Demo
 * Crea datos de demostración completos en Supabase:
 *   - 1 empresa
 *   - 4 usuarios (superadmin, admin_empresa, 3 líderes)
 *   - 4 temas con criterios y system prompts
 *   - 1 programa con 4 temas asignados
 *   - Inscripciones de los 3 líderes
 *   - Sesiones completadas con informes simulados
 *   - Progreso mensual
 *
 * Uso: node scripts/seed-demo.mjs
 * Requiere: NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local
 */

import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";

const __dir = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dir, "..");

// ── Leer .env.local ──────────────────────────────────────────
function loadEnv() {
  const env = {};
  for (const line of readFileSync(join(ROOT, ".env.local"), "utf-8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return env;
}

const env = loadEnv();
const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// ── UUIDs fijos para reproducibilidad ────────────────────────
const IDS = {
  empresa:     "aaaaaaaa-0000-0000-0000-000000000001",
  superadmin:  "aaaaaaaa-0000-0000-0000-000000000010",
  admin:       "aaaaaaaa-0000-0000-0000-000000000020",
  lider1:      "aaaaaaaa-0000-0000-0000-000000000031",
  lider2:      "aaaaaaaa-0000-0000-0000-000000000032",
  lider3:      "aaaaaaaa-0000-0000-0000-000000000033",
  tema1:       "bbbbbbbb-0000-0000-0000-000000000001",
  tema2:       "bbbbbbbb-0000-0000-0000-000000000002",
  tema3:       "bbbbbbbb-0000-0000-0000-000000000003",
  tema4:       "bbbbbbbb-0000-0000-0000-000000000004",
  programa:    "cccccccc-0000-0000-0000-000000000001",
  pt1:         "dddddddd-0000-0000-0000-000000000001",
  pt2:         "dddddddd-0000-0000-0000-000000000002",
  pt3:         "dddddddd-0000-0000-0000-000000000003",
  pt4:         "dddddddd-0000-0000-0000-000000000004",
};

function ok(label) { console.log(`  ✅ ${label}`); }
function fail(label, err) { console.error(`  ❌ ${label}: ${err?.message ?? err}`); }

// ── Helpers ───────────────────────────────────────────────────
async function upsertAuthUser(id, email, nombre, rol) {
  // Intentar crear
  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    user_metadata: { nombre, rol },
    email,
    password: "LeaderBot2026!",
    email_confirm: true,
  });

  if (!createErr && created?.user?.id) return created.user.id;

  if (createErr && !createErr.message.toLowerCase().includes("already")) {
    fail(`Auth user ${email}`, createErr);
    return null;
  }

  // Usuario ya existe — buscarlo paginando
  let page = 1;
  while (true) {
    const { data: list } = await supabase.auth.admin.listUsers({ page, perPage: 100 });
    const found = list?.users?.find((u) => u.email === email);
    if (found) return found.id;
    if (!list?.users?.length || list.users.length < 100) break;
    page++;
  }
  fail(`Auth user ${email}`, "no encontrado tras creación");
  return null;
}

function informe(puntajeGlobal, criterios) {
  return {
    puntaje_global: puntajeGlobal,
    resumen: `El líder demostró un desempeño ${puntajeGlobal >= 7 ? "destacado" : puntajeGlobal >= 5 ? "adecuado" : "con oportunidades de mejora"} durante la conversación. ${puntajeGlobal >= 7 ? "Logró establecer un clima de confianza y entregar feedback concreto con ejemplos específicos." : "Mostró intenciones claras pero puede mejorar la especificidad del feedback y la escucha activa."}`,
    criterios: criterios.map((c) => ({
      nombre: c.nombre,
      puntaje: c.puntaje,
      feedback: c.feedback,
    })),
    fortalezas: [
      "Generó un espacio inicial de confianza con el liderado",
      "Usó ejemplos concretos en al menos una instancia",
    ],
    areas_mejora: [
      "Profundizar en la escucha activa antes de proponer soluciones",
      "Hacer más preguntas abiertas para involucrar al liderado",
    ],
    recomendaciones: [
      "Practicar la técnica SBI (Situación-Comportamiento-Impacto) para estructurar el feedback",
      "Dejar más espacio de silencio para que el liderado elabore sus respuestas",
    ],
  };
}

// ── Main ──────────────────────────────────────────────────────
async function main() {
  console.log("\n🚀 LeaderBot — Seed Demo\n");
  console.log(`📦 URL: ${env.NEXT_PUBLIC_SUPABASE_URL}\n`);

  // ── 1. Empresa ────────────────────────────────────────────
  console.log("1. Empresa...");
  const { error: e1 } = await supabase.from("empresas").upsert({
    id: IDS.empresa,
    nombre: "Empresa Demo SpA",
    activa: true,
  }, { onConflict: "id" });
  e1 ? fail("Empresa", e1) : ok("Empresa Demo SpA");

  // ── 2. Auth users ─────────────────────────────────────────
  console.log("\n2. Usuarios Auth...");
  const usuarios = [
    { key: "superadmin", email: "superadmin@leaderbot.com",   nombre: "Super Admin",   rol: "superadmin",    empresa: null },
    { key: "admin",      email: "admin@empresa-demo.com",     nombre: "Carolina Muñoz",rol: "admin_empresa", empresa: IDS.empresa },
    { key: "lider1",     email: "ana.gomez@empresa-demo.cl", nombre: "Ana Gómez",     rol: "lider",         empresa: IDS.empresa },
    { key: "lider2",     email: "pedro.silva@empresa-demo.cl",nombre:"Pedro Silva",   rol: "lider",         empresa: IDS.empresa },
    { key: "lider3",     email: "maria.rojas@empresa-demo.cl",nombre:"María Rojas",   rol: "lider",         empresa: IDS.empresa },
  ];

  const realIds = {};
  for (const u of usuarios) {
    const uid = await upsertAuthUser(IDS[u.key], u.email, u.nombre, u.rol);
    if (uid) {
      realIds[u.key] = uid;
      ok(`${u.email} → ${uid}`);
    }
  }

  // ── 3. Tabla usuarios ─────────────────────────────────────
  console.log("\n3. Tabla usuarios...");
  for (const u of usuarios) {
    const uid = realIds[u.key];
    if (!uid) { fail(`usuarios row ${u.email}`, "sin uid"); continue; }
    const { error } = await supabase.from("usuarios").upsert({
      id: uid,
      nombre: u.nombre,
      email: u.email,
      rol: u.rol,
      empresa_id: u.empresa,
      activo: true,
    }, { onConflict: "id" });
    error ? fail(`usuarios ${u.email}`, error) : ok(u.nombre);
  }

  // ── 4. Temas ──────────────────────────────────────────────
  console.log("\n4. Temas...");
  const temas = [
    {
      id: IDS.tema1,
      nombre: "Feedback sobre rendimiento",
      descripcion: "Aprende a entregar feedback constructivo que motive y genere planes de mejora concretos.",
      icono: "💬",
      duracion_max_min: 15,
      criterios: [
        { nombre: "Apertura y clima", descripcion: "Genera espacio de confianza al inicio.", frases_ejemplo: ["Quería que conversáramos sobre cómo te ha ido..."], peso: 33 },
        { nombre: "Claridad del feedback", descripcion: "Entrega feedback específico con ejemplos.", frases_ejemplo: ["En el proyecto X noté que..."], peso: 34 },
        { nombre: "Escucha activa", descripcion: "Escucha la perspectiva del liderado.", frases_ejemplo: ["¿Cómo lo ves tú?", "Entiendo lo que me dices..."], peso: 33 },
      ],
      system_prompt: `Eres Matías, analista de 28 años, 1 año en la empresa. Rendimiento bajó porque te sientes estancado.

PERSONALIDAD: Receptivo, honesto en confianza, hace preguntas, se motiva con dirección concreta.

CONTEXTO: Tu líder te citó a una reunión de feedback. Estás nervioso pero abierto.

COMPORTAMIENTO:
- Si el líder es vago, pide ejemplos concretos
- Si es claro y empático, te abres y compartes cómo te sientes
- Si proponen un plan, participas activamente
- Si no te escucha, das respuestas cortas

REGLAS: Responde en español. 2-4 oraciones máximo. Nunca rompas el personaje.`,
      contexto_lider: "Vas a conversar con Matías, analista de tu equipo con bajón de rendimiento el último trimestre. Objetivo: dar feedback constructivo y acordar un plan de mejora juntos.",
    },
    {
      id: IDS.tema2,
      nombre: "Delegación efectiva",
      descripcion: "Practica cómo delegar tareas con claridad, confianza y seguimiento adecuado.",
      icono: "🎯",
      duracion_max_min: 15,
      criterios: [
        { nombre: "Claridad de la tarea", descripcion: "Explica qué, para cuándo y con qué recursos.", frases_ejemplo: ["Lo que necesito es que...", "El plazo es..."], peso: 35 },
        { nombre: "Confianza en el liderado", descripcion: "Demuestra confianza sin microgestionar.", frases_ejemplo: ["Sé que puedes manejarlo", "Tienes autonomía para..."], peso: 35 },
        { nombre: "Plan de seguimiento", descripcion: "Acuerda cómo y cuándo se revisará el avance.", frases_ejemplo: ["¿Cómo prefieres que te dé seguimiento?", "Revisemos el viernes..."], peso: 30 },
      ],
      system_prompt: `Eres Sofía, diseñadora senior de 32 años. Llevas 3 años en la empresa y eres muy capaz pero a veces sientes que tu líder no te da suficiente autonomía.

PERSONALIDAD: Proactiva, creativa, directa. Te molesta cuando te micromanagean pero agradeces claridad.

CONTEXTO: Tu líder quiere asignarte un proyecto nuevo importante.

COMPORTAMIENTO:
- Si el líder da instrucciones claras y confía en ti, respondes con entusiasmo
- Si intenta controlarlo todo, preguntas sobre tu nivel de autonomía
- Si el seguimiento propuesto es excesivo, lo mencionas amablemente

REGLAS: Responde en español. 2-4 oraciones. Nunca rompas el personaje.`,
      contexto_lider: "Necesitas delegar a Sofía el diseño completo de la campaña del próximo trimestre. Es tu primera vez delegándole un proyecto de esta magnitud.",
    },
    {
      id: IDS.tema3,
      nombre: "Conversaciones difíciles",
      descripcion: "Aprende a abordar conflictos interpersonales y situaciones incómodas con empatía y directness.",
      icono: "🤝",
      duracion_max_min: 20,
      criterios: [
        { nombre: "Apertura directa y empática", descripcion: "Plantea el tema sin rodeos pero con empatía.", frases_ejemplo: ["Necesito hablar contigo sobre algo que me preocupa..."], peso: 34 },
        { nombre: "Gestión emocional", descripcion: "Mantiene la calma y valida las emociones del otro.", frases_ejemplo: ["Entiendo que puede ser incómodo...", "¿Cómo te sientes con esto?"], peso: 33 },
        { nombre: "Búsqueda de solución conjunta", descripcion: "Orienta la conversación hacia acuerdos y próximos pasos.", frases_ejemplo: ["¿Qué propones para mejorar esto?", "¿Cómo podemos avanzar juntos?"], peso: 33 },
      ],
      system_prompt: `Eres Roberto, 45 años, jefe de área con muchos años en la empresa. Hay tensión con un colega y tu líder quiere hablarlo contigo.

PERSONALIDAD: Defensivo al inicio, tiende a justificarse. Con el tiempo, si el líder es empático, baja la guardia.

CONTEXTO: Sabes que hubo una queja sobre tu comportamiento en reuniones.

COMPORTAMIENTO:
- Al inicio niegas o minimizas el problema
- Si el líder escucha genuinamente, te abres
- Si sientes que te atacan, te pones más defensivo
- Con empatía real, terminas dispuesto a buscar soluciones

REGLAS: Español. 2-4 oraciones. No rompas el personaje.`,
      contexto_lider: "Roberto tuvo un conflicto con un colega en una reunión. Varios miembros del equipo lo comentaron. Necesitas hablar con él sobre el impacto en el equipo.",
    },
    {
      id: IDS.tema4,
      nombre: "Motivación y reconocimiento",
      descripcion: "Descubre cómo reconocer logros y motivar a tu equipo de forma auténtica y personalizada.",
      icono: "🌱",
      duracion_max_min: 12,
      criterios: [
        { nombre: "Especificidad del reconocimiento", descripcion: "El reconocimiento es concreto y basado en hechos.", frases_ejemplo: ["Quería destacar específicamente que...", "Lo que hiciste en X marcó la diferencia porque..."], peso: 40 },
        { nombre: "Conexión con el propósito", descripcion: "Vincula el logro con el impacto en el equipo o empresa.", frases_ejemplo: ["Esto importa porque...", "El equipo pudo avanzar gracias a..."], peso: 30 },
        { nombre: "Escucha de necesidades", descripcion: "Pregunta qué necesita el liderado para seguir creciendo.", frases_ejemplo: ["¿Qué te gustaría aprender ahora?", "¿En qué área quieres crecer?"], peso: 30 },
      ],
      system_prompt: `Eres Valentina, 26 años, recién llegada al equipo hace 6 meses. Trabajaste muy duro en un proyecto y lo entregaste antes del plazo.

PERSONALIDAD: Entusiasta, busca reconocimiento y dirección. Te importa mucho aprender y crecer.

CONTEXTO: Tu líder te llamó para hablar de tu desempeño reciente.

COMPORTAMIENTO:
- Si el reconocimiento es genérico, preguntas qué hiciste bien específicamente
- Si es concreto y conectado con el impacto, te iluminas
- Si te preguntan qué necesitas para crecer, tienes ideas claras sobre lo que quieres aprender

REGLAS: Español. 2-4 oraciones. No rompas el personaje.`,
      contexto_lider: "Valentina entregó un proyecto importante antes del plazo y con muy buena calidad. Es tu oportunidad de reconocerla bien y entender cómo seguir motivándola.",
    },
  ];

  for (const t of temas) {
    const { error } = await supabase.from("temas").upsert({
      id: t.id,
      nombre: t.nombre,
      descripcion: t.descripcion,
      icono: t.icono,
      system_prompt: t.system_prompt,
      contexto_lider: t.contexto_lider,
      criterios: t.criterios,
      duracion_max_min: t.duracion_max_min,
    }, { onConflict: "id" });
    error ? fail(t.nombre, error) : ok(t.nombre);
  }

  // ── 5. Programa ───────────────────────────────────────────
  console.log("\n5. Programa...");
  const { error: e5 } = await supabase.from("programas").upsert({
    id: IDS.programa,
    empresa_id: IDS.empresa,
    nombre: "Programa Liderazgo 2026",
    descripcion: "Programa anual de desarrollo de habilidades de liderazgo para líderes de primera línea.",
    duracion_meses: 12,
    fecha_inicio: "2026-01-01",
    activo: true,
  }, { onConflict: "id" });
  e5 ? fail("Programa", e5) : ok("Programa Liderazgo 2026");

  // ── 6. Programa temas ─────────────────────────────────────
  console.log("\n6. Programa temas...");
  const programaTemas = [
    { id: IDS.pt1, programa_id: IDS.programa, tema_id: IDS.tema1, mes: 1, fecha_desbloqueo: "2026-01-01" },
    { id: IDS.pt2, programa_id: IDS.programa, tema_id: IDS.tema2, mes: 2, fecha_desbloqueo: "2026-02-01" },
    { id: IDS.pt3, programa_id: IDS.programa, tema_id: IDS.tema3, mes: 3, fecha_desbloqueo: "2026-03-01" },
    { id: IDS.pt4, programa_id: IDS.programa, tema_id: IDS.tema4, mes: 4, fecha_desbloqueo: "2026-04-01" },
  ];

  for (const pt of programaTemas) {
    const { error } = await supabase.from("programa_temas").upsert(pt, { onConflict: "id" });
    error ? fail(`Mes ${pt.mes}`, error) : ok(`Mes ${pt.mes} → tema asignado`);
  }

  // ── 7. Inscripciones ──────────────────────────────────────
  console.log("\n7. Inscripciones...");
  for (const key of ["lider1", "lider2", "lider3"]) {
    const uid = realIds[key];
    if (!uid) { fail(`Inscripción ${key}`, "sin uid"); continue; }
    const { error } = await supabase.from("inscripciones").upsert(
      { usuario_id: uid, programa_id: IDS.programa, estado: "activa" },
      { onConflict: "usuario_id,programa_id" }
    );
    error ? fail(`Inscripción ${key}`, error) : ok(`${key} inscrito`);
  }

  // ── 8. Sesiones y progreso simulados ─────────────────────
  console.log("\n8. Sesiones y progreso...");

  const criteriosTema1 = temas[0].criterios;
  const criteriosTema2 = temas[1].criterios;
  const criteriosTema3 = temas[2].criterios;

  // Datos por líder: [{ pt_id, tema_id, puntaje, criteriosPuntajes, intentos }]
  const datosLideres = {
    lider1: [
      { ptId: IDS.pt1, temaId: IDS.tema1, puntajes: [6.5, 7.8], criterios: criteriosTema1, completado: true },
      { ptId: IDS.pt2, temaId: IDS.tema2, puntajes: [8.2],       criterios: criteriosTema2, completado: true },
      { ptId: IDS.pt3, temaId: IDS.tema3, puntajes: [5.5],       criterios: criteriosTema3, completado: false },
    ],
    lider2: [
      { ptId: IDS.pt1, temaId: IDS.tema1, puntajes: [5.0, 6.0, 7.2], criterios: criteriosTema1, completado: true },
      { ptId: IDS.pt2, temaId: IDS.tema2, puntajes: [6.8],           criterios: criteriosTema2, completado: false },
    ],
    lider3: [
      { ptId: IDS.pt1, temaId: IDS.tema1, puntajes: [8.5], criterios: criteriosTema1, completado: true },
    ],
  };

  for (const [key, temasDatos] of Object.entries(datosLideres)) {
    const uid = realIds[key];
    if (!uid) continue;

    for (const td of temasDatos) {
      let mejorPuntaje = 0;

      for (let idx = 0; idx < td.puntajes.length; idx++) {
        const puntaje = td.puntajes[idx];
        mejorPuntaje = Math.max(mejorPuntaje, puntaje);

        const criteriosInforme = td.criterios.map((c, i) => {
          const base = puntaje + (i % 2 === 0 ? 0.3 : -0.3);
          const p = Math.min(10, Math.max(1, parseFloat(base.toFixed(1))));
          return {
            nombre: c.nombre,
            puntaje: p,
            feedback: p >= 7
              ? `Buen manejo de ${c.nombre.toLowerCase()}. Continúa aplicando este enfoque.`
              : `Hay oportunidad de mejorar en ${c.nombre.toLowerCase()}. Practica con más intencionalidad.`,
          };
        });

        const fechaBase = new Date("2026-01-15");
        fechaBase.setMonth(fechaBase.getMonth() + temasDatos.indexOf(td));
        fechaBase.setDate(fechaBase.getDate() + idx * 7);

        const { error: se } = await supabase.from("sesiones").insert({
          usuario_id: uid,
          tema_id: td.temaId,
          programa_tema_id: td.ptId,
          estado: "completada",
          puntaje_global: puntaje,
          duracion_segundos: Math.floor(Math.random() * 400) + 400,
          informe: informe(puntaje, criteriosInforme),
          feedback_criterios: criteriosInforme,
          transcripcion: [
            { rol: "lider", contenido: "Hola, gracias por venir. Quería hablar sobre tu trabajo este trimestre.", timestamp: fechaBase.toISOString() },
            { rol: "liderado", contenido: "Claro, gracias por el espacio. Estoy atento.", timestamp: fechaBase.toISOString() },
          ],
          created_at: fechaBase.toISOString(),
          completed_at: new Date(fechaBase.getTime() + (Math.floor(Math.random() * 400) + 400) * 1000).toISOString(),
        });

        if (se) fail(`Sesión ${key} tema ${td.temaId} #${idx + 1}`, se);
        else ok(`Sesión ${key} mes ${temasDatos.indexOf(td) + 1} #${idx + 1} — ${puntaje}`);
      }

      // Progreso mensual
      const { error: pe } = await supabase.from("progreso_mensual").upsert({
        usuario_id: uid,
        programa_tema_id: td.ptId,
        contenido_visto: true,
        mejor_puntaje: mejorPuntaje,
        intentos: td.puntajes.length,
        completado: td.completado,
      }, { onConflict: "usuario_id,programa_tema_id" });

      pe ? fail(`Progreso ${key} pt ${td.ptId}`, pe) : ok(`Progreso ${key} mes ${temasDatos.indexOf(td) + 1}`);
    }
  }

  console.log("\n" + "─".repeat(50));
  console.log("🎉 Seed completado!\n");
  console.log("Credenciales de acceso:");
  console.log("  superadmin@leaderbot.com   / LeaderBot2026!");
  console.log("  admin@empresa-demo.com     / LeaderBot2026!");
  console.log("  ana.gomez@empresa-demo.cl  / LeaderBot2026!");
  console.log("  pedro.silva@empresa-demo.cl/ LeaderBot2026!");
  console.log("  maria.rojas@empresa-demo.cl/ LeaderBot2026!\n");
}

main().catch((e) => { console.error(e); process.exit(1); });
