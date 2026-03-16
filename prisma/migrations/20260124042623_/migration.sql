-- AlterTable
ALTER TABLE "StaffLog" ADD COLUMN     "isSystemGenerated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'Completed';

-- AlterTable
ALTER TABLE "Standard" ADD COLUMN     "frequencyDay" INTEGER NOT NULL DEFAULT 1;
