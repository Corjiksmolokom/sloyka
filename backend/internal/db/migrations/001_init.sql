CREATE TABLE categories (
    slug     TEXT PRIMARY KEY,
    title    TEXT NOT NULL,
    tagline  TEXT NOT NULL,
    position INTEGER NOT NULL
);

CREATE TABLE products (
    id          INTEGER PRIMARY KEY,
    slug        TEXT NOT NULL UNIQUE,
    category    TEXT NOT NULL REFERENCES categories (slug),
    title       TEXT NOT NULL,
    subtitle    TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    price       INTEGER NOT NULL CHECK (price > 0),
    old_price   INTEGER CHECK (old_price IS NULL OR old_price > price),
    stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    material    TEXT NOT NULL DEFAULT '',
    color       TEXT NOT NULL DEFAULT '',
    color_hex   TEXT NOT NULL DEFAULT '',
    tags        TEXT NOT NULL DEFAULT '[]',
    specs       TEXT NOT NULL DEFAULT '[]',
    model       TEXT NOT NULL DEFAULT '{}',
    image       TEXT NOT NULL,
    is_new      INTEGER NOT NULL DEFAULT 0,
    position    INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX products_category ON products (category, position);

CREATE TABLE users (
    id            INTEGER PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE orders (
    id            INTEGER PRIMARY KEY,
    user_id       INTEGER REFERENCES users (id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    email         TEXT NOT NULL,
    city          TEXT NOT NULL,
    address       TEXT NOT NULL,
    comment       TEXT NOT NULL DEFAULT '',
    total         INTEGER NOT NULL CHECK (total > 0),
    status        TEXT NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'printing', 'shipped', 'done', 'cancelled')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX orders_user ON orders (user_id, id DESC);

CREATE TABLE order_items (
    id           INTEGER PRIMARY KEY,
    order_id     INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    kind         TEXT NOT NULL CHECK (kind IN ('product', 'build')),
    product_slug TEXT,
    title        TEXT NOT NULL,
    config       TEXT NOT NULL DEFAULT '{}',
    unit_price   INTEGER NOT NULL CHECK (unit_price > 0),
    qty          INTEGER NOT NULL CHECK (qty BETWEEN 1 AND 20)
);
