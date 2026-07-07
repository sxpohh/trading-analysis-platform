"""Validate structured report payloads returned by the API."""

from __future__ import annotations

from typing import Any

REQUIRED_TOP_LEVEL = ("job_id", "status", "meta", "sections", "exports")
REQUIRED_SECTIONS = ("market", "sentiment", "news", "fundamentals")
REQUIRED_META = ("ticker", "date", "mode")


def validate_report_payload(payload: dict[str, Any]) -> list[str]:
    """Return a list of validation errors; empty means valid."""
    errors: list[str] = []
    for key in REQUIRED_TOP_LEVEL:
        if key not in payload:
            errors.append(f"missing:{key}")

    meta = payload.get("meta")
    if isinstance(meta, dict):
        for key in REQUIRED_META:
            if key not in meta:
                errors.append(f"missing:meta.{key}")
    else:
        errors.append("invalid:meta")

    sections = payload.get("sections")
    if isinstance(sections, dict):
        for key in REQUIRED_SECTIONS:
            if key not in sections:
                errors.append(f"missing:sections.{key}")
    else:
        errors.append("invalid:sections")

    exports = payload.get("exports")
    if not isinstance(exports, dict) or "markdown" not in exports:
        errors.append("missing:exports.markdown")

    return errors


def is_valid_report(payload: dict[str, Any]) -> bool:
    return not validate_report_payload(payload)
