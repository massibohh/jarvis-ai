# Architecture and current implementation

## User channels

JARVIS is used through WhatsApp text and voice notes. The current Meta phone number was rejected for WhatsApp Calling (error 2593145), so live calls are unavailable. No user-facing app or dashboard is part of the project.

## Deployed components

- **Cloudflare Worker `jarvis-ai`:** validates Meta webhook signatures; handles messages; calls Groq for chat and transcription; calls Fish Audio for voice-note synthesis; runs due-reminder processing from a one-minute Cron trigger.
- **Cloudflare D1 `jarvis-ai-db`:** holds operating memory, pending reminder context, scheduled reminders, delivery IDs/status, and integration status.
- **Groq:** text model and Whisper transcription.
- **Fish Audio:** voice-note TTS.
- **WhatsApp Business Platform:** text and voice-note transport.

## Message flow

1. Verify Meta's `x-hub-signature-256`.
2. Normalize the incoming text or transcribe an incoming voice note.
3. For authorized senders, handle reminder state or explicit memory instructions, then use Groq for other replies.
4. Unknown senders receive the fixed Actor Lab contact message and do not receive private memory.
5. For voice-note input, synthesize the response with Fish Audio.
6. Scheduled reminders are sent by the Cron handler. Persist the Graph message ID and update delivery status from Meta status webhooks.

## Memory and privacy

Only explicit operational memory requests are stored. Memory rows are scoped by business where the message identifies one. Reminder tasks have separate state. Do not store API credentials or legal case/client/proceeding details. Unknown senders cannot read or write private memory.

## Known WhatsApp constraint

A free-form message can be sent only while the 24-hour customer-service window is open. Outside that window, WhatsApp requires an approved template. The current reminder sender does not yet send templates. The template's approval and pricing must be settled before promising all future reminders as free.

## Not implemented

- Daily 10:00 Morning Briefing.
- Apple Calendar/iCloud connection and hearing extraction.
- Booking.com reservation integration.
- Actor Lab student/course/payment data integration.
- Live WhatsApp Calling for this Meta number.

These are planned capabilities, not live features.

## Verification

Run `npm test`. The built-in Node test suite uses a fake D1 binding and mocked WhatsApp/Groq HTTP responses. It checks memory capture, natural-language reminder completion, scheduled send, delivery status update, and cancellation without sending real WhatsApp messages.
