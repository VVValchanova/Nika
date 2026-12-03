from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient
from google.transit.gtfs_realtime_pb2 import FeedMessage

from main import app
from services import bdz_radar


def test_decode_a_recent_train_position_and_skip_older_points():
    now = datetime(2026, 11, 29, 10, tzinfo=UTC)
    timestamp = int(now.timestamp())
    feed = FeedMessage()
    feed.header.gtfs_realtime_version = "2.0"
    feed.header.timestamp = timestamp
    for number, age in (("1621", 25), ("10224", 901)):
        entity = feed.entity.add(id=number)
        entity.vehicle.vehicle.label = number
        entity.vehicle.timestamp = timestamp - age
        entity.vehicle.position.latitude = 43
        entity.vehicle.position.longitude = 25
    assert bdz_radar.decode_positions(feed.SerializeToString(), now) == [{
        "id": "1621", "label": "1621", "lat": 43, "lon": 25, "updated_at": "2026-11-29T09:59:35+00:00",
    }]
    del feed.entity[0]
    with pytest.raises(ValueError, match="No recent"):
        bdz_radar.decode_positions(feed.SerializeToString(), now)


def test_official_radar_requires_terms_and_handles_an_unavailable_source(monkeypatch):
    url, terms = "https://example.invalid/positions", "https://example.invalid/terms"
    client = TestClient(app)
    monkeypatch.setenv("BDZ_VEHICLE_FEED_URL", url)
    monkeypatch.delenv("BDZ_FEED_TERMS_URL", raising=False)
    assert client.get("/api/live/bdz").json() == {"enabled": False, "trains": []}
    monkeypatch.setenv("BDZ_FEED_TERMS_URL", terms)
    monkeypatch.setattr(bdz_radar, "positions", lambda source: [])
    assert client.get("/api/live/bdz").json() == {"enabled": True, "trains": [], "terms_url": terms}
    monkeypatch.setattr(bdz_radar, "positions", lambda source: None)
    assert client.get("/api/live/bdz").status_code == 503
