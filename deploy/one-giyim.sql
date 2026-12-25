SELECT p."Id"
FROM "Products" p
JOIN "Categories" c ON c."Id" = p."CategoryId"
WHERE p."IsApproved" AND c."Name" = 'Giyim'
ORDER BY p."Id" DESC
LIMIT 1;
