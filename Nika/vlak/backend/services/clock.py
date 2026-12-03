from datetime import UTC, datetime
from zoneinfo import ZoneInfo

SOFIA = ZoneInfo("Europe/Sofia")


def now():
    return datetime.now(UTC)
