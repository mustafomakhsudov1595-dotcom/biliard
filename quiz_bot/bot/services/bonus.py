"""Kunlik bonus."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import config
from bot.db import repository as repo
from bot.db.database import Database


@dataclass(frozen=True)
class BonusResult:
    granted: bool
    balance: int
    retry_after: timedelta | None = None


def _iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat(timespec="seconds")


async def claim_bonus(db: Database, user_id: int, now: datetime | None = None) -> BonusResult:
    now = now or datetime.now(timezone.utc)
    cooldown = timedelta(hours=config.BONUS_COOLDOWN_HOURS)
    granted = await repo.try_claim_bonus(db, user_id, config.DAILY_BONUS, _iso(now), _iso(now - cooldown))
    user = await repo.get_user(db, user_id)
    balance = user.balance if user else 0
    if granted:
        return BonusResult(True, balance)
    retry: timedelta | None = None
    if user and user.last_bonus_at:
        retry = datetime.fromisoformat(user.last_bonus_at) + cooldown - now
    return BonusResult(False, balance, retry)
