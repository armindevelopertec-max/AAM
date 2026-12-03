-- CreateEnum
CREATE TYPE "EstadoSolicitud" AS ENUM ('nueva', 'en_revision', 'cotizada', 'descartada');

-- AlterTable
ALTER TABLE "Kit" ADD COLUMN "escenarios" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "Solicitud" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "email" TEXT,
    "tipoLugar" TEXT NOT NULL,
    "tieneWifi" BOOLEAN,
    "zona" TEXT NOT NULL,
    "mensaje" TEXT,
    "items" JSONB NOT NULL,
    "estado" "EstadoSolicitud" NOT NULL DEFAULT 'nueva',
    "notas" TEXT,
    "quoteId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Solicitud_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Solicitud_storeId_createdAt_idx" ON "Solicitud"("storeId", "createdAt");

-- AddForeignKey
ALTER TABLE "Solicitud" ADD CONSTRAINT "Solicitud_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
