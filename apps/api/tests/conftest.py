import pytest


@pytest.fixture(autouse=True)
def isolated_db(monkeypatch, tmp_path):
    db_file = tmp_path / "test.db"
    monkeypatch.setattr("services.db._DB_PATH", db_file)
    from services import db

    db.init_db()
    yield
