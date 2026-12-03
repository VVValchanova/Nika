import os
from datetime import UTC, datetime
from threading import Lock
from time import monotonic
from urllib.parse import urlsplit

import httpx
from google.protobuf.message import DecodeError
from google.transit.gtfs_realtime_pb2 import FeedMessage

MAX_BYTES = 1_000_000
MAX_AGE_SECONDS = 900
CACHE_SECONDS = 30
_lock = Lock()
_cached_url = ""
_expires = 0.0
_positions = None


def https_url(value: str) -> bool:
    try:
        parts = urlsplit(value)
        return parts.scheme == "https" and bool(parts.hostname) and not parts.username
    except ValueError:
        return False


def feed_config() -> tuple[str, str] | None:
    url = os.getenv("BDZ_VEHICLE_FEED_URL", "").strip()
    terms = os.getenv("BDZ_FEED_TERMS_URL", "").strip()
    return (url, terms) if https_url(url) and https_url(terms) else None


def decode_positions(payload: bytes, now: datetime) -> list[dict]:
    feed = FeedMessage()
    feed.ParseFromString(payload)
    if not feed.IsInitialized():
        raise ValueError("Incomplete GTFS Realtime feed.")
    result = {}
    for entity in feed.entity:
        vehicle = entity.vehicle
        if entity.is_deleted or not vehicle.HasField("position"):
            continue
        coords = vehicle.position
        if not 41 <= coords.latitude <= 45 or not 21 <= coords.longitude <= 30:
            continue
        timestamp = vehicle.timestamp or feed.header.timestamp
        if not -60 <= now.timestamp() - timestamp <= MAX_AGE_SECONDS:
            continue
        info = vehicle.vehicle
        identifier = info.label or info.id or vehicle.trip.trip_id or entity.id
        result[entity.id] = {
            "id": entity.id, "label": identifier,
            "lon": coords.longitude, "lat": coords.latitude,
            "updated_at": datetime.fromtimestamp(timestamp, UTC).isoformat(),
        }
    if feed.entity and not result:
        raise ValueError("No recent vehicle positions.")
    if not feed.entity and not -60 <= now.timestamp() - feed.header.timestamp <= MAX_AGE_SECONDS:
        raise ValueError("Stale GTFS Realtime feed.")
    return list(result.values())


def _download(url: str) -> list[dict]:
    payload = bytearray()
    with httpx.stream("GET", url, timeout=5, headers={"Accept": "application/x-protobuf"}) as response:
        response.raise_for_status()
        for chunk in response.iter_bytes():
            payload.extend(chunk)
            if len(payload) > MAX_BYTES:
                raise ValueError("GTFS Realtime feed is too large.")
    return decode_positions(bytes(payload), datetime.now(UTC))


def positions(url: str) -> list[dict] | None:
    global _cached_url, _expires, _positions
    with _lock:
        if url == _cached_url and monotonic() < _expires:
            return _positions
        try:
            _positions = _download(url)
        except (httpx.HTTPError, DecodeError, ValueError):
            _positions = None
        _cached_url = url
        _expires = monotonic() + CACHE_SECONDS
        return _positions
