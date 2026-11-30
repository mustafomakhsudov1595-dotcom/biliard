"""Bot sozlamalari. Narxlar va cheklovlar shu yerda o'zgartiriladi."""
from __future__ import annotations

import os
from dataclasses import dataclass, field

from dotenv import load_dotenv

# --- O'yin sozlamalari (so'mda) ---
REWARD_CORRECT: int = 10_000      # to'g'ri javob uchun mukofot
DAILY_BONUS: int = 2_000          # kunlik bonus
BONUS_COOLDOWN_HOURS: int = 24    # bonuslar orasidagi minimal vaqt
QUESTION_TIME_SECONDS: int = 30   # poll open_period (5..600 oralig'ida)
MIN_ARTISTS: int = 4              # o'yin uchun kamida nechta xil artist kerak
OPTIONS_COUNT: int = 4            # javob variantlari soni
POLL_OPTION_MAX_LEN: int = 100    # Telegram cheklovi


@dataclass(frozen=True)
class Settings:
    bot_token: str
    admin_ids: frozenset[int] = field(default_factory=frozenset)
    db_path: str = "quiz.db"


def parse_admin_ids(raw: str) -> frozenset[int]:
    ids: set[int] = set()
    for part in raw.split(","):
        part = part.strip()
        if part:
            ids.add(int(part))
    return frozenset(ids)


def load_settings() -> Settings:
    load_dotenv()
    token = os.getenv("BOT_TOKEN", "").strip()
    if not token:
        raise RuntimeError("BOT_TOKEN topilmadi. .env faylini tekshiring (.env.example ga qarang).")
    try:
        admins = parse_admin_ids(os.getenv("ADMIN_IDS", ""))
    except ValueError as exc:
        raise RuntimeError("ADMIN_IDS faqat vergul bilan ajratilgan raqamlardan iborat bo'lishi kerak.") from exc
    return Settings(bot_token=token, admin_ids=admins, db_path=os.getenv("DB_PATH", "quiz.db"))
