-- AlterTable
ALTER TABLE "Quote" ADD COLUMN     "code" TEXT;
ALTER TABLE "Sale" ADD COLUMN     "code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Quote_storeId_code_key" ON "Quote"("storeId", "code");
CREATE UNIQUE INDEX "Sale_storeId_code_key" ON "Sale"("storeId", "code");
