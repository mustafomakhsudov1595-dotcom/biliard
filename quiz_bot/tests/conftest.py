from __future__ import annotations

from collections.abc import AsyncIterator

import pytest_asyncio

from bot.db import repository as repo
from bot.db.database import Database


@pytest_asyncio.fixture
async def db(tmp_path) -> AsyncIterator[Database]:
    database = Database(str(tmp_path / "test.db"))
    await database.connect()
    yield database
    await database.close()


@pytest_asyncio.fixture
async def user_id(db: Database) -> int:
    await repo.upsert_user(db, 1, "tester")
    return 1


async def seed_songs(db: Database, artists: list[str]) -> list[int]:
    return [await repo.add_song(db, f"Song {i}", a, f"file_{i}") for i, a in enumerate(artists)]
