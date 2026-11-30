"""Umumiy: tugma matnlari, klaviaturalar, formatlash."""
from __future__ import annotations

from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, ReplyKeyboardMarkup

BTN_LISTEN = "🎵 Tinglashni boshlash"
BTN_ACCOUNT = "💰 Hisobim"
BTN_BONUS = "🎁 Bonus"
NEXT_CALLBACK = "next"


def main_keyboard() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=BTN_LISTEN)], [KeyboardButton(text=BTN_ACCOUNT), KeyboardButton(text=BTN_BONUS)]],
        resize_keyboard=True,
    )


def next_keyboard() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text="Keyingi ➡️", callback_data=NEXT_CALLBACK)]]
    )


def money(amount: int) -> str:
    """10000 -> '10 000 so'm'."""
    return f"{amount:,}".replace(",", " ") + " so'm"
