CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
CREATE TABLE admin_devices (
  endpoint TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
);
CREATE TABLE admin_preferences (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  read_at TEXT NOT NULL DEFAULT '',
  notifications INTEGER NOT NULL DEFAULT 1
);
INSERT INTO admin_preferences(id) VALUES (1);
