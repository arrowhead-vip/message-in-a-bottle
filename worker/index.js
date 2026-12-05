// Message In A Bottle — Cloudflare Worker API.
// Replaces the Base44 backend functions throwBottle and receiveBottles.
//
//   POST /api/cast   { message, mood }  -> cast a bottle into the ocean
//   POST /api/shore                     -> receive up to DAILY_LIMIT bottles a day
//
// Every request carries an X-Device-Id header: a random ID the browser keeps.
// Bans and limits follow the device, so people who share a mobile-network IP
// don't get punished for each other. The IP is kept as a looser backstop.

import { getClientIP, regexModerate, llmModerate } from "./moderation.js";

const DAILY_LIMIT = 3;          // bottles that wash up per device per day
const MAX_STRIKES = 5;          // contact-info warnings before a device is banned for good
const MAX_LENGTH = 500;         // characters per bottle
const CASTS_PER_DAY = 10;       // casts per device per day (protects the free AI quota)
const IP_MAX_STRIKES = 15;      // warnings from one IP within IP_WINDOW before a temporary IP ban
const IP_WINDOW_MS = 24 * 3600 * 1000;
const IP_BAN_MS = 24 * 3600 * 1000;
const MOODS = ["good", "bad", "neutral"];
const DEVICE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      try {
        if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
        if (url.pathname === "/api/cast") return await cast(request, env);
        if (url.pathname === "/api/shore") return await shore(request, env);
        return json({ error: "Not found." }, 404);
      } catch (err) {
        console.error(err);
        return json({ error: "The ocean is restless. Try again later." }, 500);
      }
    }

    // Everything else is the React app (static files).
    return env.ASSETS.fetch(request);
  },
};

// ---------------------------------------------------------------- cast

async function cast(request, env) {
  const device = getDevice(request);
  if (!device) return json({ error: "Missing device ID. Refresh the page and try again." }, 400);
  const ip = getClientIP(request);
  const now = Date.now();

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "A message is required." }, 400);
  }
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const mood = MOODS.includes(body?.mood) ? body.mood : "neutral";

  if (!message) return json({ error: "A message is required." }, 400);
  if (message.length > MAX_LENGTH) {
    return json({ error: `Your message is too long for a bottle. Keep it under ${MAX_LENGTH} characters.` }, 400);
  }

  if (await isBanned(env, device, ip, now)) {
    return json({ error: "This device has been banned for repeatedly sharing contact information.", banned: true }, 403);
  }

  const castsToday = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM bottles WHERE sender_device = ? AND created_at >= ?"
  ).bind(device, startOfUtcDay(now)).first("n");
  if (castsToday >= CASTS_PER_DAY) {
    return json({ error: "You've cast enough bottles for today. The ocean will be here tomorrow." }, 429);
  }

  // Layer 1: regex — obvious contact info earns a strike
  const regex = regexModerate(message);
  if (regex.flagged) {
    const strike = await recordContactViolation(env, device, ip, `Regex: ${regex.reason} — "${message.slice(0, 100)}"`, now);
    return contactViolationResponse(strike);
  }

  // Layer 2: AI — distorted/creative contact info and explicit content
  let ai;
  try {
    ai = await llmModerate(message, env);
  } catch (err) {
    console.error("moderation failed", err);
    // Fail safe: if moderation is down, don't let the message through
    return json({ error: "The ocean is too stormy right now. Try again later." }, 503);
  }

  if (ai.has_contact_info) {
    const strike = await recordContactViolation(env, device, ip, `AI: ${ai.reason} — "${message.slice(0, 100)}"`, now);
    return contactViolationResponse(strike);
  }
  if (ai.is_explicit) {
    return json({ error: "Your message contains content that is not suitable for the ocean. Please keep it respectful." }, 422);
  }

  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO bottles (id, message, mood, status, sender_device, sender_ip, moderation_flag, created_at)
     VALUES (?, ?, ?, 'floating', ?, ?, 'clean', ?)`
  ).bind(id, message, mood, device, ip, now).run();

  return json({ success: true, bottleId: id, message: "Your thought is adrift on the ocean now." });
}

// ---------------------------------------------------------------- shore

async function shore(request, env) {
  const device = getDevice(request);
  if (!device) return json({ error: "Missing device ID. Refresh the page and try again." }, 400);
  const ip = getClientIP(request);
  const now = Date.now();

  if (await isBanned(env, device, ip, now)) {
    return json({ error: "This device has been banned." }, 403);
  }

  const dayStart = startOfUtcDay(now);
  const receivedToday = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM deliveries WHERE receiver_device = ? AND created_at >= ?"
  ).bind(device, dayStart).first("n");

  let delivered = 0;
  const slotsLeft = DAILY_LIMIT - receivedToday;
  if (slotsLeft > 0) {
    // Bottles must drift for HOLD_HOURS before they can wash up (0 = off, as in Base44).
    const holdMs = Math.max(0, Number(env.HOLD_HOURS || 0)) * 3600 * 1000;
    // Real people's bottles first; app-written starter bottles only fill the gaps.
    // Starter bottles skip the hold so a new ocean is never empty.
    const { results: picked } = await env.DB.prepare(
      `SELECT id, message, mood, created_at, source FROM bottles
        WHERE status = 'floating' AND moderation_flag = 'clean'
          AND sender_device != ? AND (created_at <= ? OR source = 'system')
          AND id NOT IN (SELECT bottle_id FROM deliveries WHERE receiver_device = ?)
        ORDER BY (source = 'system'), RANDOM() LIMIT ?`
    ).bind(device, now - holdMs, device, slotsLeft).all();

    if (picked.length > 0) {
      const insert = env.DB.prepare(
        `INSERT OR IGNORE INTO deliveries
           (id, bottle_id, receiver_device, receiver_ip, bottle_message, bottle_mood, bottle_cast_at, bottle_source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      await env.DB.batch(
        picked.map((b) =>
          insert.bind(crypto.randomUUID(), b.id, device, ip, b.message, b.mood || "neutral", b.created_at, b.source || "user", now)
        )
      );
      delivered = picked.length;
    }
  }

  const { results: rows } = await env.DB.prepare(
    `SELECT bottle_id, bottle_message, bottle_mood, bottle_cast_at, bottle_source, created_at FROM deliveries
      WHERE receiver_device = ? ORDER BY created_at DESC, bottle_cast_at DESC LIMIT 50`
  ).bind(device).all();

  const total = receivedToday + delivered;
  return json({
    bottles: rows.map((d) => ({
      id: d.bottle_id,
      message: d.bottle_message,
      mood: d.bottle_mood || "neutral",
      created_date: new Date(d.bottle_cast_at).toISOString(),
      system: d.bottle_source === "system",
      today: d.created_at >= dayStart, // washed up today (shown on the sand)
    })),
    dailyLimit: DAILY_LIMIT,
    receivedToday: total,
    canReceiveMore: total < DAILY_LIMIT,
  });
}

// ---------------------------------------------------------------- strikes & bans

async function isBanned(env, device, ip, now) {
  const row = await env.DB.prepare(
    `SELECT 1 FROM bans
      WHERE ((subject_type = 'device' AND subject = ?) OR (subject_type = 'ip' AND subject = ?))
        AND (expires_at IS NULL OR expires_at > ?)
      LIMIT 1`
  ).bind(device, ip, now).first();
  return !!row;
}

// Records a contact-info attempt against the device (5 = permanent ban) and
// against the IP (15 within 24h = 24-hour ban, so wiping browser data to get
// a fresh device ID doesn't give unlimited tries).
async function recordContactViolation(env, device, ip, reason, now) {
  const deviceRow = await env.DB.prepare(
    `INSERT INTO strikes (subject_type, subject, count, last_reason, updated_at)
     VALUES ('device', ?, 1, ?, ?)
     ON CONFLICT (subject_type, subject) DO UPDATE SET
       count = count + 1, last_reason = excluded.last_reason, updated_at = excluded.updated_at
     RETURNING count`
  ).bind(device, reason, now).first();
  const count = deviceRow.count;

  let ipCount = 0;
  if (ip !== "unknown") {
    const ipRow = await env.DB.prepare(
      `INSERT INTO strikes (subject_type, subject, count, last_reason, updated_at)
       VALUES ('ip', ?, 1, ?, ?)
       ON CONFLICT (subject_type, subject) DO UPDATE SET
         count = CASE WHEN updated_at < ? THEN 1 ELSE count + 1 END,
         last_reason = excluded.last_reason, updated_at = excluded.updated_at
       RETURNING count`
    ).bind(ip, reason, now, now - IP_WINDOW_MS).first();
    ipCount = ipRow.count;
  }

  if (ipCount >= IP_MAX_STRIKES) {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO bans (subject_type, subject, reason, created_at, expires_at)
       VALUES ('ip', ?, ?, ?, ?)`
    ).bind(ip, `Temporary: ${ipCount} contact-info attempts from this IP in 24h. Last: ${reason}`, now, now + IP_BAN_MS).run();
  }

  if (count >= MAX_STRIKES) {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO bans (subject_type, subject, reason, created_at, expires_at)
       VALUES ('device', ?, ?, ?, NULL)`
    ).bind(device, `Banned after ${count} contact-info attempts. Last: ${reason}`, now).run();
    return { banned: true, count, remaining: 0 };
  }
  return { banned: false, count, remaining: MAX_STRIKES - count };
}

function contactViolationResponse(strike) {
  if (strike.banned) {
    return json({
      error: `This device has been banned. Sharing contact information ${MAX_STRIKES} times is not allowed.`,
      banned: true,
      strikes: strike.count,
      strikesRemaining: 0,
    }, 403);
  }
  const word = strike.remaining === 1 ? "warning" : "warnings";
  return json({
    error: `Contact information is not allowed. Warning ${strike.count} of ${MAX_STRIKES} — ${strike.remaining} ${word} left before this device is banned.`,
    blocked: true,
    banned: false,
    strikes: strike.count,
    strikesRemaining: strike.remaining,
  }, 422);
}

// ---------------------------------------------------------------- helpers

function getDevice(request) {
  const id = (request.headers.get("x-device-id") || "").trim();
  return DEVICE_ID.test(id) ? id.toLowerCase() : null;
}

function startOfUtcDay(now) {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
