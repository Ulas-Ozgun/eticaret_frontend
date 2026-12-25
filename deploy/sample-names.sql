SELECT COUNT(*) AS approved,
       COUNT(*) FILTER (WHERE "Name" ~ '[çğıöşüÇĞİÖŞÜ]') AS turkish_names,
       COUNT(*) FILTER (WHERE "Stock" = 100) AS stock_100
FROM "Products"
WHERE "IsApproved";

SELECT "Id", LEFT("Name", 90) AS name, "Stock"
FROM "Products"
WHERE "IsApproved"
ORDER BY "Id" DESC
LIMIT 8;

SELECT
  COUNT(*) FILTER (WHERE c."Name" = 'Giyim' AND EXISTS (SELECT 1 FROM urun_beden b WHERE b.product_id = p."Id")) AS giyim_with_size,
  COUNT(*) FILTER (WHERE c."Name" = 'Ayakkabı' AND EXISTS (SELECT 1 FROM urun_numara n WHERE n.product_id = p."Id")) AS ayakkabi_with_size
FROM "Products" p
JOIN "Categories" c ON c."Id" = p."CategoryId"
WHERE p."IsApproved";
