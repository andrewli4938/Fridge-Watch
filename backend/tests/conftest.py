import os
import tempfile
from pathlib import Path
from uuid import uuid4

test_database_path = Path(tempfile.gettempdir()) / f"fridgewatch_tests_{uuid4().hex}.sqlite"
os.environ["DATABASE_URL"] = f"sqlite:///{test_database_path.as_posix()}"
# Signs login tokens in tests; the real key lives in backend/.env and is never committed.
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32b"
