-- Weather without an app key: the tables of the D1 database "zimpost-limits", bound as LIMITS_DB
-- (production only). Run the whole file once in the database console. Running it again changes nothing.
-- The switch is off after this file. On:  UPDATE open_total SET open_on = 1 WHERE id = 1;
-- Off (no new deploy is needed):          UPDATE open_total SET open_on = 0 WHERE id = 1;
-- No table holds an address, a place or a place name. The queries are in functions/_lib/open-guard.js.

-- One row: the switch, the totals for everyone in the current UTC day, hour and minute, and a pause
-- after the weather provider answered 429.
CREATE TABLE IF NOT EXISTS open_total (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  open_on INTEGER NOT NULL DEFAULT 0,
  day INTEGER NOT NULL DEFAULT 0,
  day_units INTEGER NOT NULL DEFAULT 0,
  hour INTEGER NOT NULL DEFAULT 0,
  hour_units INTEGER NOT NULL DEFAULT 0,
  minute INTEGER NOT NULL DEFAULT 0,
  minute_units INTEGER NOT NULL DEFAULT 0,
  paused_until INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO open_total (id) VALUES (1);

-- The random value of the day. The code makes it and deletes it with that day's rows below.
CREATE TABLE IF NOT EXISTS open_salt (
  day INTEGER PRIMARY KEY,
  salt TEXT NOT NULL
);

-- One row per visitor and day, under SHA-256 of (the day's random value, the day, the network address).
CREATE TABLE IF NOT EXISTS open_caller (
  day INTEGER NOT NULL,
  digest TEXT NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  units INTEGER NOT NULL DEFAULT 0,
  minute INTEGER NOT NULL DEFAULT 0,
  minute_requests INTEGER NOT NULL DEFAULT 0,
  hour INTEGER NOT NULL DEFAULT 0,
  hour_misses INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, digest)
) WITHOUT ROWID;
