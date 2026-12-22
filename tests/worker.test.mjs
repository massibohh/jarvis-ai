import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const sender = "393478452007";
const secret = "local-test-secret";
const encoder = new TextEncoder();

function makeDatabase() {
  const state = {
    pending: new Map(),
    memories: new Map(),
    reminders: new Map(),
  };
  return {
    state,
    prepare(sql) {
      const statement = {
        sql,
        values: [],
        bind(...values) {
          this.values = values;
          return this;
        },
        async all() {
          if (this.sql.includes("SELECT task FROM jarvis_pending_reminders")) {
            const task = state.pending.get(this.values[0]);
            return { results: task ? [{ task }] : [] };
          }
          if (this.sql.includes("SELECT id, sender, task FROM jarvis_reminders")) {
            const [now] = this.values;
            const results = [...state.reminders.values()]
              .filter((row) => row.status === "pending" && row.scheduled_for <= now)
              .map(({ id, sender: recipient, task }) => ({ id, sender: recipient, task }));
            return { results };
          }
          return { results: [] };
        },
        async run() {
          if (this.sql.startsWith("INSERT INTO jarvis_memory")) {
            const [id, business, content] = this.values;
            state.memories.set(id, { business, content });
            return { meta: { changes: 1 } };
          }
          if (this.sql.startsWith("INSERT INTO jarvis_reminders")) {
            const [id, recipient, task, scheduled_for] = this.values;
            state.reminders.set(id, {
              id,
              sender: recipient,
              task,
              scheduled_for,
              status: "pending",
              attempts: 0,
            });
            return { meta: { changes: 1 } };
          }
          if (this.sql.startsWith("UPDATE jarvis_reminders SET status = 'sending'")) {
            const row = state.reminders.get(this.values[1]);
            if (row?.status === "pending") {
              row.status = "sending";
              row.attempts += 1;
              return { meta: { changes: 1 } };
            }
            return { meta: { changes: 0 } };
          }
          if (this.sql.includes("SET status = 'sent', sent_at")) {
            const [sent_at, wa_message_id, id] = this.values;
            Object.assign(state.reminders.get(id), {
              status: "sent",
              sent_at,
              wa_message_id,
              delivery_status: "accepted",
            });
            return { meta: { changes: 1 } };
          }
          if (this.sql.includes("SET delivery_status = ?")) {
            const [delivery_status, status, id] = this.values;
            for (const row of state.reminders.values()) {
              if (row.wa_message_id === id) {
                row.delivery_status = delivery_status;
                if (status === "failed") row.status = "failed";
              }
            }
            return { meta: { changes: 1 } };
          }
          if (this.sql.startsWith("DELETE FROM jarvis_pending_reminders")) {
            state.pending.delete(this.values[0]);
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 1 } };
        },
      };
      return statement;
    },
  };
}

function eventWith(value) {
  return {
    object: "whatsapp_business_account",
    entry: [{ changes: [{ value }] }],
  };
}

async function postEvent(env, event) {
  const rawBody = encoder.encode(JSON.stringify(event));
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, rawBody));
  const signature = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return worker.fetch(
    new Request("https://jarvis.test/webhooks/whatsapp", {
      method: "POST",
      headers: { "x-hub-signature-256": "sha256=" + signature },
      body: rawBody,
    }),
    env,
  );
}

test("authorized memory, natural reminder, cron delivery and cancellation work end to end", async () => {
  const originalFetch = globalThis.fetch;
  const db = makeDatabase();
  const externalCalls = [];
  globalThis.fetch = async (url, options = {}) => {
    externalCalls.push(String(url));
    if (String(url).includes("api.groq.com")) {
      return new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify({
          intent: "schedule",
          task: "",
          date: "2099-01-02",
          time: "18:00",
        }) } }],
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response(JSON.stringify({ messages: [{ id: "wamid.mock-reminder" }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const env = {
    DB: db,
    META_APP_SECRET: secret,
    META_ACCESS_TOKEN: "fake-token-for-test",
    META_PHONE_NUMBER_ID: "fake-phone-id",
    GROQ_API_KEY: "fake-groq-key",
    JARVIS_OWNER_PHONE: "393926389337",
    JARVIS_MEMORY_WRITERS: "393926389337,393478452007",
  };

  try {
    const memoryResponse = await postEvent(env, eventWith({
      messages: [{
        id: "wamid.in-memory",
        from: sender,
        type: "text",
        text: { body: "fagli segnare le identità: 3478452007 Massimiliano" },
      }],
    }));
    assert.equal(memoryResponse.status, 200);
    assert.equal([...db.state.memories.values()].length, 1);

    db.state.pending.set(sender, "chiamare Luca");
    const scheduleResponse = await postEvent(env, eventWith({
      messages: [{
        id: "wamid.in-reminder",
        from: sender,
        type: "text",
        text: { body: "verso le 18" },
      }],
    }));
    assert.equal(scheduleResponse.status, 200);
    assert.equal(db.state.pending.has(sender), false);
    const reminder = [...db.state.reminders.values()][0];
    assert.equal(reminder.task, "chiamare Luca");
    assert.equal(reminder.scheduled_for, "2099-01-02T17:00:00.000Z");

    reminder.status = "pending";
    reminder.scheduled_for = new Date(Date.now() - 10_000).toISOString();
    let duePromise;
    worker.scheduled({}, env, { waitUntil(promise) { duePromise = promise; } });
    await duePromise;
    assert.equal(reminder.status, "sent");
    assert.equal(reminder.delivery_status, "accepted");
    assert.equal(reminder.wa_message_id, "wamid.mock-reminder");

    const statusResponse = await postEvent(env, eventWith({
      statuses: [{ id: "wamid.mock-reminder", status: "delivered" }],
    }));
    assert.equal(statusResponse.status, 200);
    assert.equal(reminder.delivery_status, "delivered");

    db.state.pending.set(sender, "non più necessario");
    const cancelResponse = await postEvent(env, eventWith({
      messages: [{
        id: "wamid.in-cancel",
        from: sender,
        type: "text",
        text: { body: "non ricordarmelo più" },
      }],
    }));
    assert.equal(cancelResponse.status, 200);
    assert.equal(db.state.pending.has(sender), false);
    assert.ok(externalCalls.some((url) => url.includes("graph.facebook.com")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
