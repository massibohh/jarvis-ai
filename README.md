# JARVIS

WhatsApp-based personal assistant for Giulia Galati and the three operating areas: Posto al Capo, Actor Lab, and Studio Legale Bono Galati. There is no customer-facing website, mobile app, or dashboard.

## Live status

The Cloudflare Worker processes signed WhatsApp webhooks, replies to text messages, transcribes incoming voice notes with Groq, and can reply with Fish Audio voice notes. It stores explicit operational memory and scheduled reminders in D1.

Live WhatsApp calls are **not enabled** for the current Meta number. Meta rejected Calling configuration with error 2593145. Voice notes work; live calls do not.

## Implemented

- Meta webhook signature validation.
- Groq text replies and incoming voice-note transcription.
- Fish Audio voice-note synthesis.
- Explicit memory capture from the two authorized WhatsApp senders. Use phrases such as “ricordati che”, “tieni a mente”, “fagli segnare” or “memorizza”. Reminders are kept in their own table.
- Multi-message reminders: JARVIS saves the task while it asks for a time, interprets ordinary Italian time expressions, and uses a one-minute Cron trigger to send due reminders.
- WhatsApp delivery tracking through message IDs and status webhooks.
- Reminder cancellation phrases, including “reset” and “non ricordarmelo più”.
- Unknown senders receive only the fixed Actor Lab contact reply; they do not get JARVIS's private operational memory.

## Not implemented

- The daily 10:00 Morning Briefing. The current Cron trigger checks reminders only.
- Apple Calendar/iCloud access or hearing extraction.
- Booking.com reservations or Actor Lab student/payment integrations.
- WhatsApp live calling.

Do not describe these items as active until their integrations are connected and tested.

## WhatsApp delivery limitation

Meta requires an approved message template to send outside the 24-hour customer-service window. The current reminder sender uses plain text, so a reminder outside that window can be rejected. Template approval and Meta pricing must be checked before promising proactive reminders as free. See [WhatsApp customer service windows](https://static0.twilio.com/docs/whatsapp/key-concepts#customer-service-windows).

## Development

- Runtime: Cloudflare Workers.
- Database: Cloudflare D1.
- AI/STT: Groq.
- TTS: Fish Audio.
- Messaging: WhatsApp Business Platform.

Run the no-dependency Worker tests with:

```sh
npm test
```

D1 schema is maintained in `migrations/`; `database/schema.sql` is the consolidated schema reference. Configure credentials only as Cloudflare Worker secrets. Never commit secrets, customer information, or legal case data.
