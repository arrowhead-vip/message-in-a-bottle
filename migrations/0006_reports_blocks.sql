-- Google Play's user-generated content rules: in-app reporting and blocking.

-- Who sent each delivered bottle (a device ID), so a reader can block them
-- even after the bottle itself has been deleted.
ALTER TABLE deliveries ADD COLUMN bottle_sender TEXT;

-- Reports, kept 30 days for review. A bottle reported by 2 different people
-- is taken out of the ocean straight away.
CREATE TABLE IF NOT EXISTS reports (
  id              TEXT PRIMARY KEY,
  bottle_id       TEXT NOT NULL,
  reporter_device TEXT NOT NULL,
  sender_device   TEXT,
  reason          TEXT NOT NULL,
  message         TEXT,          -- copy of the reported message, for review
  created_at      INTEGER NOT NULL,
  UNIQUE (bottle_id, reporter_device)
);
CREATE INDEX IF NOT EXISTS idx_reports_bottle ON reports (bottle_id);
CREATE INDEX IF NOT EXISTS idx_reports_created ON reports (created_at);

-- "Don't show me this person's bottles again". Device IDs only.
CREATE TABLE IF NOT EXISTS blocks (
  device         TEXT NOT NULL,
  blocked_device TEXT NOT NULL,
  created_at     INTEGER NOT NULL,
  PRIMARY KEY (device, blocked_device)
);
