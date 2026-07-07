"""Analysis preset definitions (product layer)."""

from __future__ import annotations

VALID_PRESETS = frozenset({"quick", "standard", "deep"})
DEFAULT_PRESET = "standard"

PRESET_SLEEP_SEC = {
    "quick": 0.12,
    "standard": 0.35,
    "deep": 0.55,
}

PRESET_LABELS = {
    "quick": "快速",
    "standard": "标准",
    "deep": "深度",
}


def normalize_preset(value: str | None) -> str:
    if not value:
        return DEFAULT_PRESET
    p = value.strip().lower()
    if p not in VALID_PRESETS:
        raise ValueError(f"preset 须为 quick / standard / deep，收到: {value}")
    return p
