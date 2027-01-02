# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Integration tests: backend image upload flow + real filescan service.

These tests assume that the filescan service is reachable from the backend
container (e.g. via docker-compose with the filescan service running on
http://filescan:9101) and that the backend is configured with FILESCAN_URL
or FILESCAN_BASE_URL accordingly.
"""

from __future__ import annotations

import contextlib
import io
import os
import time
from typing import Any

import httpx
import pytest
from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image as TestImage
from rest_framework import status
from rest_framework.test import APIClient

from communities.organizations.factories import OrganizationFactory
from content.models import Image

pytestmark = pytest.mark.filescan_integration


@pytest.fixture(scope="session", autouse=True)
def _wait_for_filescan_health() -> None:
    """
    Ensure the filescan service is healthy before running integration tests.

    This avoids flakiness when ClamAV or other scanners are still warming up
    and would otherwise cause transient "could not be scanned" errors.
    """
    health_url = os.getenv("FILESCAN_HEALTH_URL", "http://filescan:9101/health")
    max_attempts = 20
    for _ in range(max_attempts):
        with contextlib.suppress(httpx.RequestError):
            response = httpx.get(health_url, timeout=5.0)
            if response.status_code == status.HTTP_200_OK:
                return

        time.sleep(0.5)

    pytest.skip(f"filescan service not ready at {health_url}")


def _make_clean_image_file(name: str = "clean.jpg") -> SimpleUploadedFile:
    img = TestImage.new("RGB", (100, 100), color="red")
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/jpeg")


def _make_eicar_file(name: str = "eicar.txt") -> SimpleUploadedFile:
    """
    Create a SimpleUploadedFile containing the standard EICAR test string.

    This string is a safe, industry-standard antivirus test pattern.
    """
    eicar_bytes = (
        b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
    )
    return SimpleUploadedFile(name, eicar_bytes, content_type="text/plain")


def _base_payload(org_id: str, file: SimpleUploadedFile) -> dict[str, Any]:
    return {
        "entity_id": org_id,
        "entity_type": "organization",
        "file_object": file,
    }


@pytest.mark.django_db
def test_content_filescan_integration_clean_image_upload_passes_filescan(
    client: APIClient,
) -> None:
    """
    Clean image should be accepted end-to-end (backend + filescan).
    """
    org = OrganizationFactory()

    # The first call to the filescan service can occasionally fail with a transient
    # "could not be scanned" error if the underlying scanners are still warming up.
    # To keep this integration test robust while still asserting the desired
    # behavior, retry a small number of times on that specific condition.
    max_attempts = 5
    last_response = None
    for attempt in range(max_attempts):
        file = _make_clean_image_file()
        data = _base_payload(str(org.id), file)
        response = client.post("/v1/content/images", data, format="multipart")
        last_response = response
        if response.status_code == status.HTTP_201_CREATED:
            break

        body = response.json()
        if (
            body.get("nonFieldErrors")
            == ["The file could not be scanned. Please try again later."]
            and attempt < max_attempts - 1
        ):
            time.sleep(0.5)
            continue

        # Temporary debug to understand unexpected 4xx responses in CI/local runs.
        print("unexpected /v1/content/images response:", response.status_code, body)
        break

    assert last_response is not None
    assert last_response.status_code == status.HTTP_201_CREATED

    body = last_response.json()
    assert len(body) == 1
    assert Image.objects.count() == 1
    assert "fileObject" in body[0]


@pytest.mark.django_db
def test_content_filescan_integration_malware_eicar_upload_rejected_by_filescan(
    client: APIClient,
) -> None:
    """
    EICAR test file should be rejected by the backend after filescan flags it.
    """
    org = OrganizationFactory()

    max_attempts = 5
    response = None
    for attempt in range(max_attempts):
        file = _make_eicar_file()
        data = _base_payload(str(org.id), file)
        response = client.post("/v1/content/images", data, format="multipart")
        body = response.json()
        # Treat transient "could not be scanned" errors as retryable warm-up issues.
        if (
            body.get("nonFieldErrors")
            == ["The file could not be scanned. Please try again later."]
            and attempt < max_attempts - 1
        ):
            time.sleep(0.5)
            break

    assert response is not None
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    # Serializer raises a non-field ValidationError -> DRF exposes it under nonFieldErrors.
    assert "The uploaded file was rejected by the security scan." in body.get(
        "nonFieldErrors", []
    )
    # No Image records should have been created.
    assert Image.objects.count() == 0


@pytest.mark.django_db
def test_content_filescan_integration_large_clean_image_still_passes_filescan(
    client: APIClient,
) -> None:
    """
    Large-but-allowed clean image should still pass both size and scan checks.
    """
    org = OrganizationFactory()

    # Generate a reasonably large JPEG under IMAGE_UPLOAD_MAX_FILE_SIZE.
    img = TestImage.new("RGB", (1500, 1500), color="blue")
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    image_bytes = buf.getvalue()

    # Sanity check that we're under the configured limit so this is not rejected by size.
    assert len(image_bytes) < settings.IMAGE_UPLOAD_MAX_FILE_SIZE

    max_attempts = 5
    response = None
    for attempt in range(max_attempts):
        # A fresh upload object resets the stream for each retry.
        file = SimpleUploadedFile(
            "large_clean.jpg",
            image_bytes,
            content_type="image/jpeg",
        )
        data = _base_payload(str(org.id), file)
        response = client.post("/v1/content/images", data, format="multipart")
        if response.status_code == status.HTTP_201_CREATED:
            break
        body = response.json()
        if (
            body.get("nonFieldErrors")
            == ["The file could not be scanned. Please try again later."]
            and attempt < max_attempts - 1
        ):
            time.sleep(0.5)
            continue
        print(
            "unexpected /v1/content/images response (large_clean):",
            response.status_code,
            body,
        )
        break

    assert response is not None
    assert response.status_code == status.HTTP_201_CREATED
    assert Image.objects.count() == 1


@pytest.mark.django_db
def test_content_filescan_integration_fake_image_binary_handled_gracefully(
    client: APIClient,
) -> None:
    """
    A file uploaded as image content-type but with non-image bytes should
    be handled gracefully (2xx or 4xx, but not 5xx).
    """
    org = OrganizationFactory()
    # Non-image bytes but declared as image.
    fake_bytes = b"\x00\x01\x02notanimage"
    file = SimpleUploadedFile(
        "fake.png",
        fake_bytes,
        content_type="image/png",
    )

    data = _base_payload(str(org.id), file)
    response = client.post("/v1/content/images", data, format="multipart")

    assert response.status_code in (201, 400)
