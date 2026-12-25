UPDATE "Products"
SET "Name" = REPLACE(REPLACE(REPLACE(REPLACE("Name", 'pink-blue', 'pembe-mavi'), 'off-white', 'kırık beyaz'), 'multi-dial', 'çok kadranlı'), 'pumps', 'topuklu ayakkabı')
WHERE "IsApproved";

UPDATE "Products"
SET "Name" = REPLACE("Name", 'çok renkli renkli', 'çok renkli')
WHERE "IsApproved" AND "Name" LIKE '%çok renkli renkli%';

UPDATE "Products"
SET "Name" = REPLACE("Name", 'tişört siyah tişört', 'siyah tişört')
WHERE "IsApproved" AND "Name" LIKE '%tişört siyah tişört%';

UPDATE "Products"
SET "Name" = REPLACE("Name", 'tote', 'çanta')
WHERE "IsApproved" AND "Name" ILIKE '%tote%';
