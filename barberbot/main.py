import asyncio
import logging

from aiogram import Bot
from aiogram.types import BotCommand, MenuButtonWebApp, WebAppInfo
from aiohttp import web

import config
from db import db
import bot as botmod
import server


async def main():
    logging.basicConfig(level=logging.INFO)
    if not config.BOT_TOKEN or not config.WEBAPP_URL.startswith("https://"):
        if not config.DEV_MODE:
            raise SystemExit("BOT_TOKEN va HTTPS WEBAPP_URL ni .env da kiriting")
    await db.init()
    if config.SEED_DEMO:
        import seed
        await seed.seed()

    bot = Bot(config.BOT_TOKEN) if config.BOT_TOKEN else None
    app = server.make_app(bot)
    runner = web.AppRunner(app)
    await runner.setup()
    await web.TCPSite(runner, "0.0.0.0", config.PORT).start()
    logging.info("Web server :%s", config.PORT)

    if not config.BOT_TOKEN:  # DEV: faqat web
        await asyncio.Event().wait()

    await bot.set_my_commands([BotCommand(command="start", description="Boshlash"),
                               BotCommand(command="bronlarim", description="Bronlarim")])
    await bot.set_chat_menu_button(menu_button=MenuButtonWebApp(text="Barberlar", web_app=WebAppInfo(url=config.WEBAPP_URL)))
    asyncio.create_task(botmod.reminder_loop(bot))
    await botmod.make_dispatcher().start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
