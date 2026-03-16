/*
  Warnings:

  - The values [STAFF] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('LEADER', 'MANAGER', 'QA', 'DCC', 'ADMIN');
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'LEADER';
COMMIT;

-- DropForeignKey
ALTER TABLE "StaffLog" DROP CONSTRAINT "StaffLog_staffId_fkey";

-- DropIndex
DROP INDEX "MonthlyAudit_monthYear_department_key";

-- AlterTable
ALTER TABLE "CleaningArea" ADD COLUMN     "sequenceNumber" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "StaffLog" ALTER COLUMN "staffId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Standard" ADD COLUMN     "frequencyWeek" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "sequenceNumber" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'LEADER';

-- CreateIndex
CREATE INDEX "MonthlyAudit_monthYear_department_idx" ON "MonthlyAudit"("monthYear", "department");

-- AddForeignKey
ALTER TABLE "StaffLog" ADD CONSTRAINT "StaffLog_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
