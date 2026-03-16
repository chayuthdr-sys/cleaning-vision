-- AlterTable
ALTER TABLE "StaffLog" ADD COLUMN     "shiftId" TEXT;

-- AddForeignKey
ALTER TABLE "StaffLog" ADD CONSTRAINT "StaffLog_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "ShiftType"("id") ON DELETE SET NULL ON UPDATE CASCADE;
