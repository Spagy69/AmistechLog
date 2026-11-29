CREATE TABLE IF NOT EXISTS updates (
  gid TEXT PRIMARY KEY,
  game TEXT NOT NULL CHECK (game IN ('msc', 'mwc')),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  body_is_full INTEGER NOT NULL DEFAULT 0,
  published_at INTEGER NOT NULL,
  source_url TEXT NOT NULL,
  synced_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS updates_game_published
  ON updates (game, published_at DESC);
