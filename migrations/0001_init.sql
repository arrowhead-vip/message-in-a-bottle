-- Message In A Bottle — D1 schema
-- Replaces the Base44 entities Bottle, Delivery, Strike and BannedIP.
-- People are identified by a random device ID kept in their browser,
-- with the IP address stored as a backup signal.

CREATE TABLE IF NOT EXISTS bottles (
  id              TEXT PRIMARY KEY,
  message         TEXT NOT NULL,
  mood            TEXT NOT NULL DEFAULT 'neutral' CHECK (mood IN ('good', 'bad', 'neutral')),
  status          TEXT NOT NULL DEFAULT 'floating' CHECK (status IN ('floating', 'sunk')),
  sender_device   TEXT NOT NULL,
  sender_ip       TEXT,
  moderation_flag TEXT NOT NULL DEFAULT 'clean' CHECK (moderation_flag IN ('clean', 'explicit', 'contact_info')),
  created_at      INTEGER NOT NULL  -- unix ms
);
CREATE INDEX IF NOT EXISTS idx_bottles_floating ON bottles (status, moderation_flag, created_at);

CREATE TABLE IF NOT EXISTS deliveries (
  id              TEXT PRIMARY KEY,
  bottle_id       TEXT NOT NULL,
  receiver_device TEXT NOT NULL,
  receiver_ip     TEXT,
  bottle_message  TEXT NOT NULL,
  bottle_mood     TEXT NOT NULL DEFAULT 'neutral',
  bottle_cast_at  INTEGER NOT NULL,  -- when the bottle was cast (shown as "3h ago")
  created_at      INTEGER NOT NULL   -- when it washed up for this device
);
CREATE INDEX IF NOT EXISTS idx_deliveries_device ON deliveries (receiver_device, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_deliveries_once ON deliveries (receiver_device, bottle_id);

-- Contact-info warnings. subject_type is 'device' (5 = permanent ban)
-- or 'ip' (a looser, temporary backstop against clearing browser data).
CREATE TABLE IF NOT EXISTS strikes (
  subject_type TEXT NOT NULL CHECK (subject_type IN ('device', 'ip')),
  subject      TEXT NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0,
  last_reason  TEXT,
  updated_at   INTEGER NOT NULL,
  PRIMARY KEY (subject_type, subject)
);

-- expires_at NULL = permanent ban.
CREATE TABLE IF NOT EXISTS bans (
  subject_type TEXT NOT NULL CHECK (subject_type IN ('device', 'ip')),
  subject      TEXT NOT NULL,
  reason       TEXT,
  created_at   INTEGER NOT NULL,
  expires_at   INTEGER,
  PRIMARY KEY (subject_type, subject)
);
