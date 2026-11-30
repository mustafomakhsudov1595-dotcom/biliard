import random

import pytest

import config
from bot.db import repository as repo
from bot.services import quiz

from .conftest import seed_songs

ARTISTS = ["A", "B", "C", "D", "E"]


def test_build_options_four_unique_with_correct_inside():
    for seed in range(50):
        options, idx = quiz.build_options("A", ARTISTS, random.Random(seed))
        assert len(options) == 4
        assert len({o.casefold() for o in options}) == 4
        assert options[idx] == "A"


def test_build_options_dedupes_case_variants():
    options, idx = quiz.build_options("A", ["a", "B", "b", "C", "D"], random.Random(1))
    assert len({o.casefold() for o in options}) == 4 and options[idx] == "A"


def test_build_options_not_enough():
    with pytest.raises(quiz.NotEnoughArtistsError):
        quiz.build_options("A", ["A", "B", "C"])


async def test_generate_question(db, user_id):
    await seed_songs(db, ARTISTS)
    q = await quiz.generate_question(db, user_id)
    assert len(q.options) == 4 and q.options[q.correct_index] == q.song.artist


@pytest.mark.parametrize("artists", [[], ["A"], ["A", "B", "C"], ["A", "a", "B", "C"], ["A", "A", "A", "A", "B"]])
async def test_fewer_than_four_distinct_artists_raises(db, user_id, artists):
    await seed_songs(db, artists)
    with pytest.raises(quiz.NotEnoughArtistsError):
        await quiz.generate_question(db, user_id)


async def _ask(db, user_id, poll_id="p1", correct=2):
    ids = await seed_songs(db, ARTISTS)
    await repo.create_question(db, user_id, ids[0], poll_id, correct)
    return ids


async def test_correct_answer_adds_reward(db, user_id):
    await _ask(db, user_id)
    res = await quiz.process_answer(db, "p1", user_id, [2])
    assert res and res.is_correct and res.balance == config.REWARD_CORRECT
    user = await repo.get_user(db, user_id)
    assert user.correct == 1 and user.wrong == 0


async def test_wrong_answer_keeps_balance(db, user_id):
    await _ask(db, user_id)
    res = await quiz.process_answer(db, "p1", user_id, [0])
    assert res and not res.is_correct and res.balance == 0 and res.correct_answer == "A"
    user = await repo.get_user(db, user_id)
    assert user.balance == 0 and user.wrong == 1


async def test_repeat_answer_not_paid_twice(db, user_id):
    await _ask(db, user_id)
    assert await quiz.process_answer(db, "p1", user_id, [2]) is not None
    assert await quiz.process_answer(db, "p1", user_id, [2]) is None
    user = await repo.get_user(db, user_id)
    assert user.balance == config.REWARD_CORRECT and user.correct == 1


async def test_unknown_foreign_and_retracted(db, user_id):
    await _ask(db, user_id)
    assert await quiz.process_answer(db, "nope", user_id, [2]) is None
    assert await quiz.process_answer(db, "p1", 999, [2]) is None
    assert await quiz.process_answer(db, "p1", user_id, []) is None
    # hech narsa belgilanmagan — haqiqiy javob hali o'tadi
    assert await quiz.process_answer(db, "p1", user_id, [2]) is not None
