PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS teams (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  abbreviation TEXT NOT NULL COLLATE NOCASE UNIQUE,
  data TEXT NOT NULL,
  changed INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY,
  team_id INTEGER REFERENCES teams(id) ON DELETE RESTRICT,
  data TEXT NOT NULL,
  changed INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  home_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  away_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  tipoff TEXT NOT NULL,
  data TEXT NOT NULL,
  changed INTEGER NOT NULL DEFAULT 0,
  CHECK (home_id <> away_id),
  UNIQUE(home_id, away_id, tipoff)
);
CREATE UNIQUE INDEX IF NOT EXISTS games_unique_matchup
  ON games (min(home_id, away_id), max(home_id, away_id), tipoff);
CREATE TABLE IF NOT EXISTS activity (
  id INTEGER PRIMARY KEY,
  entity TEXT NOT NULL,
  record_id TEXT NOT NULL,
  action TEXT NOT NULL,
  label TEXT NOT NULL,
  timestamp TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_account (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Administrator' CHECK (role = 'Administrator'),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1))
);
CREATE TABLE IF NOT EXISTS admin_metadata (key TEXT PRIMARY KEY);
