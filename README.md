# JARVIS

Personal AI assistant for three activities:
- Posto al Capo (short-term rental)
- ACTOR LAB (acting academy)
- Studio Legale Bono Galati (hearing reminders only)

## User interface

JARVIS is intended to be used by the user exclusively through WhatsApp messages and WhatsApp voice calls. No customer-facing website, dashboard, or app is part of this project.

Target voice entry point: the user's mother asks Siri to call the WhatsApp contact "JARVIS". This depends on the availability and approval of the official WhatsApp Business Calling features and must be validated before promising the workflow.

## Initial operating principles

- Start in read-only, informational mode.
- Require explicit authorization for every external account connection.
- Never store API keys, passwords, access tokens, or Apple credentials in source code.
- Keep the three business contexts logically separated.
- For the law firm, access Apple Calendar in read-only mode solely to identify hearing dates and send minimal reminders. Do not access case files, client records, legal documents, or case details.
- Send the daily Morning Briefing every day at 10:00 Europe/Rome, once the schedule and data sources are configured and tested.
- Do not send messages or perform business actions autonomously unless separately authorized.

## Proposed technology

- Cloudflare Workers for the backend and scheduled jobs.
- Cloudflare D1 for minimal application state and delivery deduplication.
- GitHub as source control.
- Grok API as the language-model provider (subject to account setup, pricing, and testing).
- Fish Audio as a possible speech-generation provider. Real-time voice requires a complete bidirectional audio pipeline, including speech recognition and streaming; TTS alone is insufficient.
- Official Meta WhatsApp Business Platform APIs for messaging and, if available for the account and approved use case, calling.

Codex is a development tool, not the model that runs JARVIS in production.

## Current status

This repository is the project starting point. No WhatsApp, iCloud, Grok, Fish Audio, or Cloudflare integration is active yet. No scheduled messages are enabled.
