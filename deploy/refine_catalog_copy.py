"""Rebuild distinctive Turkish names and unique descriptions from the backup."""

from __future__ import annotations

import csv
import os
import subprocess
import tempfile
from pathlib import Path

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
BACKEND = Path(r"C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi")
BACKUP = Path.home() / "OzgunShopBackups" / "catalog-before-rewrite.csv"

WORDS = {
    "analog": "analog",
    "analogue": "analog",
    "digital": "dijital",
    "chronograph": "kronograf",
    "leather": "deri",
    "leatherette": "deri görünümlü",
    "metal": "metal",
    "printed": "baskılı",
    "striped": "çizgili",
    "check": "kareli",
    "checks": "kareli",
    "solid": "düz",
    "casual": "günlük",
    "formal": "klasik",
    "sports": "spor",
    "sport": "spor",
    "slim": "dar kesim",
    "regular": "rahat kesim",
    "round": "yuvarlak",
    "square": "kare",
    "mesh": "file",
    "knit": "örgü",
    "cotton": "pamuklu",
    "denim": "kot",
    "floral": "çiçekli",
    "graphic": "baskılı",
    "hoodie": "kapüşonlu",
    "sleeveless": "kolsuz",
    "long": "uzun",
    "mini": "mini",
    "maxi": "uzun",
    "bridal": "özel gün",
    "party": "davet",
    "running": "koşu",
    "walking": "yürüyüş",
    "training": "antrenman",
    "günlük": "günlük",
    "spor": "spor",
    "klasik": "klasik",
    "deri": "deri",
    "baskılı": "baskılı",
    "çizgili": "çizgili",
    "kareli": "kareli",
    "analog": "analog",
    "dijital": "dijital",
}

SKIP = {
    "men", "mens", "women", "womens", "woman", "boy", "boys", "girl", "girls",
    "unisex", "erkek", "kadın", "çocuk", "için", "renk", "ve", "ile", "the",
    "of", "pack", "set", "for", "with", "a", "in",
}


def connection_parts() -> dict[str, str]:
    listed = subprocess.check_output(
        ["dotnet", "user-secrets", "list"],
        cwd=str(BACKEND),
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    for line in listed.splitlines():
        if line.startswith("ConnectionStrings:DefaultConnection = "):
            conn = line.split(" = ", 1)[1].strip()
            break
    else:
        raise SystemExit("connection missing")
    parts: dict[str, str] = {}
    for item in conn.split(";"):
        if "=" in item:
            key, value = item.split("=", 1)
            parts[key.strip().lower()] = value.strip()
    return parts


def run_psql(parts: dict[str, str], args: list[str]) -> str:
    env = os.environ.copy()
    env["PGPASSWORD"] = parts.get("password", "")
    cmd = [
        PSQL,
        "-h", parts.get("host", "localhost"),
        "-p", parts.get("port", "5432"),
        "-U", parts.get("username", "postgres"),
        "-d", parts.get("database", "bitirme_projesi"),
        "-v", "ON_ERROR_STOP=1",
        *args,
    ]
    return subprocess.check_output(cmd, env=env, text=True, encoding="utf-8", errors="replace")


def tokens(text: str) -> list[str]:
    cleaned = (
        text.lower()
        .replace("’", "'")
        .replace("&", " ")
        .replace("/", " ")
        .replace("-", " ")
    )
    return [part.strip(".,;:()[]") for part in cleaned.split() if part.strip(".,;:()[]")]


def descriptors(original: str) -> list[str]:
    found: list[str] = []
    for token in tokens(original):
        mapped = WORDS.get(token)
        if mapped and mapped not in found:
            found.append(mapped)
        if len(found) == 2:
            break
    return found


KOZMETIK = [
    ("lipstick", "ruj"),
    ("ruj", "ruj"),
    ("perfume", "parfüm"),
    ("parfüm", "parfüm"),
    ("deo", "deodorant"),
    ("nail", "oje"),
    ("oje", "oje"),
    ("liner", "eyeliner"),
    ("kajal", "göz kalemi"),
    ("foundation", "fondöten"),
    ("cream", "krem"),
    ("lotion", "losyon"),
    ("losyon", "losyon"),
    ("serum", "serum"),
    ("mask", "maske"),
]


GIYIM = [
    ("tişört", "tişört"),
    ("tshirt", "tişört"),
    ("shirt", "gömlek"),
    ("gömlek", "gömlek"),
    ("jean", "kot pantolon"),
    ("dress", "elbise"),
    ("elbise", "elbise"),
    ("jacket", "ceket"),
    ("ceket", "ceket"),
    ("kurta", "kurta"),
    ("top", "üst"),
    ("üst", "üst"),
]


def refill_generic(current: str, original: str) -> str:
    lower = original.lower()
    if current.endswith("bakım ürünü") or current == "Bakım ürünü":
        for needle, label in KOZMETIK:
            if needle in lower:
                return current.replace("bakım ürünü", label).replace("Bakım ürünü", label.capitalize())
    if "giyim ürünü" in current:
        for needle, label in GIYIM:
            if needle in lower:
                return current.replace("giyim ürünü", label)
    return current


def refine_name(current: str, original: str) -> str:
    current = refill_generic(current, original)
    extras = [item for item in descriptors(original) if item not in current.lower()]
    if not extras:
        return current
    parts = current.split()
    # Keep gender/color at the front, then distinctive descriptors, then type.
    insert_at = 0
    if parts and parts[0] in {"Erkek", "Kadın", "Unisex", "Çocuk"}:
        insert_at = 1
        if len(parts) > 1 and parts[1] in {
            "siyah", "beyaz", "mavi", "kırmızı", "yeşil", "sarı", "gri", "pembe",
            "mor", "bordo", "bej", "krem", "taba", "lacivert", "kahverengi",
            "turuncu", "altın", "gümüş", "zeytin", "çok",
        }:
            insert_at = 2 if parts[1] != "çok" else 3
    new_parts = parts[:insert_at] + extras + parts[insert_at:]
    name = " ".join(new_parts)
    return name[:1].upper() + name[1:]


def refine_description(product_id: int, name: str, current: str) -> str:
    base = current.split(" Görsel temsilidir.")[0].strip()
    return (
        f"{base} Ürün kodu {product_id}. "
        f"Görsel temsilidir. Stok ve beden bilgisi ürün sayfasında yer alır."
    )


def main() -> None:
    parts = connection_parts()
    with BACKUP.open(newline="", encoding="utf-8") as handle:
        originals = {int(row["Id"]): row for row in csv.DictReader(handle)}

    with tempfile.TemporaryDirectory() as folder:
        current_path = Path(folder) / "current.csv"
        run_psql(
            parts,
            ["-c", f"\\copy (SELECT \"Id\", \"Name\", \"Description\" FROM \"Products\" WHERE \"IsApproved\") TO '{str(current_path).replace(chr(92), '/')}' CSV HEADER"],
        )
        with current_path.open(newline="", encoding="utf-8") as handle:
            current_rows = list(csv.DictReader(handle))

        updates = Path(folder) / "refined.csv"
        with updates.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(["Id", "Name", "Description"])
            for row in current_rows:
                product_id = int(row["Id"])
                original = originals.get(product_id, {}).get("Name", row["Name"])
                name = refine_name(row["Name"], original)
                writer.writerow([product_id, name, refine_description(product_id, name, row["Description"])])

        sql = f"""
        CREATE TEMP TABLE catalog_refine ("Id" int, "Name" text, "Description" text);
        \\copy catalog_refine FROM '{str(updates).replace(chr(92), '/')}' CSV HEADER
        UPDATE "Products" p
        SET "Name" = t."Name",
            "Description" = t."Description"
        FROM catalog_refine t
        WHERE p."Id" = t."Id";
        """
        script = Path(folder) / "apply.sql"
        script.write_text(sql, encoding="utf-8")
        run_psql(parts, ["-f", str(script)])
        print(f"refined={len(current_rows)}")


if __name__ == "__main__":
    main()
