/*
  Warnings:

  - You are about to drop the column `assignedToId` on the `CleaningArea` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "CleaningArea" DROP CONSTRAINT "CleaningArea_assignedToId_fkey";

-- AlterTable
ALTER TABLE "CleaningArea" DROP COLUMN "assignedToId";

-- CreateTable
CREATE TABLE "_AreaAssignments" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "_AreaAssignments_AB_unique" ON "_AreaAssignments"("A", "B");

-- CreateIndex
CREATE INDEX "_AreaAssignments_B_index" ON "_AreaAssignments"("B");

-- AddForeignKey
ALTER TABLE "_AreaAssignments" ADD CONSTRAINT "_AreaAssignments_A_fkey" FOREIGN KEY ("A") REFERENCES "CleaningArea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AreaAssignments" ADD CONSTRAINT "_AreaAssignments_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
