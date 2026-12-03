-- AlterTable
ALTER TABLE "Quote" ADD COLUMN "createdById" TEXT;
ALTER TABLE "Sale" ADD COLUMN "createdById" TEXT;

-- CreateIndex
CREATE INDEX "Quote_storeId_createdById_idx" ON "Quote"("storeId", "createdById");
CREATE INDEX "Sale_storeId_createdById_idx" ON "Sale"("storeId", "createdById");

-- Backfill: se asigna al usuario cuyo nombre coincide con el "createdBy"
-- guardado en el documento.
UPDATE "Quote" q
SET "createdById" = u.id
FROM "User" u
WHERE q."createdById" IS NULL
  AND u."storeId" = q."storeId"
  AND u."name" = q."createdBy";

UPDATE "Sale" s
SET "createdById" = u.id
FROM "User" u
WHERE s."createdById" IS NULL
  AND u."storeId" = s."storeId"
  AND u."name" = s."createdBy";

-- Los que no tienen coincidencia (documentos sin autor o de usuarios dados de
-- baja) quedan asignados al usuario root de la tienda, que es el único que
-- puede verlos.
UPDATE "Quote" q
SET "createdById" = (
  SELECT u.id FROM "User" u
  WHERE u."storeId" = q."storeId"
  ORDER BY CASE WHEN u."role" = 'root' THEN 0 ELSE 1 END, u."createdAt" ASC
  LIMIT 1
)
WHERE q."createdById" IS NULL;

UPDATE "Sale" s
SET "createdById" = (
  SELECT u.id FROM "User" u
  WHERE u."storeId" = s."storeId"
  ORDER BY CASE WHEN u."role" = 'root' THEN 0 ELSE 1 END, u."createdAt" ASC
  LIMIT 1
)
WHERE s."createdById" IS NULL;
