"""Swap mismatched shoe photos for Unsplash images and repair generic care names."""

from __future__ import annotations

import csv
import json
import os
import subprocess
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
BACKEND = Path(r"C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi")
BACKUP = Path.home() / "OzgunShopBackups" / "catalog-before-rewrite.csv"

CARE = [
    ("lip gloss", "dudak parlatıcısı"),
    ("lipstick", "ruj"),
    ("liplast", "dudak parlatıcısı"),
    ("lip", "dudak ürünü"),
    ("perfume", "parfüm"),
    ("parfüm", "parfüm"),
    ("deo", "deodorant"),
    ("nail", "oje"),
    ("eyeliner", "eyeliner"),
    ("eye pencil", "göz kalemi"),
    ("kajal", "göz kalemi"),
    ("compact", "pudra"),
    ("powder", "pudra"),
    ("blusher", "allık"),
    ("foundation", "fondöten"),
    ("concealer", "kapatıcı"),
    ("mascara", "maskara"),
    ("toner", "tonik"),
    ("remover", "makyaj temizleyici"),
    ("sunscreen", "güneş kremi"),
    ("creme", "krem"),
    ("cream", "krem"),
    ("lotion", "losyon"),
    ("serum", "serum"),
    ("hair", "saç boyası"),
    ("colorsilk", "saç boyası"),
]


def connection_parts() -> dict[str, str]:
    listed = subprocess.check_output(
        ["dotnet", "user-secrets", "list"], cwd=str(BACKEND), text=True, encoding="utf-8", errors="replace"
    )
    key = ""
    conn = ""
    for line in listed.splitlines():
        if line.startswith("ConnectionStrings:DefaultConnection = "):
            conn = line.split(" = ", 1)[1].strip()
        if line.startswith("Unsplash:AccessKey = "):
            key = line.split(" = ", 1)[1].strip()
    parts: dict[str, str] = {"unsplash": key}
    for item in conn.split(";"):
        if "=" in item:
            k, v = item.split("=", 1)
            parts[k.strip().lower()] = v.strip()
    return parts


def run_psql(parts: dict[str, str], args: list[str]) -> None:
    env = os.environ.copy()
    env["PGPASSWORD"] = parts.get("password", "")
    subprocess.check_call(
        [
            PSQL,
            "-h", parts.get("host", "localhost"),
            "-p", parts.get("port", "5432"),
            "-U", parts.get("username", "postgres"),
            "-d", parts.get("database", "bitirme_projesi"),
            "-v", "ON_ERROR_STOP=1",
            *args,
        ],
        env=env,
    )


def unsplash_shoes(key: str) -> list[dict]:
    queries = ["sneakers product", "leather shoes", "sandals", "boots fashion"]
    seen: set[str] = set()
    pool: list[dict] = []
    for query in queries:
        params = urllib.parse.urlencode({"query": query, "per_page": 30, "orientation": "squarish"})
        req = urllib.request.Request(
            f"https://api.unsplash.com/search/photos?{params}",
            headers={"Authorization": f"Client-ID {key}", "Accept-Version": "v1"},
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for item in data.get("results") or []:
            image_id = str(item.get("id") or "")
            url = ((item.get("urls") or {}).get("regular")) or ""
            if not image_id or not url or image_id in seen:
                continue
            seen.add(image_id)
            user = (item.get("user") or {}).get("name") or "Unsplash"
            page = ((item.get("links") or {}).get("html")) or "https://unsplash.com"
            pool.append({"url": url, "credit": f"Fotoğraf: {user} / Unsplash ({page})"})
        time.sleep(1)
    if not pool:
        raise SystemExit("no unsplash shoe images")
    print(f"shoe-images={len(pool)}")
    return pool


def care_name(current: str, original: str) -> str:
    if "bakım ürünü" not in current.lower() and current != "Bakım ürünü":
        return current
    lower = original.lower()
    label = "bakım ürünü"
    for needle, mapped in CARE:
        if needle in lower:
            label = mapped
            break
    gender = ""
    for token, pretty in (("kadın", "Kadın"), ("erkek", "Erkek"), ("unisex", "Unisex")):
        if token in current.lower() or token in lower:
            gender = pretty
            break
    color = ""
    for item in ("kırmızı", "pembe", "bordo", "bej", "siyah", "beyaz", "kahverengi", "mor"):
        if item in current.lower() or item in lower:
            color = item
            break
    parts = [part for part in (gender, color, label) if part]
    name = " ".join(parts)
    return name[:1].upper() + name[1:]


def main() -> None:
    parts = connection_parts()
    shoes = unsplash_shoes(parts["unsplash"])
    originals = {}
    with BACKUP.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            originals[int(row["Id"])] = row["Name"]

    with tempfile.TemporaryDirectory() as folder:
        current = Path(folder) / "current.csv"
        run_psql(
            parts,
            ["-c", f"\\copy (SELECT p.\"Id\", p.\"Name\", c.\"Name\" AS \"Category\" FROM \"Products\" p JOIN \"Categories\" c ON c.\"Id\"=p.\"CategoryId\" WHERE p.\"IsApproved\") TO '{str(current).replace(chr(92), '/')}' CSV HEADER"],
        )
        with current.open(newline="", encoding="utf-8") as handle:
            rows = list(csv.DictReader(handle))

        updates = Path(folder) / "fix.csv"
        with updates.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(["Id", "Name", "ImageUrl", "ImageCredit", "TouchImage"])
            shoe_index = 0
            for row in rows:
                product_id = int(row["Id"])
                name = care_name(row["Name"], originals.get(product_id, row["Name"]))
                if row["Category"] == "Ayakkabı":
                    image = shoes[shoe_index % len(shoes)]
                    shoe_index += 1
                    writer.writerow([product_id, name, image["url"], image["credit"], "1"])
                else:
                    writer.writerow([product_id, name, "", "", "0"])

        sql = f"""
        CREATE TEMP TABLE catalog_fix ("Id" int, "Name" text, "ImageUrl" text, "ImageCredit" text, "TouchImage" int);
        \\copy catalog_fix FROM '{str(updates).replace(chr(92), '/')}' CSV HEADER
        UPDATE "Products" p
        SET "Name" = t."Name",
            "ImageUrl" = CASE WHEN t."TouchImage" = 1 THEN t."ImageUrl" ELSE p."ImageUrl" END,
            "ImageCredit" = CASE WHEN t."TouchImage" = 1 THEN t."ImageCredit" ELSE p."ImageCredit" END,
            "ImageVector" = CASE WHEN t."TouchImage" = 1 THEN NULL ELSE p."ImageVector" END
        FROM catalog_fix t
        WHERE p."Id" = t."Id";
        """
        script = Path(folder) / "apply.sql"
        script.write_text(sql, encoding="utf-8")
        run_psql(parts, ["-f", str(script)])
        print(f"fixed={len(rows)}")


if __name__ == "__main__":
    main()
