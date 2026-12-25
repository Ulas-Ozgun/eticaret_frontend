UPDATE "Products"
SET "Description" = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
    "Description",
    'off beyaz', 'kırık beyaz'),
    'Tişörts', 'Tişört'),
    'tişörts', 'tişört'),
    'nightdress', 'gecelik'),
    'Nightdress', 'Gecelik'),
    'boxer brief', 'boxer'),
    'suspenders', 'pantolon askısı'),
    'Bra', 'Sütyen'),
    'Sarees', 'Sari'),
    'Briefs', 'Slip')
WHERE "IsApproved";
