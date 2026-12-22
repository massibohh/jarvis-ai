ALTER TABLE jarvis_reminders ADD COLUMN wa_message_id TEXT;
ALTER TABLE jarvis_reminders ADD COLUMN delivery_status TEXT;
CREATE INDEX idx_jarvis_reminders_wa_message_id ON jarvis_reminders(wa_message_id);
