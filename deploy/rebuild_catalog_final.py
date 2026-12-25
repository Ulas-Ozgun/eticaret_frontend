"""Rebuild Turkish catalog copy and assign rights-cleared Unsplash photos by product type."""

from __future__ import annotations

import csv
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
BACKEND = Path(r"C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi")
BACKUP = Path.home() / "OzgunShopBackups" / "catalog-before-rewrite.csv"
POOL_CACHE = Path.home() / "OzgunShopBackups" / "unsplash-product-pools.json"

COLOR_MAP = {
    "black": "siyah",
    "white": "beyaz",
    "blue": "mavi",
    "red": "kırmızı",
    "green": "yeşil",
    "yellow": "sarı",
    "grey": "gri",
    "gray": "gri",
    "pink": "pembe",
    "purple": "mor",
    "brown": "kahverengi",
    "navy": "lacivert",
    "beige": "bej",
    "gold": "altın",
    "golden": "altın",
    "silver": "gümüş",
    "orange": "turuncu",
    "maroon": "bordo",
    "cream": "krem",
    "tan": "taba",
    "olive": "zeytin",
    "mustard": "hardal",
    "copper": "bakır",
    "multicolor": "çok renkli",
    "multi": "çok renkli",
}

TR_COLORS = [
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
    "hardal",
    "bakır",
    "siyah",
    "beyaz",
    "mavi",
    "yeşil",
    "sarı",
    "gri",
]

TYPE_RULES = [
    ("lip gloss", "dudak parlatıcısı"),
    ("liplast", "dudak parlatıcısı"),
    ("lip balm", "dudak balsamı"),
    ("lip conditioner", "dudak balsamı"),
    ("balm", "dudak balsamı"),
    ("lip plumper", "dudak dolgunlaştırıcı"),
    ("lipcolor", "ruj"),
    ("lip renk", "ruj"),
    ("lip pot", "ruj"),
    ("lipstick", "ruj"),
    ("ruj", "ruj"),
    ("nail polish", "oje"),
    ("nail lacquer", "oje"),
    ("nail", "oje"),
    ("oje", "oje"),
    ("eau de toilette", "parfüm"),
    ("eau de parfum", "parfüm"),
    ("edt", "parfüm"),
    ("edp", "parfüm"),
    ("perfume", "parfüm"),
    ("parfüm", "parfüm"),
    ("fragrance", "parfüm"),
    ("perfumes", "parfüm"),
    ("deodorant", "deodorant"),
    ("deos", "deodorant"),
    ("deoorant", "deodorant"),
    ("deo", "deodorant"),
    ("eye shadow", "far"),
    ("eyeshadow", "far"),
    ("kajal", "göz kalemi"),
    ("eyeliner", "eyeliner"),
    ("eye liner", "eyeliner"),
    ("liner", "eyeliner"),
    ("mascara", "maskara"),
    ("foundation", "fondöten"),
    ("concealer", "kapatıcı"),
    ("highlighter", "aydınlatıcı"),
    ("compact", "pudra"),
    ("powder", "pudra"),
    ("souffle", "fondöten"),
    ("shimmer stick", "far"),
    ("make-up remover", "makyaj temizleyici"),
    ("makeup remover", "makyaj temizleyici"),
    ("remover", "makyaj temizleyici"),
    ("cleanser", "yüz temizleyici"),
    ("face wash", "yüz temizleyici"),
    ("colorsilk", "saç boyası"),
    ("hair renk", "saç boyası"),
    ("hair color", "saç boyası"),
    ("hair colour", "saç boyası"),
    ("masque", "yüz maskesi"),
    ("face paket", "yüz maskesi"),
    ("face pack", "yüz maskesi"),
    ("moisturiser", "krem"),
    ("moisturizer", "krem"),
    ("bronzer", "bronzer"),
    ("after shave", "tıraş sonrası"),
    ("mousse", "fondöten"),
    ("polisher", "peeling"),
    ("sharpener", "kalemtıraş"),
    ("radiant glow", "aydınlatıcı"),
    ("body shimmer", "vücut ışıltısı"),
    ("illuminator", "aydınlatıcı"),
    ("brightener", "aydınlatıcı"),
    ("peel-off mask", "yüz maskesi"),
    ("mask", "yüz maskesi"),
    ("emulsion", "krem"),
    ("renk n care", "saç boyası"),
    ("uv screen", "güneş kremi"),
    ("blusher", "allık"),
    ("blush", "allık"),
    ("toner", "tonik"),
    ("scrub", "peeling"),
    ("sunscreen", "güneş kremi"),
    ("safe sun", "güneş kremi"),
    ("serum", "serum"),
    ("lotion", "losyon"),
    ("losyon", "losyon"),
    ("cream", "krem"),
    ("creme", "krem"),
    ("krem", "krem"),
    ("pencil", "göz kalemi"),
    ("makeup", "makyaj ürünü"),
    ("parmak arası", "parmak arası terlik"),
    ("flip flop", "parmak arası terlik"),
    ("flip", "parmak arası terlik"),
    ("spor ayakkabı", "spor ayakkabı"),
    ("sneaker", "spor ayakkabı"),
    ("runner", "koşu ayakkabısı"),
    ("koşu", "koşu ayakkabısı"),
    ("topuklu", "topuklu ayakkabı"),
    ("wedges", "dolgu topuk ayakkabı"),
    ("wedge", "dolgu topuk ayakkabı"),
    ("heels", "topuklu ayakkabı"),
    ("heel", "topuklu ayakkabı"),
    ("babet", "babet"),
    ("floater", "sandalet"),
    ("sandalet", "sandalet"),
    ("sandal", "sandalet"),
    ("boot", "bot"),
    ("bot", "bot"),
    ("slipper", "terlik"),
    ("terlik", "terlik"),
    ("ayakkabı", "ayakkabı"),
    ("shoe", "ayakkabı"),
    ("sırt çanta", "sırt çantası"),
    ("backpack", "sırt çantası"),
    ("sling", "çapraz çanta"),
    ("duffle", "spor çanta"),
    ("pouch", "küçük çanta"),
    ("pendant", "kolye"),
    ("chain", "kolye"),
    ("ring", "yüzük"),
    ("cufflinks", "kol düğmesi"),
    ("muffler", "atkı"),
    ("tie", "kravat"),
    ("gift set", "aksesuar seti"),
    ("cüzdan", "cüzdan"),
    ("wallet", "cüzdan"),
    ("clutch", "portföy çanta"),
    ("handbag", "el çantası"),
    ("el çanta", "el çantası"),
    ("omuz", "omuz çantası"),
    ("tote", "tote çanta"),
    ("çanta", "çanta"),
    ("belts", "kemer"),
    ("belt", "kemer"),
    ("kemer", "kemer"),
    ("scarves", "atkı"),
    ("scarf", "atkı"),
    ("stole", "atkı"),
    ("atkı", "atkı"),
    ("socks", "çorap"),
    ("sock", "çorap"),
    ("çorap", "çorap"),
    ("earrings", "küpe"),
    ("earring", "küpe"),
    ("küpe", "küpe"),
    ("sunglasses", "güneş gözlüğü"),
    ("sunglass", "güneş gözlüğü"),
    ("gözlüğü", "güneş gözlüğü"),
    ("gözlük", "güneş gözlüğü"),
    ("watch", "kol saati"),
    ("saat", "kol saati"),
    ("cap", "şapka"),
    ("şapka", "şapka"),
    ("tişört", "tişört"),
    ("tshirt", "tişört"),
    ("t-shirt", "tişört"),
    ("sweatshirt", "sweatshirt"),
    ("sweatişört", "sweatshirt"),
    ("hoodie", "kapüşonlu sweatshirt"),
    ("shirt", "gömlek"),
    ("gömlek", "gömlek"),
    ("jean", "kot pantolon"),
    ("kot pantolon", "kot pantolon"),
    ("trouser", "pantolon"),
    ("pantolon", "pantolon"),
    ("dress", "elbise"),
    ("elbise", "elbise"),
    ("jacket", "ceket"),
    ("ceket", "ceket"),
    ("sweater", "kazak"),
    ("kazak", "kazak"),
    ("kurta", "kurta"),
    ("bra", "sütyen"),
    ("bermuda", "şort"),
    ("şort", "şort"),
    ("shorts", "şort"),
    ("short", "şort"),
    ("skirt", "etek"),
    ("etek", "etek"),
    ("sari", "sari"),
    ("saree", "sari"),
    ("blazer", "blazer"),
    ("waistcoat", "yelek"),
    ("yelek", "yelek"),
    ("night suit", "pijama"),
    ("briefs", "iç çamaşırı"),
    ("brief", "iç çamaşırı"),
    ("boxer", "iç çamaşırı"),
    ("innerwear", "iç çamaşırı"),
    ("vest", "atlet"),
    ("çocuk giyim", "çocuk giysisi"),
    ("salwar", "şalvar takım"),
    ("shrug", "hırka"),
    ("camisole", "askılı üst"),
    ("jegging", "tayt"),
    ("leggings", "tayt"),
    ("jersey", "forma"),
    ("tracksuit", "eşofman"),
    ("kurti", "kurta"),
    ("goggles", "yüzücü gözlüğü"),
    ("dupatta", "şal"),
    ("track pant", "eşofman altı"),
    ("track pants", "eşofman altı"),
    ("pants", "pantolon"),
    ("lounge pants", "pijama altı"),
    ("capris", "kapri"),
    ("bath robe", "bornoz"),
    ("tunic", "tunik"),
    ("trunks", "iç çamaşırı"),
    ("trunk", "iç çamaşırı"),
    ("pant", "pantolon"),
    ("üst", "üst"),
    ("top", "üst"),
]

CATEGORY_DEFAULT = {
    "Ayakkabı": "ayakkabı",
    "Çanta": "çanta",
    "Kozmetik": "bakım ürünü",
    "Giyim": "giyim ürünü",
    "Elektronik": "kol saati",
    "Kitap": "yastık kılıfı",
}

EXTRAS = [
    ("chronograph", "kronograf"),
    ("kronograf", "kronograf"),
    ("analog", "analog"),
    ("analogue", "analog"),
    ("digital", "dijital"),
    ("dijital", "dijital"),
    ("leather", "deri"),
    ("deri", "deri"),
    ("striped", "çizgili"),
    ("çizgili", "çizgili"),
    ("check", "kareli"),
    ("kareli", "kareli"),
    ("printed", "baskılı"),
    ("baskılı", "baskılı"),
    ("floral", "çiçekli"),
    ("slim", "dar kesim"),
    ("casual", "günlük"),
    ("günlük", "günlük"),
    ("formal", "klasik"),
    ("sports", "spor"),
    ("sport", "spor"),
    ("mesh", "file"),
    ("file", "file"),
    ("knit", "örgü"),
    ("cotton", "pamuklu"),
    ("round neck", "bisiklet yaka"),
    ("matte", "mat"),
    ("shimmer", "ışıltılı"),
]

USE_SENTENCE = {
    "spor ayakkabı": "Günlük yürüyüş ve spor temposu için düşünülmüş bir modeldir.",
    "koşu ayakkabısı": "Hareketli günlerde rahat adım için uygundur.",
    "parmak arası terlik": "Sıcak günlerde kolay giyilen açık bir modeldir.",
    "topuklu ayakkabı": "Daha özenli kombinler için klasik bir duruş sunar.",
    "dolgu topuk ayakkabı": "Hafif yüksek tabanıyla günlük şıklık sunar.",
    "babet": "Gün boyu rahat kullanım için düz tabanlı bir seçenektir.",
    "sandalet": "Açık yapısıyla sıcak hava için uygundur.",
    "bot": "Serin havalarda kapalı ve dayanıklı bir formdadır.",
    "terlik": "Kısa yürüyüşler için pratik bir modeldir.",
    "ayakkabı": "Günlük kombinlere uyacak sade bir ayakkabıdır.",
    "sırt çantası": "Günlük eşyayı sırtta taşımak için kullanışlıdır.",
    "cüzdan": "Kart ve küçük eşyayı düzenli tutmak için uygundur.",
    "el çantası": "Günlük çıkışlarda elde taşınacak boyuttadır.",
    "omuz çantası": "Omuzda taşınarak elleri serbest bırakır.",
    "portföy çanta": "Elde taşınan küçük bir çantadır.",
    "tote çanta": "Günlük eşyayı geniş hacimde taşır.",
    "çanta": "Günlük kullanım için sade bir çantadır.",
    "kemer": "Pantolon ve etek kombinlerini tamamlar.",
    "atkı": "Serin havalarda boyunda kullanılan bir aksesuardır.",
    "çorap": "Günlük kullanım için temel bir giyim parçasıdır.",
    "şapka": "Güneşli günlerde kullanılan bir aksesuardır.",
    "ruj": "Dudakta belirgin bir renk için kullanılır.",
    "dudak parlatıcısı": "Dudakta hafif bir parlaklık bırakır.",
    "dudak balsamı": "Dudakları nemlendirmek için kullanılır.",
    "dudak dolgunlaştırıcı": "Dudaklara dolgun bir görünüm vermek için kullanılır.",
    "makyaj temizleyici": "Makyajı nazikçe çıkarmak için kullanılır.",
    "yüz temizleyici": "Yüzü temizlemek için kullanılır.",
    "saç boyası": "Saç rengini değiştirmek için kullanılır.",
    "küpe": "Kombini tamamlayan küçük bir takıdır.",
    "blazer": "Daha düzenli kombinler için kullanılan bir cekettir.",
    "yelek": "Katmanlı giyimde kullanılan hafif bir parçadır.",
    "pijama": "Evde rahat kullanım için bir takımdır.",
    "iç çamaşırı": "Günlük kullanım için temel bir iç giyimdir.",
    "atlet": "İç giyimde veya tek başına kullanılan bir üsttür.",
    "çocuk giysisi": "Çocuklar için günlük bir giyim parçasıdır.",
    "parfüm": "Günlük kullanım için bir koku seçeneğidir.",
    "deodorant": "Gün boyu ferahlık için kullanılır.",
    "oje": "Tırnakta düzgün bir renk katmanı sağlar.",
    "far": "Göz kapağında renk için kullanılır.",
    "eyeliner": "Göz çevresinde net bir çizgi için kullanılır.",
    "göz kalemi": "Göz makyajını tamamlamak için kullanılır.",
    "maskara": "Kirpikleri belirginleştirmek için kullanılır.",
    "fondöten": "Cilt tonunu eşitlemek için kullanılır.",
    "kapatıcı": "Küçük ton farklarını örtmek için kullanılır.",
    "aydınlatıcı": "Yüze hafif bir ışıltı vermek için kullanılır.",
    "pudra": "Makyajı sabitlemek için kullanılır.",
    "allık": "Yanaklara renk vermek için kullanılır.",
    "tonik": "Cilt bakımında temizlik sonrası kullanılır.",
    "peeling": "Cildi arındırmak için kullanılır.",
    "güneş kremi": "Cildi güneşe karşı korumak için kullanılır.",
    "serum": "Cilt bakım rutinine eklenen yoğun bir üründür.",
    "losyon": "Cildi nemlendirmek için kullanılır.",
    "krem": "Cilt bakım rutinine eklenebilecek bir üründür.",
    "makyaj ürünü": "Makyaj rutininde kullanılan bir üründür.",
    "bakım ürünü": "Kişisel bakım rutininde kullanılabilir.",
    "tişört": "Günlük kombinlerin temel parçasıdır.",
    "gömlek": "Hem günlük hem daha düzenli kombinlere uyar.",
    "elbise": "Tek parçada tamamlanan bir giyim ürünüdür.",
    "kot pantolon": "Günlük kullanımda dayanıklı bir pantolondur.",
    "pantolon": "Günlük giyimde rahat bir alt parçadır.",
    "şort": "Sıcak günler için kısa bir alt giyimdir.",
    "etek": "Günlük veya daha özenli kombinlere uyar.",
    "ceket": "Kombinin üstüne alınan tamamlayıcı parçadır.",
    "kazak": "Serin havalarda sıcak tutan bir üsttür.",
    "sweatshirt": "Rahat günlük kullanım için bir üsttür.",
    "kapüşonlu sweatshirt": "Serin havalarda rahat kullanılan bir üsttür.",
    "kurta": "Rahat kesimli uzun bir üsttür.",
    "sütyen": "Günlük kullanım için bir iç giyim ürünüdür.",
    "üst": "Günlük kombin için sade bir üsttür.",
    "sari": "Özel günler için geleneksel bir giyimdir.",
    "giyim ürünü": "Günlük giyimde kullanılabilecek bir parçadır.",
    "güneş gözlüğü": "Açık havada gözleri korumak için kullanılır.",
    "kol saati": "Günlük kullanımda saati takip etmek için uygundur.",
    "yastık kılıfı": "Ev tekstilinde yastığı korumak için kullanılır.",
}

SEARCHES = [
    {
        "pool": "sneakers",
        "query": "pair of sneakers product",
        "must": ["sneaker", "shoe", "trainer"],
        "reject": ["selfie", "store"],
    },
    {
        "pool": "sandals",
        "query": "sandals footwear",
        "must": ["sandal", "flip flop", "slipper"],
        "reject": ["selfie"],
    },
    {
        "pool": "heels",
        "query": "high heel shoes",
        "must": ["heel", "pump", "stiletto"],
        "reject": ["selfie"],
    },
    {
        "pool": "boots",
        "query": "leather boots product",
        "must": ["boot"],
        "reject": ["selfie"],
    },
    {
        "pool": "handbag",
        "query": "leather handbag product",
        "must": ["handbag", "purse", "bag"],
        "reject": ["selfie"],
    },
    {
        "pool": "backpack",
        "query": "backpack product",
        "must": ["backpack", "rucksack"],
        "reject": ["selfie"],
    },
    {
        "pool": "wallet",
        "query": "leather wallet",
        "must": ["wallet"],
        "reject": [],
    },
    {
        "pool": "lipstick",
        "query": "lipstick tube",
        "must": ["lipstick", "lip gloss", "lip"],
        "reject": ["woman", "man ", "portrait", "smiling", "headband"],
    },
    {
        "pool": "nail",
        "query": "nail polish bottle",
        "must": ["nail polish", "polish", "lacquer"],
        "reject": ["woman", "portrait", "smiling"],
    },
    {
        "pool": "perfume",
        "query": "perfume bottle",
        "must": ["perfume", "fragrance"],
        "reject": ["woman", "portrait", "smiling"],
    },
    {
        "pool": "deodorant",
        "query": "deodorant spray",
        "must": ["deodorant", "antiperspirant"],
        "reject": ["woman", "portrait"],
    },
    {
        "pool": "makeup",
        "query": "eyeshadow palette",
        "must": ["eyeshadow", "eye shadow", "palette", "makeup", "powder"],
        "reject": ["portrait", "smiling"],
    },
    {
        "pool": "watch",
        "query": "wristwatch product",
        "must": ["watch", "wristwatch"],
        "reject": ["selfie"],
    },
    {
        "pool": "sunglasses",
        "query": "sunglasses product",
        "must": ["sunglass", "glasses"],
        "reject": ["selfie"],
    },
    {
        "pool": "tshirt",
        "query": "folded t-shirt",
        "must": ["shirt", "t-shirt", "tee"],
        "reject": [],
    },
    {
        "pool": "shirt",
        "query": "button down shirt",
        "must": ["shirt"],
        "reject": [],
    },
    {
        "pool": "jeans",
        "query": "blue jeans folded",
        "must": ["jean", "denim"],
        "reject": [],
    },
    {
        "pool": "dress",
        "query": "dress on hanger",
        "must": ["dress"],
        "reject": [],
    },
    {
        "pool": "cream",
        "query": "face cream jar",
        "must": ["cream", "jar", "lotion", "skincare", "moisturizer"],
        "reject": ["portrait", "smiling"],
    },
    {
        "pool": "belt",
        "query": "leather belt product",
        "must": ["belt"],
        "reject": [],
    },
    {
        "pool": "cap",
        "query": "baseball cap product",
        "must": ["cap", "hat"],
        "reject": [],
    },
]

POOL_FOR_TYPE = {
    "spor ayakkabı": "sneakers",
    "koşu ayakkabısı": "sneakers",
    "ayakkabı": "sneakers",
    "babet": "sandals",
    "sandalet": "sandals",
    "parmak arası terlik": "sandals",
    "terlik": "sandals",
    "topuklu ayakkabı": "heels",
    "dolgu topuk ayakkabı": "heels",
    "bot": "boots",
    "el çantası": "handbag",
    "omuz çantası": "handbag",
    "portföy çanta": "handbag",
    "tote çanta": "handbag",
    "çanta": "handbag",
    "çapraz çanta": "handbag",
    "spor çanta": "backpack",
    "küçük çanta": "handbag",
    "sırt çantası": "backpack",
    "cüzdan": "wallet",
    "ruj": "lipstick",
    "dudak parlatıcısı": "lipstick",
    "dudak balsamı": "lipstick",
    "dudak dolgunlaştırıcı": "lipstick",
    "yüz maskesi": "cream",
    "bronzer": "makeup",
    "tıraş sonrası": "cream",
    "kalemtıraş": "makeup",
    "vücut ışıltısı": "cream",
    "oje": "nail",
    "parfüm": "perfume",
    "deodorant": "deodorant",
    "far": "makeup",
    "eyeliner": "makeup",
    "göz kalemi": "makeup",
    "maskara": "makeup",
    "fondöten": "makeup",
    "kapatıcı": "makeup",
    "aydınlatıcı": "makeup",
    "pudra": "makeup",
    "allık": "makeup",
    "makyaj ürünü": "makeup",
    "tonik": "cream",
    "peeling": "cream",
    "güneş kremi": "cream",
    "serum": "cream",
    "losyon": "cream",
    "krem": "cream",
    "makyaj temizleyici": "cream",
    "yüz temizleyici": "cream",
    "saç boyası": "cream",
    "bakım ürünü": "cream",
    "kol saati": "watch",
    "güneş gözlüğü": "sunglasses",
    "tişört": "tshirt",
    "sweatshirt": "tshirt",
    "kapüşonlu sweatshirt": "tshirt",
    "üst": "tshirt",
    "gömlek": "shirt",
    "kurta": "shirt",
    "forma": "tshirt",
    "eşofman": "tshirt",
    "yüzücü gözlüğü": "sunglasses",
    "ceket": "shirt",
    "kazak": "shirt",
    "kot pantolon": "jeans",
    "pantolon": "jeans",
    "eşofman altı": "jeans",
    "pijama altı": "jeans",
    "kapri": "jeans",
    "tayt": "jeans",
    "şort": "jeans",
    "elbise": "dress",
    "etek": "dress",
    "sari": "dress",
    "sütyen": "dress",
    "giyim ürünü": "shirt",
    "kemer": "belt",
    "şapka": "cap",
    "blazer": "shirt",
    "yelek": "shirt",
    "pijama": "shirt",
    "iç çamaşırı": "shirt",
    "atlet": "tshirt",
    "çocuk giysisi": "tshirt",
    "askılı üst": "tshirt",
    "tunik": "shirt",
    "hırka": "shirt",
    "şalvar takım": "dress",
    "bornoz": "dress",
    "şal": "shirt",
    "atkı": "shirt",
    "kravat": "shirt",
    "kol düğmesi": "shirt",
    "aksesuar seti": "shirt",
    "çorap": "sneakers",
    "küpe": "watch",
    "kolye": "watch",
    "yüzük": "watch",
    "yastık kılıfı": "cream",
}


def connection_parts() -> dict[str, str]:
    listed = subprocess.check_output(
        ["dotnet", "user-secrets", "list"],
        cwd=str(BACKEND),
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    parts: dict[str, str] = {}
    for line in listed.splitlines():
        if line.startswith("ConnectionStrings:DefaultConnection = "):
            conn = line.split(" = ", 1)[1].strip()
            for item in conn.split(";"):
                if "=" in item:
                    key, value = item.split("=", 1)
                    parts[key.strip().lower()] = value.strip()
        if line.startswith("Unsplash:AccessKey = "):
            parts["unsplash"] = line.split(" = ", 1)[1].strip()
    if "password" not in parts or not parts.get("unsplash"):
        raise SystemExit("secrets missing")
    return parts


def run_psql(parts: dict[str, str], args: list[str]) -> None:
    env = os.environ.copy()
    env["PGPASSWORD"] = parts.get("password", "")
    subprocess.check_call(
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
            *args,
        ],
        env=env,
    )


def normalize(text: str) -> str:
    return (
        text.lower()
        .replace("’", "'")
        .replace("&", " ")
        .replace("/", " ")
        .replace("-", " ")
        .replace("_", " ")
    )


def tokens(text: str) -> list[str]:
    return [part.strip(".,;:()[]") for part in normalize(text).split() if part.strip(".,;:()[]")]


def contains_phrase(text: str, phrase: str) -> bool:
    hay = f" {' '.join(tokens(text))} "
    needle = f" {' '.join(tokens(phrase))} "
    return needle in hay


def detect_gender(text: str) -> str:
    lower = normalize(text)
    checks = [
        ("kız çocuk", "Kız çocuk"),
        ("erkek çocuk", "Erkek çocuk"),
        ("women", "Kadın"),
        ("woman", "Kadın"),
        ("kadın", "Kadın"),
        ("men", "Erkek"),
        ("mens", "Erkek"),
        ("erkek", "Erkek"),
        ("unisex", "Unisex"),
        ("boys", "Çocuk"),
        ("girls", "Kız çocuk"),
        ("boy", "Çocuk"),
        ("girl", "Kız çocuk"),
        ("çocuk", "Çocuk"),
    ]
    for needle, label in checks:
        if contains_phrase(lower, needle):
            return label
    return ""


def detect_color(text: str) -> str:
    lower = normalize(text)
    for color in TR_COLORS:
        if contains_phrase(lower, color):
            return color
    for token in tokens(text):
        mapped = COLOR_MAP.get(token)
        if mapped:
            return mapped
    return ""


def detect_type(text: str, category: str) -> str:
    for needle, label in TYPE_RULES:
        if contains_phrase(text, needle) or needle in normalize(text):
            # Avoid matching short English tokens inside unrelated words.
            if " " not in needle and len(needle) <= 4 and not contains_phrase(text, needle):
                continue
            return label
    return CATEGORY_DEFAULT.get(category, "ürün")


def detect_extras(text: str, current_name: str) -> list[str]:
    found: list[str] = []
    lower_name = current_name.lower()
    for needle, label in EXTRAS:
        if (contains_phrase(text, needle) or needle in normalize(text)) and label not in lower_name and label not in found:
            if " " not in needle and len(needle) <= 4 and not contains_phrase(text, needle):
                continue
            found.append(label)
        if len(found) == 2:
            break
    return found


def build_name(original: str, category: str) -> tuple[str, str]:
    product_type = detect_type(original, category)
    gender = detect_gender(original)
    color = detect_color(original)
    parts = [part for part in (gender, color) if part]
    base = " ".join(parts + [product_type])
    extras = detect_extras(original, base)
    if extras:
        # Gender and color first, then distinguishing details, then product type.
        parts = [part for part in (gender, color, *extras, product_type) if part]
    else:
        parts = [part for part in (gender, color, product_type) if part]
    name = " ".join(parts)
    name = name[:1].upper() + name[1:]
    return name, product_type


def build_description(product_id: int, name: str, product_type: str, original: str) -> str:
    use = USE_SENTENCE.get(product_type, "Günlük kullanım için hazırlanmış bir üründür.")
    color = detect_color(original)
    extras = detect_extras(original, name)
    bits = [f"{name}.", use]
    if color:
        bits.append(f"{color.capitalize()} tonu öne çıkıyor.")
    if extras:
        bits.append(f"Öne çıkan özellik: {', '.join(extras)}.")
    bits.append(f"Ürün kodu {product_id}.")
    bits.append("Görsel temsilidir.")
    return " ".join(bits)


def photo_text(item: dict) -> str:
    return " ".join(
        [
            str(item.get("alt_description") or ""),
            str(item.get("description") or ""),
        ]
    ).lower()


def is_relevant(item: dict, must: list[str], reject: list[str]) -> bool:
    text = photo_text(item)
    if not text.strip():
        return False
    if not any(token in text for token in must):
        return False
    if any(token in text for token in reject):
        return False
    return True


def lifestyle_penalty(item: dict) -> int:
    text = photo_text(item)
    markers = ["person", "wearing", "woman", "man ", "people", "girl", "boy", "model"]
    return 1 if any(marker in text for marker in markers) else 0


def unsplash_search(key: str, query: str) -> list[dict]:
    params = urllib.parse.urlencode({"query": query, "per_page": 30, "orientation": "squarish"})
    req = urllib.request.Request(
        f"https://api.unsplash.com/search/photos?{params}",
        headers={"Authorization": f"Client-ID {key}", "Accept-Version": "v1"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            remaining = resp.headers.get("X-Ratelimit-Remaining")
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise SystemExit(f"unsplash http {exc.code} for {query}") from exc
    print(f"search={query} remaining={remaining} raw={len(data.get('results') or [])}")
    return data.get("results") or []


def load_pools(key: str) -> dict[str, list[dict]]:
    cached: dict[str, list[dict]] = {}
    if POOL_CACHE.exists():
        cached = json.loads(POOL_CACHE.read_text(encoding="utf-8"))
    pools: dict[str, list[dict]] = {}
    for spec in SEARCHES:
        pool_name = spec["pool"]
        if cached.get(pool_name):
            pools[pool_name] = cached[pool_name]
            print(f"cache={pool_name} count={len(pools[pool_name])}")
            continue
        results = unsplash_search(key, spec["query"])
        kept = []
        seen: set[str] = set()
        for item in results:
            image_id = str(item.get("id") or "")
            url = ((item.get("urls") or {}).get("regular")) or ""
            if not image_id or not url or image_id in seen:
                continue
            if not is_relevant(item, spec["must"], spec["reject"]):
                continue
            seen.add(image_id)
            user = (item.get("user") or {}).get("name") or "Unsplash"
            page = ((item.get("links") or {}).get("html")) or "https://unsplash.com"
            kept.append(
                {
                    "id": image_id,
                    "url": url,
                    "credit": f"Fotoğraf: {user} / Unsplash ({page})",
                    "alt": item.get("alt_description") or "",
                    "lifestyle": lifestyle_penalty(item),
                }
            )
        kept.sort(key=lambda row: row["lifestyle"])
        pools[pool_name] = kept
        print(f"kept={pool_name} count={len(kept)}")
        for row in kept[:4]:
            print(f"  - {row['alt']}")
        time.sleep(0.4)
    POOL_CACHE.write_text(json.dumps(pools, ensure_ascii=False, indent=2), encoding="utf-8")
    return pools


def pick_image(pools: dict[str, list[dict]], product_type: str, index: int) -> dict:
    pool_name = POOL_FOR_TYPE.get(product_type, "")
    pool = pools.get(pool_name) or []
    if not pool:
        # Fall back to any non-empty pool rather than leaving a mismatched photo.
        for fallback in pools.values():
            if fallback:
                pool = fallback
                break
    if not pool:
        raise SystemExit(f"no image pool for {product_type}")
    return pool[index % len(pool)]


def main() -> None:
    originals = {}
    with BACKUP.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            originals[int(row["Id"])] = row

    if "--count-only" in sys.argv:
        counts = Counter()
        generic = 0
        for product_id, row in originals.items():
            name, product_type = build_name(row["Name"], row["Category"])
            counts[product_type] += 1
            if "bakım ürünü" in name.lower() or "giyim ürünü" in name.lower() or name.lower().endswith("ürün"):
                generic += 1
                if generic <= 15:
                    print("GENERIC", product_id, row["Name"], "=>", name)
        print("types")
        for label, count in counts.most_common():
            print(f"{count}\t{label}")
        print(f"generic={generic} distinct_preview")
        return

    parts = connection_parts()
    pools = load_pools(parts["unsplash"])
    thin = [name for name, rows in pools.items() if len(rows) < 1]
    if thin:
        raise SystemExit("empty pools: " + ", ".join(thin))

    with tempfile.TemporaryDirectory() as folder:
        updates = Path(folder) / "final.csv"
        type_counts = Counter()
        with updates.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(["Id", "Name", "Description", "ImageUrl", "ImageCredit"])
            assigned = Counter()
            for product_id, row in originals.items():
                name, product_type = build_name(row["Name"], row["Category"])
                description = build_description(product_id, name, product_type, row["Name"])
                image = pick_image(pools, product_type, assigned[product_type])
                assigned[product_type] += 1
                type_counts[product_type] += 1
                writer.writerow([product_id, name, description, image["url"], image["credit"]])

        sql = f"""
        CREATE TEMP TABLE catalog_final (
            "Id" int,
            "Name" text,
            "Description" text,
            "ImageUrl" text,
            "ImageCredit" text
        );
        \\copy catalog_final FROM '{str(updates).replace(chr(92), '/')}' CSV HEADER
        UPDATE "Products" p
        SET "Name" = t."Name",
            "Description" = t."Description",
            "ImageUrl" = t."ImageUrl",
            "ImageCredit" = t."ImageCredit",
            "ImageVector" = NULL,
            "AiSummary" = NULL
        FROM catalog_final t
        WHERE p."Id" = t."Id";
        """
        script = Path(folder) / "apply.sql"
        script.write_text(sql, encoding="utf-8")
        run_psql(parts, ["-f", str(script)])
        print(f"updated={sum(type_counts.values())}")
        for label, count in type_counts.most_common(12):
            print(f"{count}\t{label}")


if __name__ == "__main__":
    main()
