-- AlterTable
ALTER TABLE "partes" ADD COLUMN "email" TEXT;
ALTER TABLE "partes" ADD COLUMN "telefone" TEXT;

-- AlterTable
ALTER TABLE "sessoes" ADD COLUMN "evidencia_path" TEXT;
ALTER TABLE "sessoes" ADD COLUMN "link_reuniao" TEXT;
