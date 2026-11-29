PRAGMA foreign_keys = ON;

-- Esquema inicial. No incluye conversaciones completas, audio o secretos.
CREATE TABLE schema_migrations (
  version INTEGER PRIMARY KEY,
  description TEXT NOT NULL
);
INSERT INTO schema_migrations VALUES (1, 'Memoria local y procedencia inicial');

CREATE TABLE memory_items (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN
    ('profile','routine','academic','project','episode','weather','news')),
  scope TEXT NOT NULL,
  content TEXT NOT NULL CHECK (length(trim(content)) > 0),
  source_ref TEXT NOT NULL CHECK (length(trim(source_ref)) > 0),
  evidence TEXT NOT NULL CHECK (evidence IN ('user_declared','external_verified','inferred')),
  state TEXT NOT NULL DEFAULT 'candidate' CHECK (state IN
    ('candidate','active','archived','superseded','expired')),
  sensitivity TEXT NOT NULL DEFAULT 'ordinary' CHECK (sensitivity = 'ordinary'),
  created_at INTEGER NOT NULL,
  confirmed_at INTEGER,
  review_at INTEGER,
  expires_at INTEGER,
  pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0,1)),
  CHECK (state != 'active' OR confirmed_at IS NOT NULL),
  CHECK (confirmed_at IS NULL OR confirmed_at >= created_at),
  CHECK (expires_at IS NULL OR expires_at > created_at),
  CHECK (review_at IS NULL OR review_at >= created_at),
  CHECK (category NOT IN ('episode','weather','news') OR expires_at IS NOT NULL)
);

-- Varios padres por resumen. El servicio de memoria debe impedir ciclos
-- transitivos y hacer purga recursiva; CASCADE aquí solo borra relaciones.
CREATE TABLE memory_dependencies (
  parent_id TEXT NOT NULL REFERENCES memory_items(id) ON DELETE CASCADE,
  child_id TEXT NOT NULL REFERENCES memory_items(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_id, child_id),
  CHECK (parent_id != child_id)
);

CREATE INDEX memory_lookup ON memory_items(state, scope, category, expires_at);
CREATE INDEX dependency_children ON memory_dependencies(child_id);

CREATE VIEW retrievable_memory AS
WITH RECURSIVE unavailable(id) AS (
  SELECT id FROM memory_items
  WHERE state != 'active' OR confirmed_at IS NULL
    OR (expires_at IS NOT NULL AND expires_at <= unixepoch())
  UNION
  SELECT d.child_id FROM memory_dependencies d
    JOIN unavailable u ON d.parent_id = u.id
)
SELECT * FROM memory_items
WHERE id NOT IN (SELECT id FROM unavailable);

-- Sin contenido de usuario ni texto libre en eventos de mantenimiento.
CREATE TABLE memory_events (
  operation_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('confirm','correct','archive','forget','cleanup')),
  happened_at INTEGER NOT NULL,
  affected_count INTEGER NOT NULL CHECK (affected_count >= 0),
  outcome TEXT NOT NULL CHECK (outcome IN ('completed','partial','failed'))
);

-- IDs opacos de recuerdos eliminados, sin texto ni fuente que revele contenido.
-- La importación/restauración futura debe consultarlos antes de incorporar datos.
CREATE TABLE forgotten_ids (
  memory_id TEXT PRIMARY KEY,
  forgotten_at INTEGER NOT NULL
);
