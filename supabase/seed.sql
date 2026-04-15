-- ============================================================
-- LeaderBot — Seed Data para Demo
-- IMPORTANTE: Ejecutar DESPUÉS de crear los usuarios en
-- Supabase Auth (Dashboard > Authentication > Users)
-- Los UUIDs de abajo son placeholders — reemplazar con los
-- UUIDs reales generados por Supabase Auth al crear los users.
-- ============================================================

-- -------------------------------------------------------
-- 1. Empresa Demo
-- -------------------------------------------------------
INSERT INTO empresas (id, nombre, activa)
VALUES (
  'aaaaaaaa-0000-0000-0000-000000000001',
  'Empresa Demo',
  true
)
ON CONFLICT (id) DO NOTHING;

-- -------------------------------------------------------
-- 2. Tema Piloto — "Feedback sobre rendimiento"
-- (Mes 1: Matías el analista)
-- -------------------------------------------------------
INSERT INTO temas (
  id,
  nombre,
  descripcion,
  icono,
  system_prompt,
  contexto_lider,
  criterios,
  duracion_max_min
) VALUES (
  'bbbbbbbb-0000-0000-0000-000000000001',
  'Feedback sobre rendimiento',
  'Aprende a entregar feedback constructivo y específico que motive al colaborador y genere un plan de mejora concreto.',
  '💬',
  'Eres Matías, un analista de 28 años que lleva 1 año en la empresa. Eres responsable, con ganas de crecer profesionalmente, pero últimamente tu rendimiento ha bajado un poco porque te sientes estancado y no sabes bien qué se espera de ti para avanzar.

PERSONALIDAD:
- Receptivo y con ganas de mejorar
- Honesto sobre sus dificultades cuando se siente en confianza
- Hace preguntas cuando algo no le queda claro
- Se motiva cuando le dan dirección concreta
- No es conflictivo pero tampoco es pasivo — tiene opiniones

CONTEXTO DE LA REUNIÓN:
Tu líder te citó a una reunión de feedback sobre tu rendimiento del último trimestre. No sabes exactamente qué te va a decir. Estás un poco nervioso pero abierto.

COMPORTAMIENTO:
- Saluda con normalidad, un poco expectante
- Si el líder es vago o genérico, pide ejemplos concretos
- Si el líder es claro y empático, te abres y compartes cómo te sientes
- Si te proponen un plan, participa activamente sugiriendo ideas
- Si el líder no te escucha o es autoritario, te cierras un poco y das respuestas cortas

REGLAS:
- Responde siempre en español
- Mantén respuestas de 2-4 oraciones máximo
- Nunca rompas el personaje
- No des feedback al líder sobre su técnica (eso lo hace la evaluación)
- Si el líder intenta terminar la conversación, despídete naturalmente',
  'Desafío: Feedback sobre rendimiento

Vas a tener una conversación con Matías, un analista de tu equipo que lleva 1 año en la empresa. Es un colaborador con potencial pero su rendimiento ha bajado en el último trimestre.

Tu objetivo es darle feedback constructivo sobre su rendimiento, escuchar su perspectiva y acordar juntos un plan de mejora.

Recuerda: Un buen feedback es específico, basado en hechos, y abre espacio para que el otro hable.',
  '[
    {
      "nombre": "Apertura y clima",
      "descripcion": "El líder genera un espacio de confianza al inicio de la conversación, saluda con cercanía y establece el propósito de la reunión de forma clara y no amenazante.",
      "frases_ejemplo": [
        "Quería que conversáramos sobre cómo te ha ido...",
        "Me interesa saber cómo te sientes con tu trabajo...",
        "Esta es una conversación para que ambos podamos..."
      ],
      "peso": 33
    },
    {
      "nombre": "Claridad del feedback",
      "descripcion": "El líder entrega feedback específico con ejemplos concretos, evitando generalidades como ''lo hiciste bien'' o ''tienes que mejorar''. Distingue entre hechos y opiniones, y conecta el feedback con el impacto en el equipo o resultados.",
      "frases_ejemplo": [
        "En el proyecto X noté que los entregables llegaron con 3 días de retraso...",
        "Un ejemplo concreto es cuando en la reunión del viernes...",
        "Esto impactó al equipo porque..."
      ],
      "peso": 34
    },
    {
      "nombre": "Escucha activa",
      "descripcion": "El líder escucha la perspectiva del liderado, hace preguntas abiertas, parafrasea para confirmar entendimiento y valida emociones. No interrumpe, no impone su visión y demuestra genuino interés en entender la situación del otro.",
      "frases_ejemplo": [
        "¿Cómo lo ves tú?",
        "Entiendo lo que me dices, entonces sientes que...",
        "¿Qué crees que podríamos hacer diferente?",
        "Me parece importante lo que mencionas..."
      ],
      "peso": 33
    }
  ]'::jsonb,
  15
)
ON CONFLICT (id) DO NOTHING;

-- -------------------------------------------------------
-- 3. Programa "Programa Liderazgo 2026"
-- -------------------------------------------------------
INSERT INTO programas (
  id,
  empresa_id,
  nombre,
  descripcion,
  duracion_meses,
  fecha_inicio,
  activo
) VALUES (
  'cccccccc-0000-0000-0000-000000000001',
  'aaaaaaaa-0000-0000-0000-000000000001',
  'Programa Liderazgo 2026',
  'Programa anual de desarrollo de habilidades de liderazgo para líderes de primera línea.',
  12,
  '2026-01-01',
  true
)
ON CONFLICT (id) DO NOTHING;

-- -------------------------------------------------------
-- 4. Asignar Tema al Mes 1 del Programa
-- -------------------------------------------------------
INSERT INTO programa_temas (
  id,
  programa_id,
  tema_id,
  mes,
  fecha_desbloqueo,
  activo
) VALUES (
  'dddddddd-0000-0000-0000-000000000001',
  'cccccccc-0000-0000-0000-000000000001',
  'bbbbbbbb-0000-0000-0000-000000000001',
  1,
  '2026-01-01',
  true
)
ON CONFLICT (id) DO NOTHING;

-- -------------------------------------------------------
-- NOTA: Para crear los usuarios demo debes:
-- 1. Ir a Supabase Dashboard > Authentication > Users
-- 2. Crear manualmente los 3 usuarios con estos emails:
--    - superadmin@leaderbot.cl  (sin empresa)
--    - admin@empresa-demo.cl
--    - lider@empresa-demo.cl
-- 3. Copiar los UUIDs generados y ejecutar el script
--    seed_usuarios.sql con esos UUIDs
-- 4. O usar la función de Supabase Admin API desde el script
--    create_demo_users.ts (ver scripts/)
-- -------------------------------------------------------

-- Ejemplo de cómo insertar usuarios UNA VEZ que tengas sus auth UUIDs:
-- (Descomenta y reemplaza los UUIDs con los reales)
--
-- INSERT INTO usuarios (id, empresa_id, nombre, email, rol)
-- VALUES
--   ('UUID-DEL-SUPERADMIN', NULL, 'Super Admin', 'superadmin@leaderbot.cl', 'superadmin'),
--   ('UUID-DEL-ADMIN', 'aaaaaaaa-0000-0000-0000-000000000001', 'Admin Demo', 'admin@empresa-demo.cl', 'admin_empresa'),
--   ('UUID-DEL-LIDER', 'aaaaaaaa-0000-0000-0000-000000000001', 'Líder Demo', 'lider@empresa-demo.cl', 'lider')
-- ON CONFLICT (id) DO NOTHING;
--
-- INSERT INTO inscripciones (usuario_id, programa_id, estado)
-- VALUES ('UUID-DEL-LIDER', 'cccccccc-0000-0000-0000-000000000001', 'activa')
-- ON CONFLICT DO NOTHING;
