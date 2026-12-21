-- Durable pending reminder context and scheduled reminders for WhatsApp.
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
  sent_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_jarvis_reminders_due
  ON jarvis_reminders(status, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_jarvis_reminders_sender
  ON jarvis_reminders(sender, scheduled_for);
