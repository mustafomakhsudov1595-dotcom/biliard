"""Qo'shiq viktorina boti — kirish nuqtasi."""
from __future__ import annotations

import asyncio
import logging

from aiogram import Bot, Dispatcher
from aiogram.fsm.storage.memory import MemoryStorage
from aiogram.types import ErrorEvent

from bot.db.database import Database
from bot.handlers import account, admin, quiz, start
from config import Settings, load_settings

logger = logging.getLogger("quiz_bot")


async def on_error(event: ErrorEvent) -> bool:
    """Handlerdagi har qanday xato log qilinadi, bot qulamaydi."""
    logger.error("Handlerda xato: %s", event.exception, exc_info=event.exception)
    return True


def build_dispatcher(db: Database, settings: Settings) -> Dispatcher:
    dp = Dispatcher(storage=MemoryStorage())
    dp["db"] = db
    dp["settings"] = settings
    dp.errors.register(on_error)
    # admin birinchi: uning FSM holatlari oddiy handlerlardan oldin tekshiriladi
    dp.include_routers(admin.router, start.router, account.router, quiz.router)
    return dp


async def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
        handlers=[logging.StreamHandler(), logging.FileHandler("bot.log", encoding="utf-8")],
    )
    settings = load_settings()
    db = Database(settings.db_path)
    await db.connect()
    bot = Bot(settings.bot_token)
    dp = build_dispatcher(db, settings)
    try:
        logger.info("Bot ishga tushdi")
        await dp.start_polling(bot)
    finally:
        await bot.session.close()
        await db.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, SystemExit):
        logger.info("Bot to'xtatildi")
