-- Shore v2: sea-creature starter items, "Let it go", expiry, notifications.

-- Starter items are drawn as a sea creature instead of a bottle
-- (starfish, shell, seaweed, hermit, crab). NULL = an ordinary bottle.
ALTER TABLE bottles ADD COLUMN creature TEXT;
ALTER TABLE deliveries ADD COLUMN bottle_creature TEXT;

-- Set when the reader taps "Let it go". The row is kept (so the same bottle
-- never washes up for them again) until the bottle itself expires.
ALTER TABLE deliveries ADD COLUMN dismissed_at INTEGER;

CREATE INDEX IF NOT EXISTS idx_bottles_expiry ON bottles (source, created_at);
CREATE INDEX IF NOT EXISTS idx_deliveries_bottle ON deliveries (bottle_id);

-- One push subscription per device (only the endpoint: notifications carry no data).
CREATE TABLE IF NOT EXISTS push_subs (
  device       TEXT PRIMARY KEY,
  endpoint     TEXT NOT NULL,
  created_at   INTEGER NOT NULL,
  last_sent_at INTEGER
);

-- Small key/value store (holds the Worker-generated push keys).
CREATE TABLE IF NOT EXISTS config (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
