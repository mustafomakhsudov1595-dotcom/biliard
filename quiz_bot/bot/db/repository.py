"""Bazaga so'rovlar. Barcha yozuvlar shu yerda commit qilinadi."""
from __future__ import annotations

from dataclasses import dataclass

from .database import Database


@dataclass(frozen=True)
class User:
    id: int
    username: str | None
    balance: int
    correct: int
    wrong: int
    last_bonus_at: str | None


@dataclass(frozen=True)
class Song:
    id: int
    title: str
    artist: str
    file_id: str


@dataclass(frozen=True)
class Question:
    id: int
    user_id: int
    song_id: int
    poll_id: str
    correct_option: int
    answered: bool


# ---- users ----
async def upsert_user(db: Database, user_id: int, username: str | None) -> None:
    await db.conn.execute(
        "INSERT INTO users (id, username) VALUES (?, ?) "
        "ON CONFLICT(id) DO UPDATE SET username = excluded.username",
        (user_id, username),
    )
    await db.conn.commit()


async def get_user(db: Database, user_id: int) -> User | None:
    async with db.conn.execute(
        "SELECT id, username, balance, correct, wrong, last_bonus_at FROM users WHERE id = ?",
        (user_id,),
    ) as cur:
        row = await cur.fetchone()
    return User(**dict(row)) if row else None


async def apply_answer(db: Database, user_id: int, is_correct: bool, reward: int) -> None:
    if is_correct:
        sql = "UPDATE users SET correct = correct + 1, balance = balance + ? WHERE id = ?"
        params: tuple[int, ...] = (reward, user_id)
    else:
        sql = "UPDATE users SET wrong = wrong + 1 WHERE id = ?"
        params = (user_id,)
    await db.conn.execute(sql, params)
    await db.conn.commit()


async def try_claim_bonus(db: Database, user_id: int, amount: int, now_iso: str, cutoff_iso: str) -> bool:
    """Atomar: faqat last_bonus_at bo'sh yoki cutoff'dan eski bo'lsa beradi."""
    cur = await db.conn.execute(
        "UPDATE users SET balance = balance + ?, last_bonus_at = ? "
        "WHERE id = ? AND (last_bonus_at IS NULL OR last_bonus_at <= ?)",
        (amount, now_iso, user_id, cutoff_iso),
    )
    await db.conn.commit()
    return cur.rowcount == 1


# ---- songs ----
async def add_song(db: Database, title: str, artist: str, file_id: str) -> int:
    cur = await db.conn.execute(
        "INSERT INTO songs (title, artist, file_id) VALUES (?, ?, ?)", (title, artist, file_id)
    )
    await db.conn.commit()
    assert cur.lastrowid is not None
    return cur.lastrowid


async def list_songs(db: Database) -> list[Song]:
    async with db.conn.execute("SELECT id, title, artist, file_id FROM songs ORDER BY id") as cur:
        return [Song(**dict(r)) async for r in cur]


async def get_song(db: Database, song_id: int) -> Song | None:
    async with db.conn.execute(
        "SELECT id, title, artist, file_id FROM songs WHERE id = ?", (song_id,)
    ) as cur:
        row = await cur.fetchone()
    return Song(**dict(row)) if row else None


async def delete_song(db: Database, song_id: int) -> bool:
    cur = await db.conn.execute("DELETE FROM songs WHERE id = ?", (song_id,))
    await db.conn.commit()
    return cur.rowcount == 1


async def list_artists(db: Database) -> list[str]:
    """Noyob artistlar (katta-kichik harfga e'tiborsiz)."""
    async with db.conn.execute("SELECT artist FROM songs ORDER BY id") as cur:
        rows = [r["artist"] async for r in cur]
    seen: dict[str, str] = {}
    for name in rows:
        seen.setdefault(name.strip().casefold(), name.strip())
    return list(seen.values())


async def pick_random_song(db: Database, user_id: int) -> Song | None:
    """Foydalanuvchi eshitmaganlardan tasodifiy; hammasi eshitilgan bo'lsa — istalgani."""
    async with db.conn.execute(
        "SELECT id, title, artist, file_id FROM songs "
        "WHERE id NOT IN (SELECT song_id FROM questions WHERE user_id = ?) "
        "ORDER BY RANDOM() LIMIT 1",
        (user_id,),
    ) as cur:
        row = await cur.fetchone()
    if row is None:
        async with db.conn.execute(
            "SELECT id, title, artist, file_id FROM songs ORDER BY RANDOM() LIMIT 1"
        ) as cur:
            row = await cur.fetchone()
    return Song(**dict(row)) if row else None


# ---- questions ----
async def create_question(db: Database, user_id: int, song_id: int, poll_id: str, correct_option: int) -> int:
    cur = await db.conn.execute(
        "INSERT INTO questions (user_id, song_id, poll_id, correct_option) VALUES (?, ?, ?, ?)",
        (user_id, song_id, poll_id, correct_option),
    )
    await db.conn.commit()
    assert cur.lastrowid is not None
    return cur.lastrowid


async def get_question_by_poll(db: Database, poll_id: str) -> Question | None:
    async with db.conn.execute(
        "SELECT id, user_id, song_id, poll_id, correct_option, answered FROM questions WHERE poll_id = ?",
        (poll_id,),
    ) as cur:
        row = await cur.fetchone()
    if row is None:
        return None
    d = dict(row)
    d["answered"] = bool(d["answered"])
    return Question(**d)


async def mark_answered(db: Database, question_id: int) -> bool:
    """Atomar: faqat birinchi chaqiruvda True qaytaradi."""
    cur = await db.conn.execute(
        "UPDATE questions SET answered = 1 WHERE id = ? AND answered = 0", (question_id,)
    )
    await db.conn.commit()
    return cur.rowcount == 1
