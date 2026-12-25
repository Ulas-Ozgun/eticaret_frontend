"""Replace catalog photos with CC0/PDM images and rewrite Turkish copy."""

from __future__ import annotations

import csv
import hashlib
import json
import os
import re
import subprocess
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
BACKEND = Path(r"C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi")
WWWROOT = BACKEND / "wwwroot"
MEDIA = Path(r"C:\Users\ulaso\Desktop\bitirme_projesi\deploy\media")
BACKUP_DIR = Path.home() / "OzgunShopBackups"
USER_AGENT = "OzgunShopCatalog/1.0 (graduation demo; CC0 image import)"

QUERIES = {
    "Ayakkabı": [
        "sneakers",
        "leather shoes",
        "sandals",
        "boots",
        "high heels",
        "flip flops",
        "running shoes",
    ],
    "Çanta": [
        "handbag",
        "backpack",
        "leather bag",
        "tote bag",
        "wallet",
        "shoulder bag",
    ],
    "Kozmetik": [
        "lipstick",
        "perfume bottle",
        "nail polish",
        "face cream",
        "makeup",
        "skincare bottle",
    ],
    "Giyim": [
        "t-shirt",
        "shirt",
        "dress",
        "jeans",
        "jacket",
        "sweater",
        "skirt",
    ],
    "Elektronik": [
        "wristwatch",
        "watch",
        "sunglasses",
        "headphones",
    ],
    "Kitap": [
        "cushion",
        "pillow",
        "home textile",
    ],
}

TYPE_RULES = {
    "Ayakkabı": [
        ("parmak arası", "parmak arası terlik"),
        ("flip", "parmak arası terlik"),
        ("spor ayakkabı", "spor ayakkabı"),
        ("sneaker", "spor ayakkabı"),
        ("koşu", "koşu ayakkabısı"),
        ("runner", "koşu ayakkabısı"),
        ("topuklu", "topuklu ayakkabı"),
        ("heel", "topuklu ayakkabı"),
        ("babet", "babet"),
        ("sandalet", "sandalet"),
        ("sandal", "sandalet"),
        ("bot", "bot"),
        ("boot", "bot"),
        ("terlik", "terlik"),
        ("slipper", "terlik"),
        ("ayakkabı", "ayakkabı"),
        ("shoe", "ayakkabı"),
    ],
    "Çanta": [
        ("sırt çanta", "sırt çantası"),
        ("backpack", "sırt çantası"),
        ("cüzdan", "cüzdan"),
        ("wallet", "cüzdan"),
        ("el çanta", "el çantası"),
        ("handbag", "el çantası"),
        ("omuz", "omuz çantası"),
        ("sling", "çapraz çanta"),
        ("tote", "tote çanta"),
        ("çanta", "çanta"),
        ("bag", "çanta"),
        ("purse", "el çantası"),
    ],
    "Kozmetik": [
        ("ruj", "ruj"),
        ("lipstick", "ruj"),
        ("parfüm", "parfüm"),
        ("perfume", "parfüm"),
        ("edt", "parfüm"),
        ("deodorant", "deodorant"),
        ("deo", "deodorant"),
        ("oje", "oje"),
        ("nail", "oje"),
        ("eyeliner", "eyeliner"),
        ("kalem", "göz kalemi"),
        ("krem", "krem"),
        ("lotion", "losyon"),
        ("losyon", "losyon"),
        ("fondöten", "fondöten"),
    ],
    "Giyim": [
        ("tişört", "tişört"),
        ("tshirt", "tişört"),
        ("gömlek", "gömlek"),
        ("shirt", "gömlek"),
        ("elbise", "elbise"),
        ("dress", "elbise"),
        ("kot", "kot pantolon"),
        ("jean", "kot pantolon"),
        ("pantolon", "pantolon"),
        ("şort", "şort"),
        ("etek", "etek"),
        ("ceket", "ceket"),
        ("jacket", "ceket"),
        ("kazak", "kazak"),
        ("sweater", "kazak"),
        ("mont", "mont"),
        ("yelek", "yelek"),
        ("kurta", "kurta"),
        ("sari", "sari"),
        ("üst", "üst"),
        ("top", "üst"),
    ],
    "Elektronik": [
        ("gözlük", "güneş gözlüğü"),
        ("sunglass", "güneş gözlüğü"),
        ("kulaklık", "kulaklık"),
        ("saat", "kol saati"),
        ("watch", "kol saati"),
    ],
    "Kitap": [
        ("yastık", "yastık kılıfı"),
        ("cushion", "yastık kılıfı"),
    ],
}

CATEGORY_DEFAULT = {
    "Ayakkabı": "ayakkabı",
    "Çanta": "çanta",
    "Kozmetik": "bakım ürünü",
    "Giyim": "giyim ürünü",
    "Elektronik": "kol saati",
    "Kitap": "yastık kılıfı",
}

GENDERS = [
    ("kız çocuk", "Kız çocuk"),
    ("erkek çocuk", "Erkek çocuk"),
    ("unisex", "Unisex"),
    ("kadın", "Kadın"),
    ("erkek", "Erkek"),
    ("çocuk", "Çocuk"),
]

COLORS = [
    "çok renkli",
    "kırık beyaz",
    "kahverengi",
    "lacivert",
    "turuncu",
    "kırmızı",
    "pembe",
    "mor",
    "bordo",
    "bej",
    "krem",
    "taba",
    "zeytin",
    "altın",
    "gümüş",
    "siyah",
    "beyaz",
    "mavi",
    "yeşil",
    "sarı",
    "gri",
]

USE_SENTENCE = {
    "spor ayakkabı": "Günlük yürüyüş ve spor temposu için sade bir modeldir.",
    "koşu ayakkabısı": "Hareketli günlerde rahat adım için düşünülmüştür.",
    "parmak arası terlik": "Sıcak günlerde kolay giyilen açık bir modeldir.",
    "topuklu ayakkabı": "Daha özenli kombinler için klasik bir duruş sunar.",
    "babet": "Gün boyu rahat kullanım için düz tabanlı bir seçenektir.",
    "sandalet": "Açık yapısıyla sıcak hava için uygundur.",
    "bot": "Serin havalarda kapalı ve dayanıklı bir formdadır.",
    "terlik": "Ev içi ve kısa yürüyüşler için pratik bir modeldir.",
    "ayakkabı": "Günlük kombinlere uyacak sade bir ayakkabıdır.",
    "sırt çantası": "Günlük eşyayı sırtta taşımak için kullanışlıdır.",
    "cüzdan": "Kart ve küçük eşyayı düzenli tutmak için uygundur.",
    "el çantası": "Günlük çıkışlarda elde taşınacak boyuttadır.",
    "omuz çantası": "Omuzda taşınarak elleri serbest bırakır.",
    "çapraz çanta": "Şehir içinde hafif kullanım için uygundur.",
    "tote çanta": "Günlük eşyayı geniş hacimde taşır.",
    "çanta": "Günlük kullanım için sade bir çantadır.",
    "ruj": "Dudakta belirgin bir renk için kullanılır.",
    "parfüm": "Günlük kullanım için hafif bir koku seçeneğidir.",
    "deodorant": "Gün boyu ferahlık için kullanılır.",
    "oje": "Tırnakta düzgün bir renk katmanı sağlar.",
    "eyeliner": "Göz çevresinde net bir çizgi için kullanılır.",
    "göz kalemi": "Göz makyajını tamamlamak için kullanılır.",
    "krem": "Cilt bakım rutinine eklenebilecek bir üründür.",
    "losyon": "Cildi nemlendirmek için kullanılır.",
    "fondöten": "Cilt tonunu eşitlemek için kullanılır.",
    "bakım ürünü": "Kişisel bakım rutininde kullanılabilir.",
    "tişört": "Günlük kombinlerin temel parçasıdır.",
    "gömlek": "Hem günlük hem daha düzenli kombinlere uyar.",
    "elbise": "Tek parçada tamamlanan sade bir giyim ürünüdür.",
    "kot pantolon": "Günlük kullanımda dayanıklı bir pantolondur.",
    "pantolon": "Günlük giyimde rahat bir alt parçadır.",
    "şort": "Sıcak günler için kısa bir alt giyimdir.",
    "etek": "Günlük veya daha özenli kombinlere uyar.",
    "ceket": "Kombinin üstüne alınan tamamlayıcı parçadır.",
    "kazak": "Serin havalarda sıcak tutan bir üsttür.",
    "mont": "Dışarıda soğuğa karşı kullanılan bir üsttür.",
    "yelek": "Katmanlı giyimde kullanılan hafif bir parçadır.",
    "kurta": "Rahat kesimli uzun bir üsttür.",
    "sari": "Özel günler için geleneksel bir giyimdir.",
    "üst": "Günlük kombin için sade bir üsttür.",
    "giyim ürünü": "Günlük giyimde kullanılabilecek bir parçadır.",
    "güneş gözlüğü": "Açık havada gözleri korumak için kullanılır.",
    "kulaklık": "Kişisel dinleme için kullanılan bir aksesuardır.",
    "kol saati": "Günlük kullanımda saati takip etmek için uygundur.",
    "yastık kılıfı": "Ev tekstilinde yastığı korumak için kullanılır.",
}


def connection_parts() -> dict[str, str]:
    listed = subprocess.check_output(
        ["dotnet", "user-secrets", "list"],
        cwd=str(BACKEND),
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    conn = None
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


def run_psql(parts: dict[str, str], args: list[str]) -> None:
    env = os.environ.copy()
    env["PGPASSWORD"] = parts.get("password", "")
    cmd = [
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
        *args,
    ]
    subprocess.check_call(cmd, env=env)


def fetch_json(url: str) -> dict:
    delay = 4
    last_error: Exception | None = None
    for _ in range(6):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as exc:
            last_error = exc
            if "429" not in str(exc):
                raise
            print(f"rate-limit wait={delay}s")
            time.sleep(delay)
            delay = min(delay * 2, 40)
    raise last_error or RuntimeError("search failed")


def download_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=40) as resp:
        return resp.read()


def unsplash_key() -> str:
    listed = subprocess.check_output(
        ["dotnet", "user-secrets", "list"],
        cwd=str(BACKEND),
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    for line in listed.splitlines():
        if line.startswith("Unsplash:AccessKey = "):
            return line.split(" = ", 1)[1].strip()
    raise SystemExit("unsplash key missing")


def collect_unsplash(queries: list[str], key: str) -> list[dict]:
    seen: set[str] = set()
    pool: list[dict] = []
    for query in queries:
        params = urllib.parse.urlencode({"query": query, "per_page": 30, "orientation": "squarish"})
        url = f"https://api.unsplash.com/search/photos?{params}"
        req = urllib.request.Request(
            url,
            headers={
                "Authorization": f"Client-ID {key}",
                "Accept-Version": "v1",
                "User-Agent": USER_AGENT,
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except Exception as exc:
            print(f"unsplash-fail query={query} err={exc}")
            time.sleep(2)
            continue
        for item in data.get("results") or []:
            image_id = str(item.get("id") or "")
            image_url = ((item.get("urls") or {}).get("regular")) or ""
            user = item.get("user") or {}
            if not image_id or not image_url or image_id in seen:
                continue
            seen.add(image_id)
            photographer = user.get("name") or "Unsplash"
            photo_page = ((item.get("links") or {}).get("html")) or "https://unsplash.com"
            pool.append(
                {
                    "id": image_id,
                    "url": image_url,
                    "license": "unsplash",
                    "query": query,
                    "title": item.get("alt_description") or "",
                    "landing": photo_page,
                    "credit": f"Fotoğraf: {photographer} / Unsplash ({photo_page})",
                    "local": image_url,
                }
            )
        print(f"unsplash {query}: {len(pool)}")
        time.sleep(1.1)
    return pool


def collect_pool(queries: list[str]) -> list[dict]:
    seen: set[str] = set()
    pool: list[dict] = []
    for query in queries:
        for page in range(1, 6):
            params = urllib.parse.urlencode(
                {
                    "q": query,
                    "license": "cc0,pdm",
                    "page_size": 20,
                    "page": page,
                    "category": "photograph",
                    "filter_dead": "true",
                    "mature": "false",
                }
            )
            url = f"https://api.openverse.org/v1/images/?{params}"
            try:
                data = fetch_json(url)
            except Exception as exc:
                print(f"search-fail query={query} page={page} err={exc}")
                time.sleep(8)
                continue
            results = data.get("results") or []
            if not results:
                break
            for item in results:
                image_id = str(item.get("id") or "")
                image_url = item.get("url") or ""
                license_name = (item.get("license") or "").lower()
                if not image_id or not image_url or image_id in seen:
                    continue
                if license_name not in {"cc0", "pdm"}:
                    continue
                seen.add(image_id)
                pool.append(
                    {
                        "id": image_id,
                        "url": image_url,
                        "license": license_name,
                        "query": query,
                        "title": item.get("title") or "",
                        "landing": item.get("foreign_landing_url") or "",
                    }
                )
            time.sleep(2.2)
            if page >= int(data.get("page_count") or 1):
                break
        print(f"pool {query}: {len(pool)}")
    return pool


def save_image(item: dict, folder: Path) -> str | None:
    folder.mkdir(parents=True, exist_ok=True)
    filename = f"{item['id']}.jpg"
    path = folder / filename
    if path.exists() and path.stat().st_size > 4000:
        return f"images/katalog/{filename}"
    try:
        data = download_bytes(item["url"])
    except Exception as exc:
        print(f"download-fail {item['id']} {exc}")
        return None
    if len(data) < 4000:
        return None
    path.write_bytes(data)
    return f"images/katalog/{filename}"


def detect_gender(name: str) -> str:
    lower = name.lower()
    for needle, label in GENDERS:
        if needle in lower:
            return label
    return ""


def detect_color(name: str) -> str:
    lower = name.lower()
    for color in COLORS:
        if color in lower:
            return color
    return ""


def detect_type(name: str, category: str) -> str:
    lower = name.lower()
    for needle, label in TYPE_RULES.get(category, []):
        if needle in lower:
            return label
    return CATEGORY_DEFAULT.get(category, "ürün")


def build_name(product: dict) -> str:
    gender = detect_gender(product["Name"])
    color = detect_color(product["Name"])
    kind = detect_type(product["Name"], product["Category"])
    parts = [part for part in (gender, color, kind) if part]
    name = " ".join(parts)
    return name[:1].upper() + name[1:]


def build_description(product: dict, new_name: str) -> str:
    kind = detect_type(product["Name"], product["Category"])
    color = detect_color(product["Name"]) or "nötr"
    use = USE_SENTENCE.get(kind, "Günlük kullanım için sade bir seçenektir.")
    variants = [
        f"{new_name}, {use[0].lower() + use[1:]}",
        f"{new_name}. {use}",
        f"{new_name} modeli, {use[0].lower() + use[1:]}",
    ]
    first = variants[product["Id"] % len(variants)]
    second = f"{color.capitalize()} tonu öne çıkıyor; sade kombinlerle kullanılması kolaydır."
    third = "Görsel temsilidir. Stok ve beden bilgisi ürün sayfasında yer alır."
    return f"{first} {second} {third}"


def pick_image(product: dict, pools: dict[str, list[dict]], saved: dict[str, str]) -> tuple[str, str]:
    category = product["Category"]
    kind = detect_type(product["Name"], category)
    pool = pools.get(category) or []
    if not pool:
        raise SystemExit(f"empty pool for {category}")

    preferred = []
    kind_tokens = {
        "spor ayakkabı": ("sneaker", "running", "shoe"),
        "koşu ayakkabısı": ("running", "sneaker"),
        "sandalet": ("sandal",),
        "bot": ("boot",),
        "topuklu ayakkabı": ("heel",),
        "parmak arası terlik": ("flip", "sandal"),
        "sırt çantası": ("backpack",),
        "cüzdan": ("wallet",),
        "el çantası": ("handbag", "bag", "tote"),
        "ruj": ("lipstick",),
        "parfüm": ("perfume",),
        "oje": ("nail",),
        "tişört": ("t-shirt", "shirt"),
        "gömlek": ("shirt",),
        "elbise": ("dress",),
        "kot pantolon": ("jean",),
        "kol saati": ("watch",),
        "güneş gözlüğü": ("sunglass",),
        "yastık kılıfı": ("cushion", "pillow"),
    }
    tokens = kind_tokens.get(kind, ())
    if tokens:
        preferred = [item for item in pool if any(token in item["query"] for token in tokens)]
    choices = preferred or pool
    start = product["Id"] % len(choices)
    for offset in range(len(choices)):
        item = choices[(start + offset) % len(choices)]
        path = saved.get(item["id"]) or item.get("local")
        if path:
            credit = item.get("credit") or "Görsel: CC0 / Openverse"
            return path, credit
    raise SystemExit(f"no saved image for product {product['Id']}")


def main() -> None:
    parts = connection_parts()
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    backup = BACKUP_DIR / "catalog-before-rewrite.csv"
    image_dir = WWWROOT / "images" / "katalog"
    image_dir.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / "products.csv"
        run_psql(
            parts,
            [
                "-c",
                "\\copy (SELECT p.\"Id\", p.\"Name\", COALESCE(p.\"Description\", '') AS \"Description\", c.\"Name\" AS \"Category\" FROM \"Products\" p JOIN \"Categories\" c ON c.\"Id\" = p.\"CategoryId\" WHERE p.\"IsApproved\" ORDER BY p.\"Id\") TO '%s' CSV HEADER"
                % str(source).replace("\\", "/"),
            ],
        )
        with source.open(newline="", encoding="utf-8") as handle:
            products = list(csv.DictReader(handle))
        with backup.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=["Id", "Name", "Description", "Category"])
            writer.writeheader()
            writer.writerows(products)
        print(f"backup={backup} products={len(products)}")

        pools: dict[str, list[dict]] = {}
        saved: dict[str, str] = {}
        ledger = []
        shoe_files = sorted(image_dir.glob("*.jpg"))
        if shoe_files:
            shoe_pool = []
            for file in shoe_files:
                item = {
                    "id": file.stem,
                    "query": "sneakers",
                    "credit": "Görsel: CC0 / Openverse",
                    "local": f"images/katalog/{file.name}",
                }
                saved[file.stem] = item["local"]
                shoe_pool.append(item)
                ledger.append(item | {"category": "Ayakkabı", "license": "cc0"})
            pools["Ayakkabı"] = shoe_pool
            print(f"saved Ayakkabı: {len(shoe_pool)}")

        key = unsplash_key()
        for category, queries in QUERIES.items():
            if category == "Ayakkabı" and pools.get("Ayakkabı"):
                continue
            pool = collect_unsplash(queries[:4], key)
            if not pool:
                raise SystemExit(f"no images saved for {category}")
            pools[category] = pool
            ledger.extend(item | {"category": category} for item in pool)
            print(f"saved {category}: {len(pool)}")

        updates = Path(folder) / "updates.csv"
        with updates.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(["Id", "Name", "Description", "ImageUrl", "ImageCredit"])
            for raw in products:
                product = {
                    "Id": int(raw["Id"]),
                    "Name": raw["Name"],
                    "Description": raw["Description"],
                    "Category": raw["Category"],
                }
                new_name = build_name(product)
                image_url, credit = pick_image(product, pools, saved)
                writer.writerow(
                    [
                        product["Id"],
                        new_name,
                        build_description(product, new_name),
                        image_url,
                        credit,
                    ]
                )

        sql = f"""
        CREATE TEMP TABLE catalog_rewrite ("Id" int, "Name" text, "Description" text, "ImageUrl" text, "ImageCredit" text);
        \\copy catalog_rewrite FROM '{str(updates).replace(chr(92), '/')}' CSV HEADER
        UPDATE "Products" p
        SET "Name" = t."Name",
            "Description" = t."Description",
            "ImageUrl" = t."ImageUrl",
            "ImageCredit" = t."ImageCredit",
            "ImageVector" = NULL,
            "AiSummary" = NULL,
            "AiSummaryUpdatedAt" = NULL
        FROM catalog_rewrite t
        WHERE p."Id" = t."Id";
        """
        script = Path(folder) / "apply.sql"
        script.write_text(
            'ALTER TABLE "Products" ADD COLUMN IF NOT EXISTS "ImageCredit" text;\n' + sql,
            encoding="utf-8",
        )
        run_psql(parts, ["-f", str(script)])

    ledger_path = BACKUP_DIR / "catalog-image-sources.json"
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding="utf-8")

    media_dir = MEDIA / "images" / "katalog"
    media_dir.mkdir(parents=True, exist_ok=True)
    copied = 0
    for file in image_dir.glob("*.jpg"):
        target = media_dir / file.name
        target.write_bytes(file.read_bytes())
        copied += 1
    digest = hashlib.sha1(str(len(products)).encode()).hexdigest()[:8]
    print(f"updated={len(products)} images={copied} ledger={ledger_path} mark={digest}")


if __name__ == "__main__":
    main()
