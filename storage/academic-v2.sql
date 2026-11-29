CREATE TABLE academic_subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
  period TEXT CHECK(period IS NULL OR length(trim(period)) BETWEEN 1 AND 100)
);
CREATE TABLE academic_topics (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES academic_subjects(id),
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100)
);
CREATE INDEX academic_topics_subject ON academic_topics(subject_id);
CREATE TABLE academic_notes (
  memory_id TEXT PRIMARY KEY REFERENCES memory_items(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL REFERENCES academic_topics(id)
);
CREATE INDEX academic_notes_topic ON academic_notes(topic_id);
INSERT INTO schema_migrations VALUES (2, 'Clasificación académica explícita');
