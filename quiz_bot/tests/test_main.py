import logging
from types import SimpleNamespace

import config
import main


async def test_dispatcher_builds_and_resolves_updates(db):
    dp = main.build_dispatcher(db, config.Settings(bot_token="1:x"))
    assert {"message", "callback_query", "poll_answer"} <= set(dp.resolve_used_update_types())


async def test_error_handler_logs_and_swallows(caplog):
    event = SimpleNamespace(exception=ValueError("boom"))
    with caplog.at_level(logging.ERROR):
        assert await main.on_error(event) is True
    assert "boom" in caplog.text


def test_settings_parse_admin_ids():
    assert config.parse_admin_ids("1, 2,,3") == frozenset({1, 2, 3})
