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

  // Compare fixed-length strings without an early character mismatch exit.
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) {
    mismatch |= expected.charCodeAt(i) ^ supplied.toLowerCase().charCodeAt(i);
  }
  return mismatch === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "jarvis-ai", status: "starter" });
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

    // Accept only signed Meta webhook events. No messages are processed yet.
    if (request.method === "POST" && url.pathname === "/webhooks/whatsapp") {
      const rawBody = await request.arrayBuffer();
      const valid = await verifyMetaSignature(
        rawBody,
        request.headers.get("x-hub-signature-256"),
        env.META_APP_SECRET,
      );

      if (!valid) return new Response("Invalid signature", { status: 401 });

      // Intentionally do not send replies or trigger business actions in this
      // bootstrap stage. Event routing will be added after Meta setup/testing.
      return json({ received: true, processed: false }, 200);
    }

    return json({ error: "Not found" }, 404);
  },
};
