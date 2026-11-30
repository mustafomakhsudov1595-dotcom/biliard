from datetime import datetime, timedelta, timezone

import config
from bot.services.bonus import claim_bonus

T0 = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)


async def test_first_bonus_granted(db, user_id):
    res = await claim_bonus(db, user_id, T0)
    assert res.granted and res.balance == config.DAILY_BONUS


async def test_second_within_24h_denied(db, user_id):
    await claim_bonus(db, user_id, T0)
    res = await claim_bonus(db, user_id, T0 + timedelta(hours=23, minutes=59))
    assert not res.granted and res.balance == config.DAILY_BONUS
    assert res.retry_after is not None and res.retry_after <= timedelta(minutes=1)


async def test_after_24h_granted_again(db, user_id):
    await claim_bonus(db, user_id, T0)
    res = await claim_bonus(db, user_id, T0 + timedelta(hours=24))
    assert res.granted and res.balance == 2 * config.DAILY_BONUS
