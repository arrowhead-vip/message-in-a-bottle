-- Daily reset: shores clear at each person's local midnight and old messages
-- are deleted within about a day.

-- Each subscriber's timezone (minutes, as JavaScript's getTimezoneOffset()),
-- so "today" for notifications matches their own midnight.
ALTER TABLE push_subs ADD COLUMN tz_offset INTEGER NOT NULL DEFAULT 0;

-- Which starter items a device has had (ids only, no message text), so the
-- 3-per-device cap survives the daily deletion of deliveries.
CREATE TABLE IF NOT EXISTS system_seen (
  device    TEXT NOT NULL,
  bottle_id TEXT NOT NULL,
  PRIMARY KEY (device, bottle_id)
);
INSERT OR IGNORE INTO system_seen (device, bottle_id)
  SELECT receiver_device, bottle_id FROM deliveries WHERE bottle_source = 'system';

CREATE INDEX IF NOT EXISTS idx_deliveries_created ON deliveries (created_at);
