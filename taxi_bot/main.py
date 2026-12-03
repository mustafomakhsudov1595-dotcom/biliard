import asyncio
import logging
import os
import ssl

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.client.session.aiohttp import AiohttpSession
from aiogram.enums import ParseMode
from aiogram.types import BotCommand

import config
import db
from handlers import router


async def main():
    if not config.BOT_TOKEN:
        raise SystemExit("BOT_TOKEN topilmadi. .env faylga yozing (.env.example ga qarang).")
    logging.basicConfig(level=logging.INFO)
    db.init()
    # Proksi/maxsus CA (masalan, bulutli muhit) bo'lsa — ishlatamiz
    session = AiohttpSession(proxy=os.getenv("HTTPS_PROXY") or None)
    ca = os.getenv("SSL_CERT_FILE")
    if ca and os.path.exists(ca):
        session._connector_init["ssl"] = ssl.create_default_context(cafile=ca)
    bot = Bot(config.BOT_TOKEN, session=session, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    dp = Dispatcher()
    dp.include_router(router)
    await bot.set_my_commands([
        BotCommand(command="start", description="Boshlash"),
        BotCommand(command="menu", description="Asosiy menyu"),
        BotCommand(command="my", description="Buyurtmalarim"),
        BotCommand(command="help", description="Yordam"),
    ])
    try:
        await bot.set_my_short_description("🚖 Toshkent ⇄ Xorazm: joy bron, taxi va jo'natma")
        await bot.set_my_description(
            "Toshkent ⇄ Xorazm yo'nalishida joy bron qilish, salon taxi buyurtma va jo'natma yuborish.\n"
            "Tez, qulay, 24/7. Boshlash uchun START bosing.")
    except Exception:
        pass
    await bot.delete_webhook(drop_pending_updates=True)
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
