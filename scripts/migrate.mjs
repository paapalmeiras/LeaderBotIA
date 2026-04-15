/**
 * LeaderBot — Migration Runner
 * Conecta directo a Supabase y ejecuta las migraciones en orden.
 * Uso: node scripts/migrate.mjs
 */

import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { createInterface } from "readline";
import { execSync } from "child_process";

const __dir = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dir, "..");

// ── Leer .env.local ──────────────────────────────────────────
function loadEnv() {
  const path = join(ROOT, ".env.local");
  const env = {};
  for (const line of readFileSync(path, "utf-8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return env;
}

const env = loadEnv();
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const projectRef = SUPABASE_URL?.replace("https://", "").split(".")[0];

const MIGRATION_FILES = [
  "supabase/migrations/20240101000001_initial_schema.sql",
  "supabase/migrations/20240101000002_rls_policies.sql",
  "supabase/migrations/20240101000003_functions.sql",
  "supabase/migrations/20240101000004_planes_tokens.sql",
  "supabase/migrations/20240101000005_storage_bucket.sql",
  "supabase/seed.sql",
];

// ── Instalar pg si falta ──────────────────────────────────────
async function ensurePg() {
  try {
    const mod = await import("pg");
    return mod.default ?? mod;
  } catch {
    console.log("📦 Instalando pg...");
    execSync("npm install pg", { cwd: ROOT, stdio: "inherit" });
    const mod = await import("pg");
    return mod.default ?? mod;
  }
}

// ── Pedir input ───────────────────────────────────────────────
function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => rl.question(question, (a) => { rl.close(); res(a.trim()); }));
}

// ── Main ──────────────────────────────────────────────────────
async function main() {
  console.log("🚀 LeaderBot — Migration Runner");
  console.log(`📦 Proyecto: ${projectRef}\n`);

  // Leer password desde variable de entorno o pedir interactivo como fallback
  let password = env.DB_PASSWORD ?? process.env.DB_PASSWORD ?? "";

  if (!password) {
    console.log("Necesito el Database Password de tu proyecto Supabase.");
    console.log(`→ Encuéntralo en: https://supabase.com/dashboard/project/${projectRef}/settings/database`);
    console.log("  (o agrégalo como DB_PASSWORD en .env.local para no pedirlo cada vez)\n");
    password = await ask("Database Password: ");
  } else {
    console.log("🔑 Usando DB_PASSWORD desde .env.local\n");
  }

  if (!password) {
    console.log("\n❌ Sin password. Abre el SQL Editor y ejecuta los archivos manualmente:");
    console.log(`   https://supabase.com/dashboard/project/${projectRef}/sql/new\n`);
    MIGRATION_FILES.forEach((f, i) => console.log(`   ${i + 1}. ${f}`));
    process.exit(1);
  }

  const pg = await ensurePg();
  const { Client } = pg;

  // Conexión directa a la DB (no pooler)
  const connectionString =
    `postgresql://postgres:${encodeURIComponent(password)}` +
    `@db.${projectRef}.supabase.co:5432/postgres`;

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });

  try {
    process.stdout.write("🔌 Conectando...");
    await client.connect();
    console.log(" ✅\n");
  } catch (err) {
    console.log(" ❌");
    console.error(`Error de conexión: ${err.message}`);
    console.log("\nVerifica el password en Settings → Database → 'Database password'.");
    process.exit(1);
  }

  let ok = 0;
  let fail = 0;

  for (const file of MIGRATION_FILES) {
    const fullPath = join(ROOT, file);
    const label = file.split("/").pop();

    if (!existsSync(fullPath)) {
      console.log(`⚠️  ${label} — archivo no encontrado, saltando`);
      continue;
    }

    const sql = readFileSync(fullPath, "utf-8");
    process.stdout.write(`⏳ ${label}...`);

    try {
      await client.query(sql);
      console.log(" ✅");
      ok++;
    } catch (err) {
      console.log(` ❌\n   ${err.message}`);
      fail++;
    }
  }

  await client.end();

  console.log(`\n${"─".repeat(50)}`);
  console.log(`✅ ${ok} archivos OK  |  ❌ ${fail} con error`);

  if (fail === 0) {
    console.log("\n🎉 ¡Base de datos lista! Puedes iniciar el servidor:");
    console.log("   npm run dev\n");
  } else {
    console.log("\n⚠️  Algunos archivos fallaron. Revisa los errores arriba.");
    console.log("   Si son errores de 'already exists', probablemente ya estaban aplicados.\n");
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
