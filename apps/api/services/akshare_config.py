"""Feature flags for AKShare tool routing."""

from __future__ import annotations

import os


def akshare_master_enabled() -> bool:
    raw = os.getenv("AKSHARE_TOOLS_ENABLED", "true").strip().lower()
    return raw not in ("0", "false", "no", "off")


def akshare_feature_enabled(feature: str) -> bool:
    if not akshare_master_enabled():
        return False
    key = f"AKSHARE_{feature.upper()}_ENABLED"
    raw = os.getenv(key, "true").strip().lower()
    return raw not in ("0", "false", "no", "off")
