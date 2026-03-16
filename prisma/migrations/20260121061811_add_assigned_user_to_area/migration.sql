-- AlterTable
ALTER TABLE "CleaningArea" ADD COLUMN     "assignedToId" TEXT;

-- AddForeignKey
ALTER TABLE "CleaningArea" ADD CONSTRAINT "CleaningArea_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
