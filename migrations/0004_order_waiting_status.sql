-- Ajoute le statut « En attente » (waiting). « pending » s'affiche désormais « Nouvelle ».
-- SQLite ne sait pas modifier une contrainte CHECK : la table est reconstruite à l'identique.
CREATE TABLE orders_new (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  customer TEXT NOT NULL,
  items TEXT NOT NULL,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'waiting', 'processing', 'shipped', 'delivered', 'cancelled')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
INSERT INTO orders_new (id, user_id, customer, items, total, status, created_at, updated_at)
  SELECT id, user_id, customer, items, total, status, created_at, updated_at FROM orders;
DROP TABLE orders;
ALTER TABLE orders_new RENAME TO orders;
CREATE INDEX orders_created ON orders(created_at DESC);
CREATE INDEX orders_user ON orders(user_id);
