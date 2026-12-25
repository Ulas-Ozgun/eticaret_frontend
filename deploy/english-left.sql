SELECT COUNT(*) AS still_english
FROM "Products"
WHERE "IsApproved"
  AND "Name" ~* '\m(men|women|shirt|dress|black|white|blue|shoes|casual|printed)\M';

SELECT LEFT("Name", 90)
FROM "Products"
WHERE "IsApproved"
  AND "Name" ~* '\m(men|women|shirt|dress|black|white|blue|shoes|casual|printed)\M'
LIMIT 12;
