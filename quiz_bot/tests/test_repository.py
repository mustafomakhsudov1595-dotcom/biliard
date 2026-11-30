from bot.db import repository as repo

from .conftest import seed_songs


async def test_upsert_user_creates_and_updates(db):
    await repo.upsert_user(db, 5, "a")
    await repo.upsert_user(db, 5, "b")
    user = await repo.get_user(db, 5)
    assert user is not None and user.username == "b" and user.balance == 0


async def test_artists_are_unique_case_insensitive(db):
    await seed_songs(db, ["Shahzoda", "shahzoda ", "Ozodbek"])
    assert len(await repo.list_artists(db)) == 2


async def test_pick_song_avoids_heard_then_falls_back(db, user_id):
    ids = await seed_songs(db, ["A", "B"])
    await repo.create_question(db, user_id, ids[0], "p1", 0)
    for _ in range(10):
        song = await repo.pick_random_song(db, user_id)
        assert song is not None and song.id == ids[1]
    await repo.create_question(db, user_id, ids[1], "p2", 0)
    assert await repo.pick_random_song(db, user_id) is not None


async def test_pick_song_empty_db(db, user_id):
    assert await repo.pick_random_song(db, user_id) is None


async def test_mark_answered_is_atomic(db, user_id):
    (sid,) = await seed_songs(db, ["A"])
    qid = await repo.create_question(db, user_id, sid, "p", 1)
    assert await repo.mark_answered(db, qid) is True
    assert await repo.mark_answered(db, qid) is False


async def test_delete_song(db):
    (sid,) = await seed_songs(db, ["A"])
    assert await repo.delete_song(db, sid) is True
    assert await repo.delete_song(db, sid) is False
