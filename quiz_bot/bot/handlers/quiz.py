from __future__ import annotations

import logging

from aiogram import Bot, F, Router
from aiogram.exceptions import TelegramAPIError
from aiogram.types import CallbackQuery, Message, PollAnswer

import config
from bot.db import repository as repo
from bot.db.database import Database
from bot.services import quiz

from .common import BTN_LISTEN, NEXT_CALLBACK, money, next_keyboard

logger = logging.getLogger(__name__)
router = Router(name="quiz")


async def send_question(bot: Bot, db: Database, chat_id: int, user_id: int, username: str | None = None) -> None:
    await repo.upsert_user(db, user_id, username)
    try:
        q = await quiz.generate_question(db, user_id)
    except quiz.NotEnoughArtistsError as exc:
        await bot.send_message(
            chat_id,
            f"😔 Hozircha o'yin boshlanmaydi: bazada kamida {config.MIN_ARTISTS} xil artist "
            f"bo'lishi kerak (hozir {exc.have} ta).\nAdmin yangi qo'shiqlar qo'shgach qaytib keling.",
        )
        return
    try:
        # file_id Telegram'da keshlangan, qayta yuklash kerak emas
        await bot.send_audio(chat_id, q.song.file_id, caption="🎵 Qo'shiqni tinglang va javob bering")
        poll_msg = await bot.send_poll(
            chat_id,
            question="Bu qo'shiqning muallifi kim?",
            options=q.options,
            type="quiz",
            correct_option_id=q.correct_index,
            is_anonymous=False,
            open_period=config.QUESTION_TIME_SECONDS,
            reply_markup=next_keyboard(),
        )
    except TelegramAPIError:
        logger.exception("Savol yuborilmadi (song_id=%s)", q.song.id)
        await bot.send_message(chat_id, "⚠️ Savolni yuborib bo'lmadi, keyinroq urinib ko'ring.")
        return
    if poll_msg.poll is None:
        logger.error("send_poll javobida poll yo'q")
        return
    await repo.create_question(db, user_id, q.song.id, poll_msg.poll.id, q.correct_index)


@router.message(F.text == BTN_LISTEN)
async def listen(message: Message, bot: Bot, db: Database) -> None:
    if message.from_user is None:
        return
    await send_question(bot, db, message.chat.id, message.from_user.id, message.from_user.username)


@router.callback_query(F.data == NEXT_CALLBACK)
async def next_question(call: CallbackQuery, bot: Bot, db: Database) -> None:
    await call.answer()
    if call.message is None:
        return
    await send_question(bot, db, call.message.chat.id, call.from_user.id, call.from_user.username)


@router.poll_answer()
async def on_poll_answer(answer: PollAnswer, bot: Bot, db: Database) -> None:
    user = answer.user
    if user is None:
        return
    result = await quiz.process_answer(db, answer.poll_id, user.id, list(answer.option_ids))
    if result is None:
        return
    if result.is_correct:
        text = f"✅ To'g'ri javob! 💰 Balans: {money(result.balance)}"
    else:
        text = f"❌ Noto'g'ri, to'g'ri javob: {result.correct_answer}"
    await bot.send_message(user.id, text)
