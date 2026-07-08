"""Startup configuration validation."""

from __future__ import annotations

import os


def is_production_env() -> bool:
    env = os.getenv("ENVIRONMENT", "").strip().lower()
    if env in ("production", "prod"):
        return True
    return os.getenv("REQUIRE_JWT_SECRET", "").strip().lower() in ("1", "true", "yes", "on")


def validate_startup_config() -> None:
    if not is_production_env():
        return
    if not os.getenv("JWT_SECRET_KEY", "").strip():
        raise RuntimeError(
            "JWT_SECRET_KEY must be set when ENVIRONMENT=production or REQUIRE_JWT_SECRET=1"
        )
