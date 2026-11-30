"""Savol generatsiyasi va javobni qayta ishlash."""
from __future__ import annotations

import random
from dataclasses import dataclass

import config
from bot.db import repository as repo
from bot.db.database import Database
from bot.db.repository import Song


class NotEnoughArtistsError(Exception):
    """Bazada o'yin uchun yetarli xil artist yo'q."""

    def __init__(self, have: int, need: int) -> None:
        super().__init__(f"Artistlar yetarli emas: {have}/{need}")
        self.have = have
        self.need = need


@dataclass(frozen=True)
class QuizQuestion:
    song: Song
    options: list[str]
    correct_index: int


@dataclass(frozen=True)
class AnswerResult:
    is_correct: bool
    correct_answer: str
    balance: int


def _clip(text: str) -> str:
    text = text.strip()
    limit = config.POLL_OPTION_MAX_LEN
    return text if len(text) <= limit else text[: limit - 1] + "…"


def build_options(correct_artist: str, artists: list[str], rng: random.Random | None = None) -> tuple[list[str], int]:
    """1 ta to'g'ri + (OPTIONS_COUNT-1) ta boshqa artist; dublikatsiz, aralashtirilgan."""
    rng = rng or random.Random()
    correct = _clip(correct_artist)
    others: list[str] = []
    seen = {correct.casefold()}
    for name in artists:
        clipped = _clip(name)
        if clipped.casefold() not in seen:
            seen.add(clipped.casefold())
            others.append(clipped)
    need = config.OPTIONS_COUNT - 1
    if len(others) < need:
        raise NotEnoughArtistsError(len(others) + 1, config.OPTIONS_COUNT)
    options = [correct, *rng.sample(others, need)]
    rng.shuffle(options)
    return options, options.index(correct)


async def generate_question(db: Database, user_id: int, rng: random.Random | None = None) -> QuizQuestion:
    artists = await repo.list_artists(db)
    if len(artists) < config.MIN_ARTISTS:
        raise NotEnoughArtistsError(len(artists), config.MIN_ARTISTS)
    song = await repo.pick_random_song(db, user_id)
    if song is None:  # amalda bo'lmaydi (artistlar bor), lekin himoya
        raise NotEnoughArtistsError(0, config.MIN_ARTISTS)
    options, idx = build_options(song.artist, artists, rng)
    return QuizQuestion(song=song, options=options, correct_index=idx)


async def process_answer(db: Database, poll_id: str, user_id: int, option_ids: list[int]) -> AnswerResult | None:
    """Javobni qayta ishlaydi. Noma'lum/boshqaning/takroriy javob uchun None."""
    if not option_ids:  # ovoz qaytarib olingan
        return None
    question = await repo.get_question_by_poll(db, poll_id)
    if question is None or question.user_id != user_id:
        return None
    if not await repo.mark_answered(db, question.id):  # allaqachon hisoblangan
        return None
    is_correct = option_ids[0] == question.correct_option
    await repo.apply_answer(db, user_id, is_correct, config.REWARD_CORRECT)
    song = await repo.get_song(db, question.song_id)
    user = await repo.get_user(db, user_id)
    return AnswerResult(
        is_correct=is_correct,
        correct_answer=song.artist if song else "?",
        balance=user.balance if user else 0,
    )
