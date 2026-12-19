-- JARVIS minimal operational schema.
-- Apply only after creating the D1 database and reviewing the data model.
-- Do not store API keys, passwords, access tokens, legal case details, or message bodies here.

CREATE TABLE IF NOT EXISTS scheduled_deliveries (
  id TEXT PRIMARY KEY,
  delivery_type TEXT NOT NULL,
  scheduled_for TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at TEXT,
  UNIQUE (delivery_type, scheduled_for)
);

CREATE TABLE IF NOT EXISTS integration_status (
  integration_name TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
  last_checked_at TEXT,
  status_note TEXT
);

CREATE INDEX IF NOT EXISTS idx_scheduled_deliveries_due
  ON scheduled_deliveries (status, scheduled_for);
