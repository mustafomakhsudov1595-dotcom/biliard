from __future__ import annotations

from datetime import timedelta

from aiogram import F, Router
from aiogram.types import Message

from bot.db import repository as repo
from bot.db.database import Database
from bot.services.bonus import claim_bonus

from .common import BTN_ACCOUNT, BTN_BONUS, money

router = Router(name="account")


def _fmt_delta(td: timedelta | None) -> str:
    secs = max(int(td.total_seconds()), 0) if td else 0
    h, m = secs // 3600, (secs % 3600) // 60
    return f"{h} soat {m} daqiqa"


@router.message(F.text == BTN_ACCOUNT)
async def account(message: Message, db: Database) -> None:
    if message.from_user is None:
        return
    await repo.upsert_user(db, message.from_user.id, message.from_user.username)
    user = await repo.get_user(db, message.from_user.id)
    assert user is not None
    total = user.correct + user.wrong
    pct = round(user.correct * 100 / total) if total else 0
    await message.answer(
        f"💰 <b>Hisobingiz</b>\n\nBalans: <b>{money(user.balance)}</b>\n"
        f"✅ To'g'ri: {user.correct}\n❌ Noto'g'ri: {user.wrong}\n📊 Aniqlik: {pct}%",
        parse_mode="HTML",
    )


@router.message(F.text == BTN_BONUS)
async def bonus(message: Message, db: Database) -> None:
    if message.from_user is None:
        return
    await repo.upsert_user(db, message.from_user.id, message.from_user.username)
    res = await claim_bonus(db, message.from_user.id)
    if res.granted:
        await message.answer(f"🎁 Kunlik bonus berildi! 💰 Balans: {money(res.balance)}")
    else:
        await message.answer(
            f"⏳ Bonus allaqachon olingan. Keyingisi: {_fmt_delta(res.retry_after)} dan so'ng."
        )
