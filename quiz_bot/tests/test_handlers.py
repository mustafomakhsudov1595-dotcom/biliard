"""Handlerlar testi: Telegram API to'liq mock."""
from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

from aiogram.exceptions import TelegramBadRequest
from aiogram.fsm.context import FSMContext
from aiogram.fsm.storage.base import StorageKey
from aiogram.fsm.storage.memory import MemoryStorage

import config
from bot.db import repository as repo
from bot.handlers import account, admin, quiz as quiz_h, start
from bot.handlers.common import money

from .conftest import seed_songs


def make_message(user_id: int = 1, text: str | None = None, audio=None):
    msg = MagicMock()
    msg.from_user = SimpleNamespace(id=user_id, username="tester")
    msg.chat = SimpleNamespace(id=user_id)
    msg.text = text
    msg.audio = audio
    msg.answer = AsyncMock()
    return msg


def make_bot(poll_id: str = "poll-1"):
    bot = AsyncMock()
    bot.send_poll.return_value = SimpleNamespace(poll=SimpleNamespace(id=poll_id))
    return bot


def make_state() -> FSMContext:
    return FSMContext(storage=MemoryStorage(), key=StorageKey(bot_id=1, chat_id=1, user_id=1))


def test_money_format():
    assert money(10_000) == "10 000 so'm"
    assert money(0) == "0 so'm"


async def test_start_registers_user(db):
    msg = make_message(text="/start")
    await start.cmd_start(msg, db)
    assert (await repo.get_user(db, 1)) is not None
    msg.answer.assert_awaited_once()
    assert msg.answer.call_args.kwargs["reply_markup"] is not None


async def test_listen_sends_audio_then_quiz_poll(db):
    await seed_songs(db, ["A", "B", "C", "D"])
    bot = make_bot()
    await quiz_h.listen(make_message(text="x"), bot, db)
    bot.send_audio.assert_awaited_once()
    bot.send_poll.assert_awaited_once()
    kw = bot.send_poll.call_args.kwargs
    assert kw["type"] == "quiz" and kw["is_anonymous"] is False
    assert kw["open_period"] == config.QUESTION_TIME_SECONDS
    assert len(kw["options"]) == 4 and kw["question"] == "Bu qo'shiqning muallifi kim?"
    assert kw["reply_markup"].inline_keyboard[0][0].text == "Keyingi ➡️"
    q = await repo.get_question_by_poll(db, "poll-1")
    assert q is not None and q.correct_option == kw["correct_option_id"]


async def test_listen_not_enough_artists_gives_clear_message(db):
    await seed_songs(db, ["A", "B", "C"])
    bot = make_bot()
    await quiz_h.listen(make_message(text="x"), bot, db)
    bot.send_audio.assert_not_awaited()
    bot.send_poll.assert_not_awaited()
    assert "kamida 4" in bot.send_message.call_args.args[1]


async def test_telegram_error_does_not_crash_and_no_question_saved(db):
    await seed_songs(db, ["A", "B", "C", "D"])
    bot = make_bot()
    bot.send_audio.side_effect = TelegramBadRequest(method=MagicMock(), message="wrong file identifier")
    await quiz_h.listen(make_message(text="x"), bot, db)
    assert "Savolni yuborib bo'lmadi" in bot.send_message.call_args.args[1]
    assert await repo.get_question_by_poll(db, "poll-1") is None


async def test_next_callback_asks_new_question(db):
    await seed_songs(db, ["A", "B", "C", "D"])
    bot = make_bot()
    call = MagicMock()
    call.answer = AsyncMock()
    call.from_user = SimpleNamespace(id=1, username="t")
    call.message = SimpleNamespace(chat=SimpleNamespace(id=1))
    await quiz_h.next_question(call, bot, db)
    call.answer.assert_awaited_once()
    bot.send_poll.assert_awaited_once()


async def _asked(db, bot):
    await seed_songs(db, ["A", "B", "C", "D"])
    await quiz_h.listen(make_message(text="x"), bot, db)
    return await repo.get_question_by_poll(db, "poll-1")


def poll_answer(option: int, user_id: int = 1):
    return SimpleNamespace(poll_id="poll-1", user=SimpleNamespace(id=user_id), option_ids=[option])


async def test_poll_answer_correct_pays_once(db):
    bot = make_bot()
    q = await _asked(db, bot)
    bot.send_message.reset_mock()
    await quiz_h.on_poll_answer(poll_answer(q.correct_option), bot, db)
    text = bot.send_message.call_args.args[1]
    assert text == f"✅ To'g'ri javob! 💰 Balans: {money(config.REWARD_CORRECT)}"
    await quiz_h.on_poll_answer(poll_answer(q.correct_option), bot, db)  # takror
    assert bot.send_message.await_count == 1
    assert (await repo.get_user(db, 1)).balance == config.REWARD_CORRECT


async def test_poll_answer_wrong_shows_correct_artist(db):
    bot = make_bot()
    q = await _asked(db, bot)
    song = await repo.get_song(db, q.song_id)
    bot.send_message.reset_mock()
    await quiz_h.on_poll_answer(poll_answer((q.correct_option + 1) % 4), bot, db)
    assert bot.send_message.call_args.args[1] == f"❌ Noto'g'ri, to'g'ri javob: {song.artist}"
    assert (await repo.get_user(db, 1)).balance == 0


async def test_account_stats(db):
    await repo.upsert_user(db, 1, "t")
    await repo.apply_answer(db, 1, True, 10_000)
    await repo.apply_answer(db, 1, False, 10_000)
    msg = make_message(text="x")
    await account.account(msg, db)
    text = msg.answer.call_args.args[0]
    assert "10 000 so'm" in text and "50%" in text


async def test_bonus_handler_once_per_day(db):
    msg = make_message()
    await account.bonus(msg, db)
    assert "Kunlik bonus berildi" in msg.answer.call_args.args[0]
    await account.bonus(msg, db)
    assert "allaqachon olingan" in msg.answer.call_args.args[0]
    assert (await repo.get_user(db, 1)).balance == config.DAILY_BONUS


# ---- admin ----
async def test_admin_filter():
    f = admin.AdminFilter()
    settings = config.Settings(bot_token="t", admin_ids=frozenset({1}))
    assert await f(make_message(1), settings) is True
    assert await f(make_message(2), settings) is False


async def test_add_song_from_metadata(db):
    state = make_state()
    await admin.add_song_start(make_message(1), state)
    audio = SimpleNamespace(performer="Artist", title="Title", file_id="FID")
    msg = make_message(1, audio=audio)
    await admin.add_song_audio(msg, state, db)
    (song,) = await repo.list_songs(db)
    assert (song.artist, song.title, song.file_id) == ("Artist", "Title", "FID")
    assert await state.get_state() is None


async def test_add_song_manual_artist_and_title(db):
    state = make_state()
    await admin.add_song_start(make_message(1), state)
    await admin.add_song_audio(make_message(1, audio=SimpleNamespace(performer=None, title=None, file_id="F")), state, db)
    await admin.add_song_artist(make_message(1, text="Ali"), state, db)
    await admin.add_song_title(make_message(1, text="Qo'shiq"), state, db)
    (song,) = await repo.list_songs(db)
    assert (song.artist, song.title) == ("Ali", "Qo'shiq")


async def test_add_song_missing_only_artist(db):
    state = make_state()
    await admin.add_song_audio(make_message(1, audio=SimpleNamespace(performer="", title="T", file_id="F")), state, db)
    await admin.add_song_artist(make_message(1, text="Ali"), state, db)
    (song,) = await repo.list_songs(db)
    assert (song.artist, song.title) == ("Ali", "T")


async def test_songs_and_delete(db):
    ids = await seed_songs(db, ["A", "B"])
    msg = make_message(1)
    await admin.songs(msg, db)
    assert "#1" in msg.answer.call_args.args[0] and "2 ta" in msg.answer.call_args.args[0]
    for args, expected in [("", "Ishlatilishi"), ("abc", "Ishlatilishi"), ("999", "topilmadi"), (str(ids[0]), "O'chirildi")]:
        m = make_message(1)
        await admin.delete_song(m, SimpleNamespace(args=args), db)
        assert expected in m.answer.call_args.args[0]
    assert len(await repo.list_songs(db)) == 1


async def test_songs_empty(db):
    msg = make_message(1)
    await admin.songs(msg, db)
    assert "Baza bo'sh" in msg.answer.call_args.args[0]
