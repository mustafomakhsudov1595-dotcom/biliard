import sqlite3
import time
from contextlib import closing

import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  tg_id INTEGER PRIMARY KEY, name TEXT, username TEXT, phone TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY AUTOINCREMENT, tg_id INTEGER, kind TEXT, direction TEXT,
  date TEXT, slot TEXT, seats INTEGER, from_addr TEXT, from_lat REAL, from_lon REAL,
  to_addr TEXT, phone TEXT, comment TEXT, price INTEGER, status TEXT DEFAULT 'new',
  parcel_type TEXT, parcel_desc TEXT, receiver_name TEXT, receiver_phone TEXT,
  created INTEGER, driver TEXT, rating INTEGER);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
CREATE INDEX IF NOT EXISTS ix_orders_user ON orders(tg_id, id DESC);
"""


def _conn():
    c = sqlite3.connect(config.DB_PATH)
    c.row_factory = sqlite3.Row
    return c


def init():
    with closing(_conn()) as c:
        c.executescript(SCHEMA)
        cols = {r[1] for r in c.execute("PRAGMA table_info(orders)")}
        for name, typ in (("driver", "TEXT"), ("rating", "INTEGER")):
            if name not in cols:
                c.execute(f"ALTER TABLE orders ADD COLUMN {name} {typ}")
        c.commit()


def upsert_user(tg_id, name, username):
    with closing(_conn()) as c:
        c.execute(
            "INSERT INTO users(tg_id,name,username,created) VALUES(?,?,?,?) "
            "ON CONFLICT(tg_id) DO UPDATE SET name=excluded.name, username=excluded.username",
            (tg_id, name, username, int(time.time())))
        c.commit()


def set_phone(tg_id, phone):
    with closing(_conn()) as c:
        c.execute("UPDATE users SET phone=? WHERE tg_id=?", (phone, tg_id))
        c.commit()


def get_phone(tg_id):
    with closing(_conn()) as c:
        r = c.execute("SELECT phone FROM users WHERE tg_id=?", (tg_id,)).fetchone()
        return r["phone"] if r else None


def user_ids():
    with closing(_conn()) as c:
        return [r["tg_id"] for r in c.execute("SELECT tg_id FROM users")]


def add_order(**f) -> int:
    f["created"] = int(time.time())
    cols = ",".join(f)
    q = ",".join("?" * len(f))
    with closing(_conn()) as c:
        cur = c.execute(f"INSERT INTO orders({cols}) VALUES({q})", list(f.values()))
        c.commit()
        return cur.lastrowid


def get_order(oid):
    with closing(_conn()) as c:
        return c.execute("SELECT * FROM orders WHERE id=?", (oid,)).fetchone()


def user_orders(tg_id, limit=8):
    with closing(_conn()) as c:
        return c.execute(
            "SELECT * FROM orders WHERE tg_id=? ORDER BY id DESC LIMIT ?", (tg_id, limit)).fetchall()


def set_status(oid, status):
    with closing(_conn()) as c:
        c.execute("UPDATE orders SET status=? WHERE id=?", (status, oid))
        c.commit()


def stats():
    with closing(_conn()) as c:
        day = int(time.time()) - 86400
        return {
            "users": c.execute("SELECT COUNT(*) FROM users").fetchone()[0],
            "new": c.execute("SELECT COUNT(*) FROM orders WHERE status='new'").fetchone()[0],
            "today": c.execute("SELECT COUNT(*) FROM orders WHERE created>?", (day,)).fetchone()[0],
            "all": c.execute("SELECT COUNT(*) FROM orders").fetchone()[0],
        }


def pending(limit=15):
    with closing(_conn()) as c:
        return c.execute(
            "SELECT * FROM orders WHERE status IN ('new','confirmed') ORDER BY id DESC LIMIT ?",
            (limit,)).fetchall()


def get_user(tg_id):
    with closing(_conn()) as c:
        return c.execute("SELECT * FROM users WHERE tg_id=?", (tg_id,)).fetchone()


def update_order(oid, **f):
    sets = ",".join(f"{k}=?" for k in f)
    with closing(_conn()) as c:
        c.execute(f"UPDATE orders SET {sets} WHERE id=?", [*f.values(), oid])
        c.commit()


def get_setting(key, default=None):
    with closing(_conn()) as c:
        r = c.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
        return r["value"] if r else default


def set_setting(key, value):
    with closing(_conn()) as c:
        c.execute("INSERT INTO settings(key,value) VALUES(?,?) "
                  "ON CONFLICT(key) DO UPDATE SET value=excluded.value", (key, str(value)))
        c.commit()
