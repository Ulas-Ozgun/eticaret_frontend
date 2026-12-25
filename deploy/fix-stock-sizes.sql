UPDATE "Products"
SET "IsApproved" = false, "Status" = 'Tükendi'
WHERE "IsApproved"
  AND (
    LENGTH(TRIM("Name")) < 5
    OR "Name" ~* '^(fgd|test|deneme|asdf|yeni)'
  );

UPDATE "Products"
SET "Stock" = 4 + ("Id" % 14),
    "Status" = 'Stokta var'
WHERE "IsApproved"
  AND "Stock" = 100;

INSERT INTO urun_beden (product_id, beden_id)
SELECT p."Id", b.id
FROM "Products" p
JOIN "Categories" c ON c."Id" = p."CategoryId"
CROSS JOIN beden b
WHERE p."IsApproved"
  AND c."Name" = 'Giyim'
  AND b.beden_adi IN ('S', 'M', 'L', 'XL')
  AND NOT EXISTS (
    SELECT 1 FROM urun_beden existing
    WHERE existing.product_id = p."Id" AND existing.beden_id = b.id
  );

INSERT INTO urun_numara (product_id, numara_id)
SELECT p."Id", n.id
FROM "Products" p
JOIN "Categories" c ON c."Id" = p."CategoryId"
CROSS JOIN numara n
WHERE p."IsApproved"
  AND c."Name" = 'Ayakkabı'
  AND (
    (p."Name" ~* '(kadın|kadin|women)' AND n.numara BETWEEN 36 AND 40)
    OR (p."Name" ~* '(erkek|men)' AND p."Name" !~* '(kadın|kadin|women)' AND n.numara BETWEEN 40 AND 44)
    OR (p."Name" !~* '(kadın|kadin|women|erkek|men)' AND n.numara BETWEEN 36 AND 44)
  )
  AND NOT EXISTS (
    SELECT 1 FROM urun_numara existing
    WHERE existing.product_id = p."Id" AND existing.numara_id = n.id
  );

SELECT COUNT(*) AS approved,
       COUNT(*) FILTER (WHERE "Name" ~ '[çğıöşüÇĞİÖŞÜ]') AS turkish_names,
       COUNT(*) FILTER (WHERE "Stock" = 100) AS stock_100
FROM "Products"
WHERE "IsApproved";

SELECT
  COUNT(*) FILTER (WHERE c."Name" = 'Giyim' AND EXISTS (SELECT 1 FROM urun_beden b WHERE b.product_id = p."Id")) AS giyim_with_size,
  COUNT(*) FILTER (WHERE c."Name" = 'Ayakkabı' AND EXISTS (SELECT 1 FROM urun_numara n WHERE n.product_id = p."Id")) AS ayakkabi_with_size
FROM "Products" p
JOIN "Categories" c ON c."Id" = p."CategoryId"
WHERE p."IsApproved";
