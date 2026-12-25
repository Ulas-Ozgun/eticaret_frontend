"""Generate CLIP vectors for distinct catalog images and copy them to matching products."""

from __future__ import annotations

import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
BACKEND = Path(r"C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi")
CLIP = "http://127.0.0.1:8000/embed"
EMBED_KEY = "ozgun-local-embed-key"
USER_AGENT = "OzgunShopCatalog/1.0 (graduation demo; local embedding rebuild)"


def connection_parts() -> dict[str, str]:
    listed = subprocess.check_output(
        ["dotnet", "user-secrets", "list"],
        cwd=str(BACKEND),
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    conn = ""
    for line in listed.splitlines():
        if line.startswith("ConnectionStrings:DefaultConnection = "):
            conn = line.split(" = ", 1)[1].strip()
            break
    if not conn:
        raise SystemExit("connection missing")
    parts: dict[str, str] = {}
    for item in conn.split(";"):
        if "=" in item:
            key, value = item.split("=", 1)
            parts[key.strip().lower()] = value.strip()
    return parts


def psql(parts: dict[str, str], args: list[str]) -> str:
    env = os.environ.copy()
    env["PGPASSWORD"] = parts.get("password", "")
    return subprocess.check_output(
        [
            PSQL,
            "-h",
            parts.get("host", "localhost"),
            "-p",
            parts.get("port", "5432"),
            "-U",
            parts.get("username", "postgres"),
            "-d",
            parts.get("database", "bitirme_projesi"),
            "-v",
            "ON_ERROR_STOP=1",
            "-t",
            "-A",
            *args,
        ],
        env=env,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def download(url: str) -> tuple[bytes, str]:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=40) as resp:
        data = resp.read()
        content_type = resp.headers.get_content_type() or "image/jpeg"
    if not data:
        raise RuntimeError("empty image")
    if len(data) > 5 * 1024 * 1024:
        raise RuntimeError("image too large")
    return data, content_type


def embed(image: bytes, content_type: str) -> list[float]:
    req = urllib.request.Request(
        CLIP,
        data=image,
        method="POST",
        headers={
            "Content-Type": content_type if content_type.startswith("image/") else "image/jpeg",
            "X-Embed-Key": EMBED_KEY,
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    vector = payload.get("embedding") or []
    if len(vector) != 512:
        raise RuntimeError(f"bad dim {len(vector)}")
    return [float(value) for value in vector]


def vector_literal(values: list[float]) -> str:
    return "[" + ",".join(f"{value:.8f}" for value in values) + "]"


def main() -> None:
    parts = connection_parts()
    urls = [
        line.strip()
        for line in psql(
            parts,
            [
                "-c",
                'SELECT DISTINCT "ImageUrl" FROM "Products" WHERE "IsApproved" AND "ImageVector" IS NULL AND "ImageUrl" IS NOT NULL ORDER BY 1;',
            ],
        ).splitlines()
        if line.strip()
    ]
    print(f"distinct={len(urls)}")
    done = 0
    failed = 0
    for index, url in enumerate(urls, start=1):
        try:
            image, content_type = download(url)
            vector = embed(image, content_type)
            literal = vector_literal(vector)
            with tempfile.TemporaryDirectory() as folder:
                sql = Path(folder) / "update.sql"
                escaped = url.replace("'", "''")
                sql.write_text(
                    'UPDATE "Products" SET "ImageVector" = '
                    + f"'{literal}'::vector WHERE \"ImageUrl\" = '{escaped}' AND \"ImageVector\" IS NULL;",
                    encoding="utf-8",
                )
                psql(parts, ["-f", str(sql)])
            done += 1
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, RuntimeError, OSError) as exc:
            failed += 1
            print(f"fail {index}/{len(urls)} {type(exc).__name__}")
        if index % 10 == 0 or index == len(urls):
            print(f"progress {index}/{len(urls)} ok={done} fail={failed}")
        time.sleep(0.15)
    remaining = psql(
        parts,
        ['-c', 'SELECT COUNT(*) FROM "Products" WHERE "IsApproved" AND "ImageVector" IS NULL;'],
    ).strip()
    print(f"remaining={remaining}")


if __name__ == "__main__":
    main()
