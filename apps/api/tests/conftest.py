import pytest
from fastapi.testclient import TestClient

from main import app
from services.analyzer import analyzer_service


@pytest.fixture(autouse=True)
def isolated_db(monkeypatch, tmp_path):
    db_file = tmp_path / "test.db"
    monkeypatch.setattr("services.db._DB_PATH", db_file)
    from services import db

    db.init_db()
    yield


@pytest.fixture
def api_client(monkeypatch):
    async def noop_run(_job):
        return

    monkeypatch.setattr(analyzer_service, "run_analysis", noop_run)
    with TestClient(app) as client:
        yield client
