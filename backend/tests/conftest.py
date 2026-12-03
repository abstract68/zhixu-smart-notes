from __future__ import annotations

import os
from pathlib import Path


test_database = Path(__file__).parent / "test_zhixu.db"
if test_database.exists():
    test_database.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{test_database.as_posix()}"


def pytest_sessionfinish() -> None:
    from backend.app.database import engine

    engine.dispose()
    if test_database.exists():
        test_database.unlink()
