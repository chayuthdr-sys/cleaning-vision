-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STAFF', 'LEADER', 'MANAGER', 'QA', 'DCC');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL DEFAULT 'password',
    "name" TEXT,
    "role" "Role" NOT NULL DEFAULT 'STAFF',
    "department" TEXT NOT NULL,
    "shiftId" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CleaningArea" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "department" TEXT NOT NULL,

    CONSTRAINT "CleaningArea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Standard" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "locationName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "standardImageUrl" TEXT,
    "department" TEXT NOT NULL,
    "frequency" TEXT NOT NULL DEFAULT 'Daily',
    "cleaningAreaId" TEXT,

    CONSTRAINT "Standard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentHoliday" (
    "id" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "description" TEXT,

    CONSTRAINT "DepartmentHoliday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffLog" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "department" TEXT NOT NULL,
    "shiftName" TEXT,
    "note" TEXT,

    CONSTRAINT "StaffLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaderLog" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "leaderId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "photoUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Completed',
    "department" TEXT NOT NULL,
    "isLateSubmission" BOOLEAN NOT NULL DEFAULT false,
    "permittedById" TEXT,
    "remarks" TEXT,
    "lateReason" TEXT,
    "shiftId" TEXT,
    "shiftName" TEXT,

    CONSTRAINT "LeaderLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LateSubmissionPermission" (
    "id" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "cleaningAreaId" TEXT NOT NULL,
    "approvedById" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LateSubmissionPermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyAudit" (
    "id" TEXT NOT NULL,
    "monthYear" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "photoUrl" TEXT NOT NULL,
    "managerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MonthlyAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShiftType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,

    CONSTRAINT "ShiftType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyApproval" (
    "id" TEXT NOT NULL,
    "monthYear" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "managerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "proofPhotoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MonthlyApproval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CleaningAreaLog" (
    "id" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,
    "areaName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Completed',
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CleaningAreaLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Standard_taskId_department_key" ON "Standard"("taskId", "department");

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentHoliday_department_date_key" ON "DepartmentHoliday"("department", "date");

-- CreateIndex
CREATE INDEX "StaffLog_taskId_timestamp_idx" ON "StaffLog"("taskId", "timestamp");

-- CreateIndex
CREATE INDEX "LeaderLog_taskId_timestamp_idx" ON "LeaderLog"("taskId", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "LateSubmissionPermission_cleaningAreaId_date_key" ON "LateSubmissionPermission"("cleaningAreaId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyAudit_monthYear_department_key" ON "MonthlyAudit"("monthYear", "department");

-- CreateIndex
CREATE UNIQUE INDEX "ShiftType_name_key" ON "ShiftType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyApproval_monthYear_department_key" ON "MonthlyApproval"("monthYear", "department");

-- CreateIndex
CREATE UNIQUE INDEX "CleaningAreaLog_areaId_date_key" ON "CleaningAreaLog"("areaId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Department_name_key" ON "Department"("name");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "ShiftType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Standard" ADD CONSTRAINT "Standard_cleaningAreaId_fkey" FOREIGN KEY ("cleaningAreaId") REFERENCES "CleaningArea"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffLog" ADD CONSTRAINT "StaffLog_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderLog" ADD CONSTRAINT "LeaderLog_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderLog" ADD CONSTRAINT "LeaderLog_permittedById_fkey" FOREIGN KEY ("permittedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderLog" ADD CONSTRAINT "LeaderLog_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "ShiftType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LateSubmissionPermission" ADD CONSTRAINT "LateSubmissionPermission_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LateSubmissionPermission" ADD CONSTRAINT "LateSubmissionPermission_cleaningAreaId_fkey" FOREIGN KEY ("cleaningAreaId") REFERENCES "CleaningArea"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyAudit" ADD CONSTRAINT "MonthlyAudit_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyAudit" ADD CONSTRAINT "MonthlyAudit_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Standard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyApproval" ADD CONSTRAINT "MonthlyApproval_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CleaningAreaLog" ADD CONSTRAINT "CleaningAreaLog_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "CleaningArea"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
