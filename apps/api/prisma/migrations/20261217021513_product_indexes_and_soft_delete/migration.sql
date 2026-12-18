-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Product_status_categoryId_deletedAt_idx" ON "Product"("status", "categoryId", "deletedAt");

-- CreateIndex
CREATE INDEX "ProductVariant_productId_isActive_idx" ON "ProductVariant"("productId", "isActive");

-- CreateIndex
CREATE INDEX "ProductVariant_colorId_sizeId_idx" ON "ProductVariant"("colorId", "sizeId");
