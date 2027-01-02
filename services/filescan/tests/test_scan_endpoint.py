# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for the filescan service endpoint.
"""

from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient

from main import app, notify_malware_quarantined
from tests.eicar_payload import eicar_test_fileobj

BASE_DIR = Path(__file__).parent
TEST_FILES_DIR = BASE_DIR / "test_files"


client = TestClient(app)


def _mock_scan_with_clamav(
    monkeypatch,
    result: tuple[bool, str, str | None],
) -> None:
    """
    Patch main.scan_with_clamav to return a fixed result.
    """

    async def _fake_scan(_file_bytes: bytes) -> tuple[bool, str, str | None]:
        return result

    monkeypatch.setattr("main.scan_with_clamav", _fake_scan)


def _mock_scan_with_csam(
    monkeypatch,
    result: tuple[bool, str, str | None],
) -> None:
    """
    Patch main.scan_with_csam to return a fixed result.
    """

    async def _fake_scan(_file_bytes: bytes) -> tuple[bool, str, str | None]:
        return result

    monkeypatch.setattr("main.scan_with_csam", _fake_scan)


CLEAN_RESULT = (False, "No malware detected by ClamAV.", None)
CLEAN_RESULT_CSAM = (False, "No CSAM detected.", None)


def test_healthcheck_returns_ok(monkeypatch) -> None:
    """
    Unit test: do not require a real ClamAV socket (CI has no clamd).
    """
    _mock_scan_with_clamav(monkeypatch, CLEAN_RESULT)
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_scan_without_file_returns_400() -> None:
    response = client.post("/scan")
    assert response.status_code == 400

    body = response.json()
    assert "detail" in body


def test_scan_empty_file_treated_as_clean(monkeypatch) -> None:
    _mock_scan_with_clamav(monkeypatch, CLEAN_RESULT)
    _mock_scan_with_csam(monkeypatch, CLEAN_RESULT_CSAM)

    empty_path = TEST_FILES_DIR / "empty.txt"
    with empty_path.open("rb") as f:
        response = client.post("/scan", files={"file": ("empty.txt", f, "text/plain")})

    assert response.status_code == 200

    body = response.json()
    assert body["filename"] == "empty.txt"
    assert body["malware_detected"] is False


def test_scan_clean_file_treated_as_clean(monkeypatch) -> None:
    _mock_scan_with_clamav(monkeypatch, CLEAN_RESULT)
    _mock_scan_with_csam(monkeypatch, CLEAN_RESULT_CSAM)
    clean_path = TEST_FILES_DIR / "clean.txt"
    with clean_path.open("rb") as f:
        response = client.post("/scan", files={"file": ("clean.txt", f, "text/plain")})

    assert response.status_code == 200

    body = response.json()
    assert body["filename"] == "clean.txt"
    assert body["malware_detected"] is False


def test_scan_eicar_file_detects_malware(monkeypatch, tmp_path) -> None:
    """
    Use a writable quarantine dir: default /var/filescan/quarantine is not
    writable on CI runners.
    """
    monkeypatch.setattr("main.QUARANTINE_DIR", str(tmp_path))

    _mock_scan_with_clamav(
        monkeypatch,
        (True, "Malware detected by ClamAV.", "Eicar-Test-Signature"),
    )
    _mock_scan_with_csam(monkeypatch, CLEAN_RESULT_CSAM)

    eicar_file = eicar_test_fileobj()
    response = client.post(
        "/scan",
        files={"file": ("eicar.txt", eicar_file, "text/plain")},
    )

    assert response.status_code == 200

    body = response.json()
    assert body["filename"] == "eicar.txt"
    assert body["malware_detected"] is True
    # Signature name can vary slightly depending on definitions, so just assert it's present.
    assert "signature" in body
    assert isinstance(body["signature"], str) and body["signature"]
    assert body.get("source") == "clamav"
    assert "quarantine_id" in body
    assert isinstance(body["quarantine_id"], str) and body["quarantine_id"]


def test_scan_csam_detected(monkeypatch) -> None:
    """When CSAM scanner returns positive, response has malware_detected True and source csam."""
    _mock_scan_with_clamav(monkeypatch, CLEAN_RESULT)
    _mock_scan_with_csam(
        monkeypatch,
        (True, "CSAM detected.", "PhotoDNA-match"),
    )
    with (TEST_FILES_DIR / "clean.txt").open("rb") as f:
        response = client.post("/scan", files={"file": ("clean.txt", f, "text/plain")})

    assert response.status_code == 200

    body = response.json()
    assert body["filename"] == "clean.txt"
    assert body["malware_detected"] is True
    assert body["detail"] == "CSAM detected."
    assert body.get("signature") == "PhotoDNA-match"
    assert body.get("source") == "csam"


def test_scan_prefers_clamav_when_both_scanners_detect_malware(
    monkeypatch, tmp_path
) -> None:
    monkeypatch.setattr("main.QUARANTINE_DIR", str(tmp_path))
    monkeypatch.setattr("main.notify_malware_quarantined", lambda **_: None)
    _mock_scan_with_clamav(
        monkeypatch, (True, "ClamAV detected malware.", "ClamAV-signature")
    )
    _mock_scan_with_csam(
        monkeypatch, (True, "CSAM detected.", "CSAM-signature")
    )

    with (TEST_FILES_DIR / "clean.txt").open("rb") as f:
        response = client.post("/scan", files={"file": ("clean.txt", f, "text/plain")})

    assert response.status_code == 200
    body = response.json()
    assert body["malware_detected"] is True
    assert body["detail"] == "ClamAV detected malware."
    assert body["signature"] == "ClamAV-signature"
    assert body["source"] == "clamav"


def test_scan_large_clean_file_treated_as_clean(monkeypatch) -> None:
    _mock_scan_with_clamav(monkeypatch, CLEAN_RESULT)
    _mock_scan_with_csam(monkeypatch, CLEAN_RESULT_CSAM)
    large_clean_path = TEST_FILES_DIR / "large_clean.txt"
    with large_clean_path.open("rb") as f:
        response = client.post(
            "/scan",
            files={"file": ("large_clean.txt", f, "text/plain")},
        )

    assert response.status_code == 200

    body = response.json()
    assert body["filename"] == "large_clean.txt"
    assert body["malware_detected"] is False


def test_scan_fake_binary_image_treated_as_clean(monkeypatch) -> None:
    """
    Ensure that a file uploaded with an image content-type but non-image content
    is still treated purely based on its bytes by ClamAV.
    """
    _mock_scan_with_clamav(monkeypatch, CLEAN_RESULT)
    _mock_scan_with_csam(monkeypatch, CLEAN_RESULT_CSAM)

    fake_image_path = TEST_FILES_DIR / "fake_image.bin"
    with fake_image_path.open("rb") as f:
        response = client.post(
            "/scan",
            files={"file": ("fake.png", f, "image/png")},
        )

    assert response.status_code == 200

    body = response.json()
    assert body["filename"] == "fake.png"
    assert body["malware_detected"] is False


def test_notify_malware_quarantined_builds_and_posts_event(monkeypatch) -> None:
    """
    notify_malware_quarantined should build a generic envelope and POST it
    to the configured backend URL when alerts are enabled.
    """
    posted: list[dict[str, Any]] = []

    class DummyResponse:
        def __init__(self) -> None:
            self.status_code = 200
            self.text = ""

    def fake_post(
        url: str, json: dict[str, Any], headers: dict[str, str], timeout: float
    ) -> DummyResponse:
        posted.append(
            {"url": url, "json": json, "headers": headers, "timeout": timeout}
        )
        return DummyResponse()

    monkeypatch.setenv("FILESCAN_ALERTS_ENABLED", "true")
    monkeypatch.setenv("ALERTS_BACKEND_URL", "http://backend/internal/security-events")
    monkeypatch.setenv("ALERTS_BACKEND_TOKEN", "secret-token")
    monkeypatch.setattr("notification_helpers.httpx.post", fake_post)

    event = {
        "filename": "eicar.txt",
        "signature": "EICAR-TEST",
        "source": "clamav",
        "quarantine_id": "abc123",
        "detail": "Malware detected by ClamAV.",
    }

    notify_malware_quarantined(event)

    assert posted, "Expected notify_malware_quarantined to POST an event"
    sent = posted[0]
    assert sent["url"] == "http://backend/internal/security-events"
    assert sent["headers"]["X-Internal-Token"] == "secret-token"
    envelope = sent["json"]
    assert envelope["type"] == "malware_quarantined"
    assert envelope["producer"] == "filescan"
    assert envelope["payload"]["filename"] == "eicar.txt"
    assert envelope["payload"]["quarantine_id"] == "abc123"


def test_healthcheck_returns_503_when_clamav_unavailable(monkeypatch) -> None:
    async def _fake_scan(_file_bytes: bytes) -> tuple[bool, str, str | None]:
        raise RuntimeError("ClamAV daemon is not responding")

    monkeypatch.setattr("main.scan_with_clamav", _fake_scan)

    response = client.get("/health")
    assert response.status_code == 503
    assert "ClamAV" in response.json()["detail"]


def test_scan_returns_403_when_token_invalid(monkeypatch) -> None:
    monkeypatch.setenv("FILESCAN_INTERNAL_TOKEN", "expected-secret")

    clean_path = TEST_FILES_DIR / "clean.txt"
    with clean_path.open("rb") as f:
        response = client.post(
            "/scan",
            files={"file": ("clean.txt", f, "text/plain")},
            headers={"X-Filescan-Token": "wrong-token"},
        )

    assert response.status_code == 403
    assert response.json()["detail"] == "Unauthorized"


def test_scan_returns_503_when_scanner_raises(monkeypatch) -> None:
    async def _fake_scan(_file_bytes: bytes) -> tuple[bool, str, str | None]:
        raise RuntimeError("scanner failure")

    monkeypatch.setattr("main.scan_with_clamav", _fake_scan)
    monkeypatch.setattr("main.scan_with_csam", _fake_scan)

    clean_path = TEST_FILES_DIR / "clean.txt"
    with clean_path.open("rb") as f:
        response = client.post("/scan", files={"file": ("clean.txt", f, "text/plain")})

    assert response.status_code == 503
    assert response.json()["detail"] == "scanner failure"


def test_notify_malware_quarantined_optional_payload_fields(monkeypatch) -> None:
    posted: list[dict[str, Any]] = []

    class DummyResponse:
        def __init__(self) -> None:
            self.status_code = 200
            self.text = ""

    def fake_post(
        url: str, json: dict[str, Any], headers: dict[str, str], timeout: float
    ) -> DummyResponse:
        posted.append(
            {"url": url, "json": json, "headers": headers, "timeout": timeout}
        )
        return DummyResponse()

    monkeypatch.setenv("FILESCAN_ALERTS_ENABLED", "true")
    monkeypatch.setenv("ALERTS_BACKEND_URL", "http://backend/internal/security-events")
    monkeypatch.setenv("ALERTS_BACKEND_TOKEN", "secret-token")
    monkeypatch.setattr("notification_helpers.httpx.post", fake_post)

    event = {
        "filename": "eicar.txt",
        "signature": "EICAR-TEST",
        "source": "clamav",
        "quarantine_id": "abc123",
        "detail": "Malware detected by ClamAV.",
        "content_type": "text/plain",
        "size_bytes": 68,
        "extra": {"note": "test"},
    }

    notify_malware_quarantined(event)

    assert posted
    payload = posted[0]["json"]["payload"]
    assert payload["content_type"] == "text/plain"
    assert payload["size_bytes"] == 68
    assert payload["extra"] == {"note": "test"}
