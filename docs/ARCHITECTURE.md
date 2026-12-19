# Architecture and implementation plan

## 1. User experience

The intended user-facing channels are:
1. WhatsApp text messages.
2. WhatsApp voice calls, initiated by the user through Siri where supported.

There is no user-facing web application. Cloudflare endpoints are backend infrastructure only.

WhatsApp Calling must be treated as a validation gate: confirm the relevant WhatsApp Business Calling API eligibility, onboarding, permissions, country/account availability, and call-flow requirements before implementing or advertising the Siri-to-JARVIS experience.

## 2. Backend components

- **Cloudflare Worker:** receives verified Meta webhooks, routes messages, orchestrates model and speech services, and sends permitted WhatsApp responses.
- **Cloudflare D1:** stores configuration, minimal conversation state, scheduled-job state, and idempotency keys. Avoid storing unnecessary personal or business data.
- **Scheduled Worker trigger:** runs the daily 10:00 Europe/Rome briefing and future reminder checks. Store and calculate times with an explicit Europe/Rome timezone policy.
- **Provider adapters:** isolate Grok, speech-to-text, Fish Audio text-to-speech, Apple Calendar access, and WhatsApp APIs behind separate modules.

## 3. Business boundaries

### Posto al Capo
One short-term rental. Booking.com is the known booking channel. No Booking.com integration until an official, authorized data-access method is selected.

### ACTOR LAB
Acting academy. Keep student, teacher, course, and announcement data isolated from the other activities. Do not connect the academy database until the exact read permissions and required briefing fields are agreed.

### Studio Legale Bono Galati
Apple Calendar/iCloud is the intended source. Read-only access, limited strictly to identifying hearing events and their dates/times. Do not retrieve or process case files, client details, legal documents, or descriptions of proceedings. WhatsApp notifications should contain only the minimum information needed to remind the recipient.

## 4. Morning Briefing

- Schedule: every day, 10:00, Europe/Rome.
- Channel: WhatsApp.
- Content: concise overview of the three activities and the general agenda, based only on connected and authorized sources.
- Do not send until each source is authorized, the message is previewed, and the schedule is explicitly enabled.
- Record delivery status and use idempotency protection to avoid duplicate messages.

## 5. Hearing reminders

After the calendar owner authorizes the connection:
- Read only the calendar events necessary to identify hearings.
- Reminder target: the day before and the morning of the hearing.
- Include upcoming hearings in the 10:00 briefing.
- Keep message content minimal and non-confidential.
- Do not modify, create, or delete calendar events.

## 6. Security

- Store all credentials as Cloudflare Worker secrets, never in Git.
- Verify Meta webhook signatures before processing incoming events.
- Validate sender identity and authorization before responding with personal information.
- Apply rate limits, replay protection, idempotency, and structured audit logging that avoids message bodies and sensitive event details.
- Use least-privilege access and read-only scopes wherever possible.
- Provide a way to disable scheduled sends and revoke integrations.
- Never ask the user to paste passwords, API keys, or access tokens into chat.

## 7. Implementation phases

1. Confirm repository and write project documentation.
2. Validate official WhatsApp Business messaging and Calling prerequisites.
3. Create a minimal Worker webhook skeleton with signature verification and health checks.
4. Configure D1 and secrets without committing credentials.
5. Connect Grok and test text responses.
6. Connect the authorized calendar source in read-only mode and test hearing extraction.
7. Add scheduled briefing and reminders with preview and duplicate protection.
8. Add speech recognition, streaming audio, and Fish Audio TTS only after the WhatsApp Calling path is confirmed.
9. Connect Posto al Capo and ACTOR LAB data sources separately, after explicit permission and data-minimization review.

## 8. Not implemented yet

No deployed Worker, D1 database, WhatsApp integration, iCloud connection, AI provider, voice pipeline, or scheduled notification is active at this stage.
