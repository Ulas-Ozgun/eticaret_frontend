SELECT "Stock", COUNT(*) FROM "Products" WHERE "IsApproved" GROUP BY "Stock" ORDER BY COUNT(*) DESC LIMIT 8;
SELECT c."Name", COUNT(*) FROM "Products" p JOIN "Categories" c ON c."Id" = p."CategoryId" WHERE p."IsApproved" GROUP BY c."Name" ORDER BY COUNT(*) DESC;
SELECT COUNT(*) AS approved, COUNT(*) FILTER (WHERE "Name" ~ '[çğıöşüÇĞİÖŞÜ]') AS turkish_chars FROM "Products" WHERE "IsApproved";
SELECT p."Id", c."Name" AS cat, LEFT(p."Name", 80) AS name, p."Stock" FROM "Products" p JOIN "Categories" c ON c."Id" = p."CategoryId" WHERE p."IsApproved" ORDER BY p."Id" LIMIT 15;
SELECT COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM urun_beden b WHERE b.product_id = p."Id")) AS with_beden,
       COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM urun_numara n WHERE n.product_id = p."Id")) AS with_numara,
       COUNT(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM urun_beden b WHERE b.product_id = p."Id") AND NOT EXISTS (SELECT 1 FROM urun_numara n WHERE n.product_id = p."Id")) AS no_size
FROM "Products" p WHERE p."IsApproved";
SELECT beden_adi, COUNT(*) FROM beden GROUP BY beden_adi ORDER BY 1;
SELECT numara, COUNT(*) FROM numara GROUP BY numara ORDER BY 1;
SELECT c."Name", COUNT(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM urun_beden b WHERE b.product_id = p."Id") AND NOT EXISTS (SELECT 1 FROM urun_numara n WHERE n.product_id = p."Id")) AS no_size
FROM "Products" p JOIN "Categories" c ON c."Id" = p."CategoryId"
WHERE p."IsApproved"
GROUP BY c."Name";
SELECT LEFT("Description", 90) FROM "Products" WHERE "IsApproved" LIMIT 5;
