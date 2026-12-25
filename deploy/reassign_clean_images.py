"""Drop mismatched Unsplash photos from cached pools and reassign catalog images."""

from __future__ import annotations

import csv
import json
import os
import subprocess
import tempfile
from collections import Counter
from pathlib import Path

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
BACKEND = Path(r"C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi")
BACKUP = Path.home() / "OzgunShopBackups" / "catalog-before-rewrite.csv"
POOL_CACHE = Path.home() / "OzgunShopBackups" / "unsplash-product-pools.json"

# Import naming helpers from the rebuild script.
import importlib.util

spec = importlib.util.spec_from_file_location(
    "rebuild",
    Path(__file__).with_name("rebuild_catalog_final.py"),
)
rebuild = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rebuild)

STRICT = {
    "sneakers": (["sneaker", "shoe", "shoes"], ["headphone"]),
    "sandals": (["sandal", "flip flop", "slipper"], []),
    "heels": (["heel", "pump", "stiletto"], ["balloon", "engagement", "rock"]),
    "boots": (["boot"], []),
    "handbag": (["handbag", "purse", "bag", "tote"], ["case"]),
    "backpack": (["backpack", "bakcpack"], []),
    "wallet": (["wallet"], ["phone", "euro"]),
    "lipstick": (["lipstick", "lip gloss", "lipgloss"], ["pen", "pastr"]),
    "nail": (["nail polish", "polish"], []),
    "perfume": (["perfume", "fragrance", "cologne"], ["cigarette", "wine", "textile", "straw"]),
    "deodorant": (["deodorant"], []),
    "makeup": (["makeup", "eyeshadow", "palette", "brush"], ["tablet", "lollipop"]),
    "watch": (["watch"], []),
    "sunglasses": (["sunglass", "sunglasses"], ["toothbrush", "eyeglass"]),
    "tshirt": (["shirt", "tshirt", "t-shirt", "tee"], ["art", "jacket", "gloves"]),
    "shirt": (["shirt"], ["boot"]),
    "jeans": (["jean", "denim"], []),
    "dress": (["dress"], []),
    "cream": (["cream", "skincare", "jar", "cosmetic"], ["peanut", "bamboo", "billboard"]),
    "belt": (["belt"], ["bag", "sling"]),
    "cap": (["cap", "hat"], ["onesie"]),
}


def connection_parts() -> dict[str, str]:
    return rebuild.connection_parts()


def run_psql(parts: dict[str, str], args: list[str]) -> None:
    rebuild.run_psql(parts, args)


def clean_pools() -> dict[str, list[dict]]:
    raw = json.loads(POOL_CACHE.read_text(encoding="utf-8"))
    cleaned: dict[str, list[dict]] = {}
    for name, rows in raw.items():
        must, reject = STRICT[name]
        kept = []
        for row in rows:
            alt = (row.get("alt") or "").lower()
            if alt.strip() in {"", "text"}:
                continue
            if not any(token in alt for token in must):
                continue
            if any(token in alt for token in reject):
                continue
            kept.append(row)
        if not kept:
            raise SystemExit(f"pool emptied: {name}")
        cleaned[name] = kept
        print(f"{name} {len(rows)} -> {len(kept)}")
    POOL_CACHE.write_text(json.dumps(cleaned, ensure_ascii=False, indent=2), encoding="utf-8")
    return cleaned


def tidy_name(name: str) -> str:
    return (
        name.replace("krem krem", "cilt kremi")
        .replace("Krem krem", "Cilt kremi")
    )


def main() -> None:
    pools = clean_pools()
    originals = {}
    with BACKUP.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            originals[int(row["Id"])] = row

    parts = connection_parts()
    with tempfile.TemporaryDirectory() as folder:
        updates = Path(folder) / "images.csv"
        assigned = Counter()
        with updates.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(["Id", "Name", "Description", "ImageUrl", "ImageCredit"])
            for product_id, row in originals.items():
                name, product_type = rebuild.build_name(row["Name"], row["Category"])
                name = tidy_name(name)
                description = rebuild.build_description(product_id, name, product_type, row["Name"])
                description = description.replace("krem krem", "cilt kremi").replace("Krem krem", "Cilt kremi")
                image = rebuild.pick_image(pools, product_type, assigned[product_type])
                assigned[product_type] += 1
                writer.writerow([product_id, name, description, image["url"], image["credit"]])

        sql = f"""
        CREATE TEMP TABLE catalog_images (
            "Id" int,
            "Name" text,
            "Description" text,
            "ImageUrl" text,
            "ImageCredit" text
        );
        \\copy catalog_images FROM '{str(updates).replace(chr(92), '/')}' CSV HEADER
        UPDATE "Products" p
        SET "Name" = t."Name",
            "Description" = t."Description",
            "ImageUrl" = t."ImageUrl",
            "ImageCredit" = t."ImageCredit",
            "ImageVector" = NULL
        FROM catalog_images t
        WHERE p."Id" = t."Id";
        """
        script = Path(folder) / "apply.sql"
        script.write_text(sql, encoding="utf-8")
        run_psql(parts, ["-f", str(script)])
        print(f"reassigned={sum(assigned.values())}")


if __name__ == "__main__":
    main()
