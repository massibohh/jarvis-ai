# JARVIS

Personal AI assistant for three activities:
- Posto al Capo (short-term rental)
- ACTOR LAB (acting academy)
- Studio Legale Bono Galati (hearing reminders only)

## User interface

JARVIS is intended to be used exclusively through WhatsApp messages and WhatsApp voice calls. No customer-facing website, dashboard, or app is part of this project.

Target voice entry point: the user's mother asks Siri to call the WhatsApp contact "JARVIS". This depends on the availability and approval of the official WhatsApp Business Calling features and must be validated before promising the workflow.

## Initial operating principles

- Start in read-only, informational mode.
- Require explicit authorization for every external account connection.
- Never store API keys, passwords, access tokens, or Apple credentials in source code.
- Keep the three business contexts logically separated.
- For the law firm, access Apple Calendar in read-only mode solely to identify hearing dates and send minimal reminders. Do not access case files, client records, legal documents, or case details.
- Send the daily Morning Briefing every day at 10:00 Europe/Rome only after data sources are authorized and delivery is tested.
- Do not send messages or perform business actions autonomously unless separately authorized.

## Proposed technology

- Cloudflare Workers for the backend and scheduled jobs.
- Cloudflare D1 for minimal application state and delivery deduplication.
- GitHub as source control.
- Grok API as the language-model provider (subject to account setup, pricing, and testing).
- Fish Audio as a possible speech-generation provider. Real-time voice requires a complete bidirectional audio pipeline, including speech recognition and streaming; TTS alone is insufficient.
- Official Meta WhatsApp Business Platform APIs for messaging and, if available for the account and approved use case, calling.

Codex is a development tool, not the model that runs JARVIS in production.

## Deployment status

- Cloudflare Worker: created as `jarvis-ai`.
- D1 database: `jarvis-ai-db`, EU jurisdiction.
- D1 binding: `DB`.
- workers.dev endpoint: enabled.
- Health endpoint: `/health`.
- WhatsApp webhook routes exist but are not configured with Meta credentials.
- No WhatsApp messages are processed or sent.
- No iCloud, Grok, Fish Audio, or speech-recognition integration is active.
- No scheduled messages or cron triggers are enabled.

The Worker is backend infrastructure only; it does not serve a user dashboard or app.
