import crypto from "node:crypto";
import express from "express";
import { cfg } from "./lib/config.js";
import { handleText } from "./brain.js";
import { log, safeErr } from "./lib/log.js";

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));

  if (left.length !== right.length) {
    return false;
  }

  return crypto.timingSafeEqual(left, right);
}

function normalizeInbound(body = {}) {
  const from = String(body.from || body.chatId || "anon").trim();
  const chatId = String(body.chatId || body.from || from || "anon").trim();
  const senderId = String(body.senderId || body.participantJid || body.participant || body.from || from || "anon").trim();
  const isGroup = Boolean(body.isGroup || chatId.endsWith("@g.us"));

  return {
    projectId: String(body.projectId || "").trim(),
    platform: "whatsapp",
    source: String(body.source || "cookmybots").trim(),
    from,
    chatId,
    senderId,
    participantJid: String(body.participantJid || body.participant || "").trim(),
    userId: senderId || from || "anon",
    text: String(body.text || "").trim(),
    messageId: String(body.messageId || "").trim(),
    isGroup,
    groupId: body.groupId ? String(body.groupId) : isGroup ? chatId : null,
    pushName: body.pushName ? String(body.pushName) : "",
    messageType: body.messageType ? String(body.messageType) : "text",
    timestamp: Number(body.timestamp || Date.now()),
    raw: body.raw || body,
  };
}

function verifyCookMyBotsSecret(req) {
  const expected = String(cfg.CMB_WHATSAPP_WEBHOOK_SECRET || "").trim();
  const got = String(req.headers["x-cookmybots-webhook-secret"] || "").trim();

  if (!expected) {
    return { ok: false, status: 503, error: "webhook_secret_not_configured" };
  }

  if (!got || !safeEqual(got, expected)) {
    return { ok: false, status: 401, error: "unauthorized" };
  }

  return { ok: true };
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/", (_req, res) => {
    res.status(200).send("OK");
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({
      ok: true,
      platform: "whatsapp",
      managedTransport: true,
      env: {
        webhookSecretSet: Boolean(cfg.CMB_WHATSAPP_WEBHOOK_SECRET),
        aiEndpointSet: Boolean(cfg.COOKMYBOTS_AI_ENDPOINT),
        aiKeySet: Boolean(cfg.COOKMYBOTS_AI_KEY),
      },
    });
  });

  app.post("/webhook/cookmybots/whatsapp", async (req, res) => {
    const verified = verifyCookMyBotsSecret(req);

    if (!verified.ok) {
      log.warn("webhook verification failed", {
        platform: "whatsapp",
        reason: verified.error,
      });
      return res.status(verified.status).json({ ok: false, error: verified.error });
    }

    try {
      const event = normalizeInbound(req.body || {});
      log.info("webhook received", {
        platform: "whatsapp",
        source: event.source,
        isGroup: event.isGroup,
        messageType: event.messageType,
        hasText: Boolean(event.text),
      });

      const reply = await handleText(event);

      return res.json({
        ok: true,
        reply: String(reply || "The owner is unavailable right now. Kindly call him.").slice(0, 4000),
      });
    } catch (err) {
      log.error("webhook handler failed", {
        platform: "whatsapp",
        error: safeErr(err),
      });

      return res.status(500).json({
        ok: false,
        error: "server_error",
        reply: "I could not generate a reply right now.",
      });
    }
  });

  return app;
}

export async function startServer() {
  const app = createApp();
  const port = Number(cfg.PORT || 3000);

  await new Promise((resolve) => {
    app.listen(port, () => {
      log.info("server listening", {
        platform: "whatsapp",
        managedTransport: true,
        port,
      });
      resolve();
    });
  });
}
