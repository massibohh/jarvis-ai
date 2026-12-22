-- Consolidated JARVIS D1 schema.
-- Apply in migration order: 0001_initial.sql, 0002_reminders.sql,
-- then 0003_reminder_delivery_status.sql.

CREATE TABLE IF NOT EXISTS jarvis_memory (
  id TEXT PRIMARY KEY,
  business TEXT NOT NULL,
  content TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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

CREATE TABLE IF NOT EXISTS jarvis_pending_reminders (
  sender TEXT PRIMARY KEY,
  task TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS jarvis_reminders (
  id TEXT PRIMARY KEY,
  sender TEXT NOT NULL,
  task TEXT NOT NULL,
  scheduled_for TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'cancelled')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at TEXT,
  wa_message_id TEXT,
  delivery_status TEXT
);

CREATE INDEX IF NOT EXISTS idx_scheduled_deliveries_due
  ON scheduled_deliveries (status, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_jarvis_reminders_due
  ON jarvis_reminders (status, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_jarvis_reminders_sender
  ON jarvis_reminders (sender, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_jarvis_reminders_wa_message_id
  ON jarvis_reminders (wa_message_id);
