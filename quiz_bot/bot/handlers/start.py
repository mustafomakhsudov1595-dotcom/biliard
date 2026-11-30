from __future__ import annotations

from aiogram import Router
from aiogram.filters import CommandStart
from aiogram.types import Message

from bot.db import repository as repo
from bot.db.database import Database

from .common import main_keyboard

router = Router(name="start")


@router.message(CommandStart())
async def cmd_start(message: Message, db: Database) -> None:
    user = message.from_user
    if user is None:
        return
    await repo.upsert_user(db, user.id, user.username)
    await message.answer(
        "🎶 <b>Qo'shiq viktorinasi</b>ga xush kelibsiz!\n\n"
        "Qo'shiqni tinglang, muallifini toping va pul yutib oling.\n\n"
        "<b>Asosiy menyu</b>",
        reply_markup=main_keyboard(),
        parse_mode="HTML",
    )
