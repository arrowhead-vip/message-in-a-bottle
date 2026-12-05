-- How many times a day the help line was shown after a cast.
-- Only a date and a number: no message, no device, no IP.
CREATE TABLE IF NOT EXISTS care_events (
  day   TEXT PRIMARY KEY, -- YYYY-MM-DD (UTC)
  count INTEGER NOT NULL DEFAULT 0
);
