"""Translate approved catalog names and descriptions into Turkish."""

import csv
import os
import subprocess
import tempfile

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"

PHRASES = [
    ("sports shoes", "spor ayakkabı"),
    ("casual shoes", "günlük ayakkabı"),
    ("formal shoes", "klasik ayakkabı"),
    ("flip flops", "parmak arası terlik"),
    ("evening wear", "abiye"),
    ("kids wear", "çocuk giyim"),
    ("kidswear", "çocuk giyim"),
    ("t-shirt", "tişört"),
    ("tshirt", "tişört"),
    ("tshirts", "tişört"),
]

WORDS = {
    "men": "erkek",
    "mens": "erkek",
    "man's": "erkek",
    "women": "kadın",
    "womens": "kadın",
    "woman": "kadın",
    "women's": "kadın",
    "unisex": "unisex",
    "boys": "erkek çocuk",
    "boy": "erkek çocuk",
    "girls": "kız çocuk",
    "girl": "kız çocuk",
    "kids": "çocuk",
    "white": "beyaz",
    "black": "siyah",
    "blue": "mavi",
    "navy": "lacivert",
    "red": "kırmızı",
    "green": "yeşil",
    "yellow": "sarı",
    "pink": "pembe",
    "grey": "gri",
    "gray": "gri",
    "brown": "kahverengi",
    "beige": "bej",
    "gold": "altın",
    "golden": "altın",
    "silver": "gümüş",
    "orange": "turuncu",
    "purple": "mor",
    "maroon": "bordo",
    "cream": "krem",
    "tan": "taba",
    "olive": "zeytin",
    "multi": "çok renkli",
    "multicoloured": "çok renkli",
    "printed": "baskılı",
    "solid": "düz",
    "striped": "çizgili",
    "casual": "günlük",
    "formal": "klasik",
    "sports": "spor",
    "sport": "spor",
    "shoes": "ayakkabı",
    "shoe": "ayakkabı",
    "sneakers": "sneaker",
    "sandal": "sandalet",
    "sandals": "sandalet",
    "flats": "babet",
    "heels": "topuklu ayakkabı",
    "boots": "bot",
    "shirt": "gömlek",
    "shirts": "gömlek",
    "dress": "elbise",
    "kurta": "kurta",
    "kurtas": "kurta",
    "jeans": "kot pantolon",
    "trousers": "pantolon",
    "shorts": "şort",
    "skirt": "etek",
    "jacket": "ceket",
    "sweater": "kazak",
    "top": "üst",
    "tops": "üst",
    "saree": "sari",
    "sari": "sari",
    "handbag": "el çantası",
    "handbags": "el çantası",
    "bag": "çanta",
    "bags": "çanta",
    "backpack": "sırt çantası",
    "wallet": "cüzdan",
    "watch": "saat",
    "watches": "saat",
    "sunglasses": "güneş gözlüğü",
    "lipstick": "ruj",
    "perfume": "parfüm",
    "for": "için",
    "with": "ile",
    "and": "ve",
    "pack": "paket",
    "of": "",
    "the": "",
    "tee": "tişört",
    "tees": "tişört",
    "coloured": "renkli",
    "colored": "renkli",
    "girl's": "kız çocuk",
    "boy's": "erkek çocuk",
    "men's": "erkek",
    "women's": "kadın",
    "summer": "yaz",
    "winter": "kış",
    "fall": "sonbahar",
    "spring": "ilkbahar",
    "usage": "kullanım",
    "colour": "renk",
    "color": "renk",
    "toned": "tonlu",
    "mesh": "file",
    "leather": "deri",
    "cotton": "pamuk",
}


def translate(text):
    if not text:
        return text
    value = text.replace("’", "'").replace("‘", "'")
    value = " ".join(value.replace(".", " . ").split())
    lower = value.lower()
    for source, target in PHRASES:
        lower = lower.replace(source, target)
    parts = []
    for raw in lower.split(" "):
        token = raw.strip()
        if not token:
            continue
        key = token.strip(".,;:").lower()
        replacement = WORDS.get(key)
        if replacement is None:
            parts.append(token)
        elif replacement:
            parts.append(replacement)
    result = " ".join(parts).replace(" .", ".")
    return result[:1].upper() + result[1:] if result else text


def connection_parts():
    project = r"C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi"
    listed = subprocess.check_output(
        ["dotnet", "user-secrets", "list"],
        cwd=project,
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
    parts = {}
    for item in conn.split(";"):
        if "=" in item:
            key, value = item.split("=", 1)
            parts[key.strip().lower()] = value.strip()
    return parts


def run_psql(parts, args):
    env = os.environ.copy()
    env["PGPASSWORD"] = parts["password"]
    cmd = [
        PSQL,
        "-h", parts.get("host", "localhost"),
        "-p", parts.get("port", "5432"),
        "-U", parts.get("username", "postgres"),
        "-d", parts.get("database", "bitirme_projesi"),
        "-v", "ON_ERROR_STOP=1",
        *args,
    ]
    subprocess.check_call(cmd, env=env)


def main():
    parts = connection_parts()
    with tempfile.TemporaryDirectory() as folder:
        source = os.path.join(folder, "products.csv")
        target = os.path.join(folder, "translated.csv")
        run_psql(parts, ["-c", f"\\copy (SELECT \"Id\", \"Name\", COALESCE(\"Description\", '') AS \"Description\" FROM \"Products\" WHERE \"IsApproved\") TO '{source.replace(chr(92), '/')}' CSV HEADER"])

        with open(source, newline="", encoding="utf-8") as handle:
            rows = list(csv.DictReader(handle))

        with open(target, "w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(["Id", "Name", "Description"])
            for row in rows:
                writer.writerow([row["Id"], translate(row["Name"]), translate(row["Description"])])

        sql = f"""
        CREATE TEMP TABLE catalog_tr ("Id" int, "Name" text, "Description" text);
        \\copy catalog_tr FROM '{target.replace(chr(92), '/')}' CSV HEADER
        UPDATE "Products" p
        SET "Name" = t."Name",
            "Description" = t."Description"
        FROM catalog_tr t
        WHERE p."Id" = t."Id";
        """
        script = os.path.join(folder, "apply.sql")
        with open(script, "w", encoding="utf-8") as handle:
            handle.write(sql)
        run_psql(parts, ["-f", script])
        print(f"translated={len(rows)}")


if __name__ == "__main__":
    main()
