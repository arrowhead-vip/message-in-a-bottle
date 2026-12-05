// Message In A Bottle — Cloudflare Worker API.
// Replaces the Base44 backend functions throwBottle and receiveBottles.
//
//   POST /api/cast               { message, mood }  cast a bottle into the ocean
//   POST /api/shore                                 see your shore; empty spots fill up
//   POST /api/letgo              { id }             let a bottle go (a new one can wash up)
//   POST /api/notify/key                            public key for push subscriptions
//   POST /api/notify/subscribe   { endpoint }       turn notifications on
//   POST /api/notify/unsubscribe                    turn notifications off
//   cron (hourly)                                   notify people with room on their shore;
//                                                   once a day, delete expired bottles for good
//
// Every request carries an X-Device-Id header: a random ID the browser keeps.
// Bans and limits follow the device, so people who share a mobile-network IP
// don't get punished for each other. The IP is kept as a looser backstop.

import { getClientIP, regexModerate, llmModerate } from "./moderation.js";
import { getVapid, isValidEndpoint, sendPush } from "./push.js";

const SHORE_SIZE = 3;           // things on someone's shore at once
const DAILY_ARRIVALS = 9;       // max new arrivals per device per day (3 + 6 replacements)
const MAX_SYSTEM_ITEMS = 3;     // app-written starter items a device can ever receive
const MAX_STRIKES = 5;          // contact-info warnings before a device is banned for good
const MAX_LENGTH = 500;         // characters per bottle
const CASTS_PER_DAY = 10;       // casts per device per day (protects the free AI quota)
const IP_MAX_STRIKES = 15;      // warnings from one IP within IP_WINDOW before a temporary IP ban
const IP_WINDOW_MS = 24 * 3600 * 1000;
const IP_BAN_MS = 24 * 3600 * 1000;
const PUSH_PER_RUN = 40;        // free plan allows 50 outgoing requests per run
const PUSH_GAP_MS = 22 * 3600 * 1000; // at most one notification per device per ~day
const DAY_MS = 24 * 3600 * 1000;
const MOODS = ["good", "bad", "neutral"];
const DEVICE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      try {
        if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
        switch (url.pathname) {
          case "/api/cast": return await cast(request, env);
          case "/api/shore": return await shore(request, env);
          case "/api/letgo": return await letGo(request, env);
          case "/api/notify/key": return json({ publicKey: (await getVapid(env)).pub });
          case "/api/notify/subscribe": return await subscribe(request, env);
          case "/api/notify/unsubscribe": return await unsubscribe(request, env);
          default: return json({ error: "Not found." }, 404);
        }
      } catch (err) {
        console.error(err);
        return json({ error: "The ocean is restless. Try again later." }, 500);
      }
    }

    // Everything else is the React app (static files).
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    const now = event.scheduledTime || Date.now();
    if (new Date(now).getUTCHours() === 19) await cleanup(env, now); // 3 AM Philippine time
    await notifyShores(env, now);
  },
};

function ttlMs(env) {
  return Math.max(1, Number(env.BOTTLE_TTL_DAYS || 7)) * DAY_MS;
}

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
  const cutoff = now - ttlMs(env);
  const onShore = await shoreRows(env, device, cutoff);
  const arrivalsToday = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM deliveries WHERE receiver_device = ? AND created_at >= ?"
  ).bind(device, dayStart).first("n");

  const slots = Math.min(SHORE_SIZE - onShore.length, DAILY_ARRIVALS - arrivalsToday);
  let newIds = [];
  if (slots > 0) {
    const picked = await pickArrivals(env, device, now, cutoff, slots);
    if (picked.length > 0) {
      const insert = env.DB.prepare(
        `INSERT OR IGNORE INTO deliveries
           (id, bottle_id, receiver_device, receiver_ip, bottle_message, bottle_mood, bottle_cast_at,
            bottle_source, bottle_creature, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      await env.DB.batch(
        picked.map((b) =>
          insert.bind(crypto.randomUUID(), b.id, device, ip, b.message, b.mood || "neutral", b.created_at,
            b.source || "user", b.creature || null, now)
        )
      );
      newIds = picked.map((b) => b.id);
    }
  }

  const rows = newIds.length ? await shoreRows(env, device, cutoff) : onShore;
  const arrivals = arrivalsToday + newIds.length;
  return json({
    bottles: rows.map(toClient),
    newIds,
    shoreSize: SHORE_SIZE,
    arrivalsToday: arrivals,
    dailyArrivals: DAILY_ARRIVALS,
    canReceiveMore: arrivals < DAILY_ARRIVALS,
  });
}

// What's on the shore: delivered, not let go, not expired.
async function shoreRows(env, device, cutoff) {
  const { results } = await env.DB.prepare(
    `SELECT bottle_id, bottle_message, bottle_mood, bottle_cast_at, bottle_source, bottle_creature, created_at
       FROM deliveries
      WHERE receiver_device = ? AND dismissed_at IS NULL
        AND (bottle_source = 'system' OR bottle_cast_at >= ?)
      ORDER BY created_at ASC LIMIT ?`
  ).bind(device, cutoff, SHORE_SIZE).all();
  return results;
}

function toClient(d) {
  return {
    id: d.bottle_id,
    message: d.bottle_message,
    mood: d.bottle_mood || "neutral",
    created_date: new Date(d.bottle_cast_at).toISOString(),
    system: d.bottle_source === "system",
    creature: d.bottle_source === "system" ? d.bottle_creature || "shell" : null,
  };
}

// Real people's bottles first. App-written starter items only fill gaps,
// and each device gets at most MAX_SYSTEM_ITEMS of them, ever.
async function pickArrivals(env, device, now, cutoff, slots) {
  const holdMs = Math.max(0, Number(env.HOLD_HOURS || 0)) * 3600 * 1000;
  const { results: real } = await env.DB.prepare(
    `SELECT id, message, mood, created_at, source, creature FROM bottles
      WHERE source = 'user' AND status = 'floating' AND moderation_flag = 'clean'
        AND sender_device != ? AND created_at <= ? AND created_at >= ?
        AND id NOT IN (SELECT bottle_id FROM deliveries WHERE receiver_device = ?)
      ORDER BY RANDOM() LIMIT ?`
  ).bind(device, now - holdMs, cutoff, device, slots).all();

  const left = slots - real.length;
  if (left <= 0) return real;

  const systemSoFar = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM deliveries WHERE receiver_device = ? AND bottle_source = 'system'"
  ).bind(device).first("n");
  const allowance = Math.min(left, MAX_SYSTEM_ITEMS - systemSoFar);
  if (allowance <= 0) return real;

  const { results: system } = await env.DB.prepare(
    `SELECT id, message, mood, created_at, source, creature FROM bottles
      WHERE source = 'system' AND status = 'floating'
        AND id NOT IN (SELECT bottle_id FROM deliveries WHERE receiver_device = ?)
      ORDER BY RANDOM() LIMIT ?`
  ).bind(device, allowance).all();
  return [...real, ...system];
}

// ---------------------------------------------------------------- let it go

async function letGo(request, env) {
  const device = getDevice(request);
  if (!device) return json({ error: "Missing device ID. Refresh the page and try again." }, 400);
  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const id = typeof body?.id === "string" ? body.id.slice(0, 64) : "";
  if (!id) return json({ error: "Which bottle?" }, 400);

  const res = await env.DB.prepare(
    "UPDATE deliveries SET dismissed_at = ? WHERE receiver_device = ? AND bottle_id = ? AND dismissed_at IS NULL"
  ).bind(Date.now(), device, id).run();
  return json({ ok: true, released: (res.meta?.changes ?? res.changes ?? 0) > 0 });
}

// ---------------------------------------------------------------- notifications

async function subscribe(request, env) {
  const device = getDevice(request);
  if (!device) return json({ error: "Missing device ID. Refresh the page and try again." }, 400);
  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  if (!isValidEndpoint(body?.endpoint)) return json({ error: "This browser's notifications aren't supported." }, 400);
  await env.DB.prepare(
    `INSERT INTO push_subs (device, endpoint, created_at) VALUES (?, ?, ?)
     ON CONFLICT (device) DO UPDATE SET endpoint = excluded.endpoint`
  ).bind(device, body.endpoint, Date.now()).run();
  return json({ ok: true });
}

async function unsubscribe(request, env) {
  const device = getDevice(request);
  if (!device) return json({ error: "Missing device ID. Refresh the page and try again." }, 400);
  await env.DB.prepare("DELETE FROM push_subs WHERE device = ?").bind(device).run();
  return json({ ok: true });
}

// Tell people "something washed up" only when it's true: their shore has room,
// they haven't hit today's arrivals, and there's a bottle they haven't seen.
async function notifyShores(env, now) {
  const cutoff = now - ttlMs(env);
  const dayStart = startOfUtcDay(now);
  const { results: subs } = await env.DB.prepare(
    `SELECT device, endpoint FROM push_subs
      WHERE last_sent_at IS NULL OR last_sent_at < ?
      ORDER BY COALESCE(last_sent_at, 0) ASC LIMIT ?`
  ).bind(now - PUSH_GAP_MS, PUSH_PER_RUN).all();
  if (subs.length === 0) return;

  const vapid = await getVapid(env);
  const subject = env.VAPID_SUBJECT || "https://bottle.alphaca.app";
  for (const sub of subs) {
    const onShore = (await shoreRows(env, sub.device, cutoff)).length;
    const arrivals = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM deliveries WHERE receiver_device = ? AND created_at >= ?"
    ).bind(sub.device, dayStart).first("n");
    const slots = Math.min(SHORE_SIZE - onShore, DAILY_ARRIVALS - arrivals);
    if (slots <= 0) continue;
    const waiting = await env.DB.prepare(
      `SELECT 1 FROM bottles
        WHERE source = 'user' AND status = 'floating' AND moderation_flag = 'clean'
          AND sender_device != ? AND created_at >= ?
          AND id NOT IN (SELECT bottle_id FROM deliveries WHERE receiver_device = ?)
        LIMIT 1`
    ).bind(sub.device, cutoff, sub.device).first();
    if (!waiting) continue;

    try {
      const status = await sendPush(sub.endpoint, vapid, subject);
      if (status === 404 || status === 410) {
        await env.DB.prepare("DELETE FROM push_subs WHERE device = ?").bind(sub.device).run();
      } else {
        await env.DB.prepare("UPDATE push_subs SET last_sent_at = ? WHERE device = ?").bind(now, sub.device).run();
      }
    } catch (err) {
      console.error("push failed", err);
    }
  }
}

// ---------------------------------------------------------------- expiry

// Bottles older than BOTTLE_TTL_DAYS are deleted for good, together with every
// copy delivered to a shore. Starter items never expire.
export async function cleanup(env, now = Date.now()) {
  const cutoff = now - ttlMs(env);
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM deliveries WHERE bottle_id IN (SELECT id FROM bottles WHERE source = 'user' AND created_at < ?)"
    ).bind(cutoff),
    env.DB.prepare("DELETE FROM deliveries WHERE bottle_source = 'user' AND bottle_cast_at < ?").bind(cutoff),
    env.DB.prepare("DELETE FROM bottles WHERE source = 'user' AND created_at < ?").bind(cutoff),
  ]);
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
