-- Grad održavanja: filter "Grad" na naslovnici i u zajednicama.
ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "city" text;
--> statement-breakpoint
ALTER TABLE "communities" ADD COLUMN IF NOT EXISTS "city" text;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "items_city_idx" ON "items" USING btree ("city");
--> statement-breakpoint
-- Postojeće objave: grad iz mjesta održavanja (isti popis kao src/lib/cities.ts).
UPDATE "items" SET "city" = CASE
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(zagrebu|zagreba|zagreb)([^a-z0-9]|$)' THEN 'Zagreb'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(splitu|splita|split)([^a-z0-9]|$)' THEN 'Split'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(rijeka|rijeci|rijeke|rijeku)([^a-z0-9]|$)' THEN 'Rijeka'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(osijeku|osijeka|osijek)([^a-z0-9]|$)' THEN 'Osijek'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(zadar|zadru|zadra)([^a-z0-9]|$)' THEN 'Zadar'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(pula|puli|pule|pulu)([^a-z0-9]|$)' THEN 'Pula'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(slavonskom\s+brodu|slavonskog\s+broda|slavonski\s+brod)([^a-z0-9]|$)' THEN 'Slavonski Brod'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(karlovac|karlovcu|karlovca)([^a-z0-9]|$)' THEN 'Karlovac'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(varazdinu|varazdina|varazdin)([^a-z0-9]|$)' THEN 'Varaždin'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(sibeniku|sibenika|sibenik)([^a-z0-9]|$)' THEN 'Šibenik'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(sisak|sisku|siska)([^a-z0-9]|$)' THEN 'Sisak'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(velikoj\s+gorici|velika\s+gorica|velike\s+gorice)([^a-z0-9]|$)' THEN 'Velika Gorica'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(dubrovniku|dubrovnika|dubrovnik)([^a-z0-9]|$)' THEN 'Dubrovnik'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(bjelovaru|bjelovara|bjelovar)([^a-z0-9]|$)' THEN 'Bjelovar'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(vinkovcima|vinkovaca|vinkovci)([^a-z0-9]|$)' THEN 'Vinkovci'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(vukovaru|vukovara|vukovar)([^a-z0-9]|$)' THEN 'Vukovar'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(koprivnica|koprivnici|koprivnice)([^a-z0-9]|$)' THEN 'Koprivnica'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(cakovec|cakovcu|cakovca)([^a-z0-9]|$)' THEN 'Čakovec'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(pozega|pozegi|pozege)([^a-z0-9]|$)' THEN 'Požega'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(djakovo|djakovu|dakovo|dakovu|dakova)([^a-z0-9]|$)' THEN 'Đakovo'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(samoboru|samobora|samobor)([^a-z0-9]|$)' THEN 'Samobor'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(zapresicu|zapresica|zapresic)([^a-z0-9]|$)' THEN 'Zaprešić'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(virovitica|virovitici|virovitice)([^a-z0-9]|$)' THEN 'Virovitica'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(kutina|kutini|kutine)([^a-z0-9]|$)' THEN 'Kutina'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(petrinja|petrinji|petrinje)([^a-z0-9]|$)' THEN 'Petrinja'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(gospicu|gospica|gospic)([^a-z0-9]|$)' THEN 'Gospić'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(krapina|krapini|krapine)([^a-z0-9]|$)' THEN 'Krapina'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(kninu|knina|knin)([^a-z0-9]|$)' THEN 'Knin'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(solinu|solina|solin)([^a-z0-9]|$)' THEN 'Solin'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(kastelima|kastela)([^a-z0-9]|$)' THEN 'Kaštela'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(trogiru|trogira|trogir)([^a-z0-9]|$)' THEN 'Trogir'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(makarskoj|makarska|makarske)([^a-z0-9]|$)' THEN 'Makarska'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(porecu|poreca|porec)([^a-z0-9]|$)' THEN 'Poreč'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(rovinju|rovinja|rovinj)([^a-z0-9]|$)' THEN 'Rovinj'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(opatija|opatiji|opatije)([^a-z0-9]|$)' THEN 'Opatija'
    WHEN translate(lower("location"), 'čćžšđ', 'cczsd') ~ '(^|[^a-z0-9])(popovaca|popovaci|popovace)([^a-z0-9]|$)' THEN 'Popovača'
  END
WHERE "city" IS NULL AND "location" IS NOT NULL;
--> statement-breakpoint
-- Rok prijave na događaj dobiva grad svog događaja.
UPDATE "items" AS "d" SET "city" = "e"."city"
FROM "items" AS "e"
WHERE "d"."event_id" = "e"."id" AND "d"."city" IS NULL AND "e"."city" IS NOT NULL;
