const encoder = new TextEncoder();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function bytesToHex(bytes) {
  return [...new Uint8Array(bytes)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyMetaSignature(rawBody, signatureHeader, appSecret) {
  if (!signatureHeader?.startsWith("sha256=") || !appSecret) return false;

  const supplied = signatureHeader.slice("sha256=".length);
  if (!/^[a-f0-9]{64}$/i.test(supplied)) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const digest = await crypto.subtle.sign("HMAC", key, rawBody);
  const expected = bytesToHex(digest);

  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) {
    mismatch |= expected.charCodeAt(i) ^ supplied.toLowerCase().charCodeAt(i);
  }
  return mismatch === 0;
}

async function askGroq(prompt, env) {
  if (!env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "authorization": `Bearer ${env.GROQ_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            "You are JARVIS, a concise and reliable personal assistant. " +
            "This is a prototype: use only the information supplied in the conversation. " +
            "Do not claim to have checked calendars, sent messages, booked services, or performed actions. " +
            "Do not request or repeat passwords, API keys, or confidential legal/client information.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 350,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    // Do not return provider response details to the caller; they may contain
    // operational information. Keep only the status for safe diagnostics.
    throw new Error(`Groq request failed with status ${response.status}`);
  }

  const result = await response.json();
  const answer = result?.choices?.[0]?.message?.content;

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Groq returned an empty response");
  }

  return answer.trim();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "jarvis-ai", status: "groq-ready" });
    }

    // Temporary test endpoint. It is disabled until a separate test secret
    // is configured, so the public Worker cannot be used to spend API quota.
    if (request.method === "POST" && url.pathname === "/internal/test-ai") {
      if (!env.JARVIS_TEST_TOKEN) {
        return json({ error: "AI test endpoint is not enabled" }, 503);
      }

      const suppliedToken = request.headers.get("x-jarvis-test-token") || "";
      if (suppliedToken.length !== env.JARVIS_TEST_TOKEN.length) {
        return json({ error: "Unauthorized" }, 401);
      }

      let mismatch = 0;
      for (let i = 0; i < suppliedToken.length; i += 1) {
        mismatch |= suppliedToken.charCodeAt(i) ^ env.JARVIS_TEST_TOKEN.charCodeAt(i);
      }
      if (mismatch !== 0) return json({ error: "Unauthorized" }, 401);

      if (!request.headers.get("content-type")?.includes("application/json")) {
        return json({ error: "Content-Type must be application/json" }, 415);
      }

      const rawBody = await request.text();
      if (rawBody.length > 3000) return json({ error: "Request too large" }, 413);

      let body;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return json({ error: "Invalid JSON" }, 400);
      }

      if (typeof body.prompt !== "string" || !body.prompt.trim() || body.prompt.length > 1000) {
        return json({ error: "prompt must contain 1 to 1000 characters" }, 400);
      }

      try {
        const answer = await askGroq(body.prompt.trim(), env);
        return json({ ok: true, answer });
      } catch (error) {
        return json({ error: "AI provider request failed", detail: error.message }, 502);
      }
    }

    // Meta webhook subscription verification.
    if (request.method === "GET" && url.pathname === "/webhooks/whatsapp") {
      const mode = url.searchParams.get("hub.mode");
      const token = url.searchParams.get("hub.verify_token");
      const challenge = url.searchParams.get("hub.challenge");

      if (
        mode === "subscribe" &&
        env.META_VERIFY_TOKEN &&
        token === env.META_VERIFY_TOKEN &&
        challenge
      ) {
        return new Response(challenge, {
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }

      return new Response("Forbidden", { status: 403 });
    }

    // Accept only signed Meta webhook events. WhatsApp messages are not
    // processed or answered yet; that integration comes in a later step.
    if (request.method === "POST" && url.pathname === "/webhooks/whatsapp") {
      const rawBody = await request.arrayBuffer();
      const valid = await verifyMetaSignature(
        rawBody,
        request.headers.get("x-hub-signature-256"),
        env.META_APP_SECRET,
      );

      if (!valid) return new Response("Invalid signature", { status: 401 });
      return json({ received: true, processed: false }, 200);
    }

    return json({ error: "Not found" }, 404);
  },
};
