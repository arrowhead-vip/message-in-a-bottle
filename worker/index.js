// Message In A Bottle — Cloudflare Worker API.
// Replaces the Base44 backend functions throwBottle and receiveBottles.
//
//   POST /api/cast               { message, mood }  cast a bottle into the ocean
//   POST /api/shore                                 see today's shore; empty spots fill up
//   POST /api/letgo              { id }             let a bottle go (another may wash up)
//   POST /api/report             { id, reason }     report a message (removes it from your shore)
//   POST /api/block              { id }             never get bottles from that sender again
//   POST /api/region                                the country we detect (for local help lines)
//   POST /api/notify/key                            public key for push subscriptions
//   POST /api/notify/subscribe   { endpoint }       turn notifications on
//   POST /api/notify/unsubscribe                    turn notifications off
//   cron (hourly)                                   delete old messages for good, then notify
//                                                   people whose shore has room
//
// Days follow each person's own midnight: the browser sends X-Tz-Offset
// (minutes, from getTimezoneOffset). After midnight the shore starts empty.
//
// Every request carries an X-Device-Id header: a random ID the browser keeps.
// Bans and limits follow the device, so people who share a mobile-network IP
// don't get punished for each other. The IP is kept as a looser backstop.

import { getClientIP, regexModerate, llmModerate } from "./moderation.js";
import { getVapid, isValidEndpoint, sendPush } from "./push.js";

const SHORE_SIZE = 3;           // things on someone's shore at once
const DAILY_ARRIVALS = 5;       // per device per day, 3 on the shore at a time; letting go brings the next
const USER_PER_DAY = 3;         // of those: up to 3 bottles from people
const SYSTEM_MIN_PER_DAY = 2;   // and every day at least 2 app-written items,
const SYSTEM_MAX_PER_DAY = 3;   // or 3 when there aren't enough people's bottles
const BOTTLE_TTL_MS = 24 * 3600 * 1000;   // a cast bottle drifts for 24h, then is deleted
const DELIVERY_TTL_MS = 26 * 3600 * 1000; // shore copies outlive any timezone's "today", then are deleted
const MAX_STRIKES = 5;          // contact-info warnings before a device is banned for good
const MAX_LENGTH = 500;         // characters per bottle
const CASTS_PER_DAY = 10;       // casts per device per day (protects the free AI quota)
const IP_MAX_STRIKES = 15;      // warnings from one IP within IP_WINDOW before a temporary IP ban
const IP_WINDOW_MS = 24 * 3600 * 1000;
const IP_BAN_MS = 24 * 3600 * 1000;
const PUSH_PER_RUN = 40;        // free plan allows 50 outgoing requests per run
const PUSH_GAP_MS = 22 * 3600 * 1000; // at most one notification per device per ~day
const DAY_MS = 24 * 3600 * 1000;
const REPORT_TTL_MS = 30 * DAY_MS;  // reports are kept 30 days for review
const REPORTS_TO_SINK = 2;          // reports from different people that take a bottle out of the ocean
const REPORT_REASONS = ["contact", "sexual", "hate", "threat", "self_harm", "spam", "other"];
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
          case "/api/report": return await report(request, env);
          case "/api/block": return await block(request, env);
          case "/api/region": return json({ country: getCountry(request) });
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

    // Digital Asset Links: tells Android the Play Store app and this site belong together.
    if (url.pathname === "/.well-known/assetlinks.json") return assetLinks(env);

    // Everything else is the React app (static files).
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    const now = event.scheduledTime || Date.now();
    await cleanup(env, now);
    await notifyShores(env, now);
  },
};

// The start of "today" (local midnight) for someone whose clock is tzOffset minutes behind UTC.
// Two-letter country from the connection (Cloudflare adds it). No permission
// needed, nothing stored; only used to suggest a local help line.
function getCountry(request) {
  const c = request.cf?.country || request.headers.get("cf-ipcountry") || "";
  return /^[A-Z]{2}$/.test(c) ? c : null;
}

function startOfLocalDay(now, tzOffset = 0) {
  const shifted = now - tzOffset * 60000;
  return shifted - (((shifted % DAY_MS) + DAY_MS) % DAY_MS) + tzOffset * 60000;
}

function getTzOffset(request) {
  const n = Math.round(Number(request.headers.get("x-tz-offset")));
  return Number.isFinite(n) && Math.abs(n) <= 840 ? n : 0;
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
  ).bind(device, startOfLocalDay(now, getTzOffset(request))).first("n");
  if (castsToday >= CASTS_PER_DAY) {
    return json({ error: "You've cast enough bottles for today. The ocean will be here tomorrow." }, 429);
  }

  // Layer 1: regex — obvious contact info earns a strike
  const regex = regexModerate(message);
  if (regex.flagged) {
    const strike = await recordContactViolation(env, device, ip, `Regex: ${regex.reason} — "${message.slice(0, 100)}"`, now);
    return contactViolationResponse(strike);
  }

  // Layer 2: AI — distorted/creative contact info, explicit content, and self-harm risk
  let ai;
  try {
    ai = await llmModerate(message, env);
  } catch (err) {
    console.error("moderation failed", err);
    // Fail safe: if moderation is down, don't let the message through
    return json({ error: "The ocean is too stormy right now. Try again later." }, 503);
  }

  // Someone who may be thinking of hurting themselves: the cast looks normal to
  // them, but the message is never stored or sent to anyone. The page gently
  // shows a help line for their country instead. No warning, no strike.
  if (ai.self_harm_risk) {
    // A count per day so we can see the help line is reaching people. No text, no device.
    await env.DB.prepare(
      `INSERT INTO care_events (day, count) VALUES (?, 1)
       ON CONFLICT (day) DO UPDATE SET count = count + 1`
    ).bind(new Date(now).toISOString().slice(0, 10)).run();
    return json({
      success: true,
      message: "Your thought is adrift on the ocean now.",
      care: true,
      country: getCountry(request),
    });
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

  const dayStart = startOfLocalDay(now, getTzOffset(request));
  const onShore = await shoreRows(env, device, dayStart);
  const today = await env.DB.prepare(
    `SELECT COALESCE(SUM(bottle_source = 'user'), 0) AS users, COALESCE(SUM(bottle_source = 'system'), 0) AS system
       FROM deliveries WHERE receiver_device = ? AND created_at >= ?`
  ).bind(device, dayStart).first();
  const arrivalsToday = today.users + today.system;

  const slots = Math.min(SHORE_SIZE - onShore.length, DAILY_ARRIVALS - arrivalsToday);
  let newIds = [];
  if (slots > 0) {
    const picked = await pickArrivals(env, device, now, slots, today);
    if (picked.length > 0) {
      const insert = env.DB.prepare(
        `INSERT OR IGNORE INTO deliveries
           (id, bottle_id, receiver_device, receiver_ip, bottle_message, bottle_mood, bottle_cast_at,
            bottle_source, bottle_creature, bottle_sender, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      await env.DB.batch(
        picked.map((b) =>
          insert.bind(crypto.randomUUID(), b.id, device, ip, b.message, b.mood || "neutral", b.created_at,
            b.source || "user", b.creature || null, b.source === "system" ? null : b.sender_device, now)
        )
      );
      const sys = picked.filter((b) => b.source === "system");
      if (sys.length) {
        const seen = env.DB.prepare("INSERT OR IGNORE INTO system_seen (device, bottle_id) VALUES (?, ?)");
        await env.DB.batch(sys.map((b) => seen.bind(device, b.id)));
      }
      newIds = picked.map((b) => b.id);
    }
  }

  const rows = newIds.length ? await shoreRows(env, device, dayStart) : onShore;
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

// What's on the shore: washed up today (since local midnight) and not let go.
async function shoreRows(env, device, dayStart) {
  const { results } = await env.DB.prepare(
    `SELECT bottle_id, bottle_message, bottle_mood, bottle_cast_at, bottle_source, bottle_creature, created_at
       FROM deliveries
      WHERE receiver_device = ? AND dismissed_at IS NULL AND created_at >= ?
      ORDER BY created_at ASC LIMIT ?`
  ).bind(device, dayStart, SHORE_SIZE).all();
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

// Each day: up to 3 bottles from people and at least 2 app-written items (3 when
// people's bottles run short), 5 in total. The first batch mixes them, so an
// app-written item is on the shore from the start. A device sees every
// app-written item once before any repeats.
async function pickArrivals(env, device, now, slots, today) {
  const cutoff = now - BOTTLE_TTL_MS;
  const holdMs = Math.max(0, Number(env.HOLD_HOURS || 0)) * 3600 * 1000;
  const remaining = DAILY_ARRIVALS - today.users - today.system;
  const systemOwed = Math.max(0, SYSTEM_MIN_PER_DAY - today.system);
  // people's bottles may use whatever isn't owed to app-written items...
  let userRoom = Math.min(USER_PER_DAY - today.users, remaining - systemOwed);
  // ...and keep one spot in this batch for an app-written item while one is still owed
  if (systemOwed > 0) userRoom = Math.min(userRoom, slots - 1);
  userRoom = Math.max(0, Math.min(userRoom, slots));

  const { results: real } = userRoom
    ? await env.DB.prepare(
        `SELECT id, message, mood, created_at, source, creature, sender_device FROM bottles
          WHERE source = 'user' AND status = 'floating' AND moderation_flag = 'clean'
            AND sender_device != ? AND created_at <= ? AND created_at >= ?
            AND id NOT IN (SELECT bottle_id FROM deliveries WHERE receiver_device = ?)
            AND sender_device NOT IN (SELECT blocked_device FROM blocks WHERE device = ?)
          ORDER BY RANDOM() LIMIT ?`
      ).bind(device, now - holdMs, cutoff, device, device, userRoom).all()
    : { results: [] };

  const left = Math.min(slots - real.length, SYSTEM_MAX_PER_DAY - today.system, remaining - real.length);
  if (left <= 0) return real;

  const unseen = () =>
    env.DB.prepare(
      `SELECT id, message, mood, created_at, source, creature FROM bottles
        WHERE source = 'system' AND status = 'floating'
          AND id NOT IN (SELECT bottle_id FROM system_seen WHERE device = ?)
          AND id NOT IN (SELECT bottle_id FROM deliveries WHERE receiver_device = ?)
        ORDER BY RANDOM() LIMIT ?`
    ).bind(device, device, left).all();

  let { results: system } = await unseen();
  if (system.length < left) {
    // Seen them all: start the cycle again (anything still on the shore stays excluded).
    await env.DB.prepare("DELETE FROM system_seen WHERE device = ?").bind(device).run();
    const more = (await unseen()).results.filter((b) => !system.some((x) => x.id === b.id));
    system = [...system, ...more].slice(0, left);
  }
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

// ---------------------------------------------------------------- report & block

async function readDelivery(request, env) {
  const device = getDevice(request);
  if (!device) return { error: json({ error: "Missing device ID. Refresh the page and try again." }, 400) };
  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const id = typeof body?.id === "string" ? body.id.slice(0, 64) : "";
  if (!id) return { error: json({ error: "Which message?" }, 400) };
  // Only things that actually washed up on this person's shore can be reported or blocked.
  const delivery = await env.DB.prepare(
    `SELECT bottle_id, bottle_message, bottle_source, bottle_sender FROM deliveries
      WHERE receiver_device = ? AND bottle_id = ? LIMIT 1`
  ).bind(device, id).first();
  if (!delivery) return { error: json({ error: "That message isn't on your shore." }, 404) };
  return { device, body, delivery };
}

async function hideFromShore(env, device, bottleId, now) {
  await env.DB.prepare(
    "UPDATE deliveries SET dismissed_at = ? WHERE receiver_device = ? AND bottle_id = ? AND dismissed_at IS NULL"
  ).bind(now, device, bottleId).run();
}

async function addBlock(env, device, sender, now) {
  if (!sender || sender === device) return false;
  await env.DB.prepare("INSERT OR IGNORE INTO blocks (device, blocked_device, created_at) VALUES (?, ?, ?)")
    .bind(device, sender, now).run();
  return true;
}

async function report(request, env) {
  const r = await readDelivery(request, env);
  if (r.error) return r.error;
  const { device, body, delivery } = r;
  const now = Date.now();
  const reason = REPORT_REASONS.includes(body?.reason) ? body.reason : "other";

  await env.DB.prepare(
    `INSERT OR IGNORE INTO reports (id, bottle_id, reporter_device, sender_device, reason, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).bind(crypto.randomUUID(), delivery.bottle_id, device, delivery.bottle_sender, reason,
    (delivery.bottle_message || "").slice(0, 600), now).run();
  await hideFromShore(env, device, delivery.bottle_id, now);

  // Enough different people reported it: take it out of the ocean for everyone.
  let sunk = false;
  if (delivery.bottle_source !== "system") {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE bottle_id = ?")
      .bind(delivery.bottle_id).first("n");
    if (n >= REPORTS_TO_SINK) {
      await env.DB.prepare("UPDATE bottles SET status = 'sunk' WHERE id = ? AND source = 'user'")
        .bind(delivery.bottle_id).run();
      sunk = true;
    }
  }
  const blocked = body?.block === true && delivery.bottle_source !== "system"
    ? await addBlock(env, device, delivery.bottle_sender, now)
    : false;
  return json({ ok: true, blocked, sunk });
}

async function block(request, env) {
  const r = await readDelivery(request, env);
  if (r.error) return r.error;
  const { device, delivery } = r;
  if (delivery.bottle_source === "system") return json({ error: "That one was written by the app." }, 400);
  const now = Date.now();
  const blocked = await addBlock(env, device, delivery.bottle_sender, now);
  await hideFromShore(env, device, delivery.bottle_id, now);
  return json({ ok: true, blocked });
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
    `INSERT INTO push_subs (device, endpoint, created_at, tz_offset) VALUES (?, ?, ?, ?)
     ON CONFLICT (device) DO UPDATE SET endpoint = excluded.endpoint, tz_offset = excluded.tz_offset`
  ).bind(device, body.endpoint, Date.now(), getTzOffset(request)).run();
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
  const cutoff = now - BOTTLE_TTL_MS;
  const { results: subs } = await env.DB.prepare(
    `SELECT device, endpoint, tz_offset FROM push_subs
      WHERE last_sent_at IS NULL OR last_sent_at < ?
      ORDER BY COALESCE(last_sent_at, 0) ASC LIMIT ?`
  ).bind(now - PUSH_GAP_MS, PUSH_PER_RUN).all();
  if (subs.length === 0) return;

  const vapid = await getVapid(env);
  const subject = env.VAPID_SUBJECT || "https://bottle.alphaca.app";
  for (const sub of subs) {
    const dayStart = startOfLocalDay(now, sub.tz_offset || 0);
    const onShore = (await shoreRows(env, sub.device, dayStart)).length;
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
          AND sender_device NOT IN (SELECT blocked_device FROM blocks WHERE device = ?)
        LIMIT 1`
    ).bind(sub.device, cutoff, sub.device, sub.device).first();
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

// No old messages are kept: cast bottles are deleted after 24 hours, and the
// copies on people's shores once their day is over. Starter items stay.
export async function cleanup(env, now = Date.now()) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM bottles WHERE source = 'user' AND created_at < ?").bind(now - BOTTLE_TTL_MS),
    env.DB.prepare("DELETE FROM deliveries WHERE created_at < ?").bind(now - DELIVERY_TTL_MS),
    env.DB.prepare("DELETE FROM reports WHERE created_at < ?").bind(now - REPORT_TTL_MS),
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

// ---------------------------------------------------------------- android app

function assetLinks(env) {
  const fingerprints = String(env.ASSETLINKS_SHA256 || "")
    .split(",")
    .map((f) => f.trim().toUpperCase())
    .filter((f) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(f));
  const body = fingerprints.length
    ? [
        {
          relation: ["delegate_permission/common.handle_all_urls"],
          target: {
            namespace: "android_app",
            package_name: env.ANDROID_PACKAGE || "com.alphaca.messageinabottle",
            sha256_cert_fingerprints: fingerprints,
          },
        },
      ]
    : [];
  return new Response(JSON.stringify(body, null, 2), {
    headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" },
  });
}

// ---------------------------------------------------------------- helpers

function getDevice(request) {
  const id = (request.headers.get("x-device-id") || "").trim();
  return DEVICE_ID.test(id) ? id.toLowerCase() : null;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
