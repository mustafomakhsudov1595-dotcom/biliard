"""Admin buyruqlari: /add_song, /songs, /delete_song."""
from __future__ import annotations

import html
import logging

from aiogram import F, Router
from aiogram.filters import BaseFilter, Command, CommandObject
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import Message

from bot.db import repository as repo
from bot.db.database import Database
from config import Settings

logger = logging.getLogger(__name__)


class AdminFilter(BaseFilter):
    async def __call__(self, message: Message, settings: Settings) -> bool:
        return message.from_user is not None and message.from_user.id in settings.admin_ids


class AddSong(StatesGroup):
    audio = State()
    artist = State()
    title = State()


router = Router(name="admin")
router.message.filter(AdminFilter())


async def _save(message: Message, db: Database, state: FSMContext, title: str, artist: str, file_id: str) -> None:
    song_id = await repo.add_song(db, title, artist, file_id)
    await state.clear()
    await message.answer(f"✅ Qo'shildi: #{song_id} {html.escape(artist)} — {html.escape(title)}", parse_mode="HTML")


@router.message(Command("add_song"))
async def add_song_start(message: Message, state: FSMContext) -> None:
    await state.set_state(AddSong.audio)
    await message.answer("🎧 Audio faylni yuboring. Bekor qilish: /cancel")


@router.message(Command("cancel"))
async def cancel(message: Message, state: FSMContext) -> None:
    await state.clear()
    await message.answer("Bekor qilindi.")


@router.message(AddSong.audio, F.audio)
async def add_song_audio(message: Message, state: FSMContext, db: Database) -> None:
    audio = message.audio
    assert audio is not None
    artist = (audio.performer or "").strip()
    title = (audio.title or "").strip()
    if artist and title:  # metadata'dan to'liq olindi
        await _save(message, db, state, title, artist, audio.file_id)
        return
    await state.update_data(file_id=audio.file_id, artist=artist, title=title)
    if not artist:
        await state.set_state(AddSong.artist)
        await message.answer("🎤 Artist ismini kiriting:")
    else:
        await state.set_state(AddSong.title)
        await message.answer("🎼 Qo'shiq nomini kiriting:")


@router.message(AddSong.audio)
async def add_song_not_audio(message: Message) -> None:
    await message.answer("Iltimos, audio fayl yuboring (yoki /cancel).")


@router.message(AddSong.artist, F.text)
async def add_song_artist(message: Message, state: FSMContext, db: Database) -> None:
    artist = (message.text or "").strip()
    if not artist:
        await message.answer("Artist ismi bo'sh bo'lmasligi kerak.")
        return
    data = await state.get_data()
    if data.get("title"):
        await _save(message, db, state, data["title"], artist, data["file_id"])
        return
    await state.update_data(artist=artist)
    await state.set_state(AddSong.title)
    await message.answer("🎼 Qo'shiq nomini kiriting:")


@router.message(AddSong.title, F.text)
async def add_song_title(message: Message, state: FSMContext, db: Database) -> None:
    title = (message.text or "").strip()
    if not title:
        await message.answer("Nom bo'sh bo'lmasligi kerak.")
        return
    data = await state.get_data()
    await _save(message, db, state, title, data["artist"], data["file_id"])


@router.message(Command("songs"))
async def songs(message: Message, db: Database) -> None:
    items = await repo.list_songs(db)
    if not items:
        await message.answer("Baza bo'sh. /add_song bilan qo'shing.")
        return
    artists = len(await repo.list_artists(db))
    lines = [f"#{s.id} {html.escape(s.artist)} — {html.escape(s.title)}" for s in items]
    text = f"🎵 Qo'shiqlar: {len(items)} ta, artistlar: {artists} ta\n\n" + "\n".join(lines)
    for i in range(0, len(text), 4000):  # Telegram: 4096 belgi
        await message.answer(text[i : i + 4000], parse_mode="HTML")


@router.message(Command("delete_song"))
async def delete_song(message: Message, command: CommandObject, db: Database) -> None:
    arg = (command.args or "").strip()
    if not arg.isdigit():
        await message.answer("Ishlatilishi: /delete_song <id>\nID larni /songs dan ko'ring.")
        return
    ok = await repo.delete_song(db, int(arg))
    await message.answer("🗑 O'chirildi." if ok else "Bunday ID topilmadi.")
