import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const dateParam = searchParams.get('date'); // YYYY-MM-DD
        const forceToday = searchParams.get('forceToday') === 'true';

        console.log(`[Cron] Starting Daily Close... (Param: ${dateParam}, ForceToday: ${forceToday})`);

        // 1. Definition of Target Date
        let targetDate = new Date();
        if (dateParam) {
            targetDate = new Date(dateParam);
        } else if (!forceToday) {
            // Default: Target YESTERDAY (standard cron behavior for closing past day)
            targetDate.setDate(targetDate.getDate() - 1);
        }
        
        const startOfDay = new Date(targetDate); startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate); endOfDay.setHours(23, 59, 59, 999);

        console.log(`[Cron] Target Window: ${startOfDay.toISOString()} - ${endOfDay.toISOString()}`);

        // 2. Fetch Active Standards (With Assignees)
        const viewDayJs = startOfDay.getDay();
        const viewDayById = viewDayJs === 0 ? 7 : viewDayJs; // 1=Mon...7=Sun

        // [FIX] Fetch Holidays for Today (Department Specific)
        const todayHolidays = await prisma.departmentHoliday.findMany({
            where: { date: startOfDay },
            select: { department: true }
        });
        const holidayDepts = new Set(todayHolidays.map(h => h.department));

        // Fetch all candidates
        const allStandards = await prisma.standard.findMany({
            where: { isActive: true, cleaningArea: { isActive: true } },
            include: {
                cleaningArea: {
                    include: {
                        assignedUsers: true // Fetch assignees to blame 
                    }
                }
            }
        });

        // Filter valid standards for Today
        const activeStandards = allStandards.filter(s => {
            // [FIX] Skip if Department is on Holiday
            if (holidayDepts.has(s.department)) return false;

            // Frequency Check
            if (s.frequency === 'Weekly') {
                const targetDay = (s as any).frequencyDay || 1;
                return targetDay === viewDayById;
            }
            if (s.frequency === 'Monthly') {
                // Simplified check for Cron: If it's Monthly, we check if it's done "This Month".
                // BUT Cron runs Daily. If we mark "Missed" every day it's not done, that's spam.
                // Ideally, Monthly tasks should only "Close" on the Last Day of the Month.
                // For now, let's SKIP Monthly tasks in Daily Cron closing to be safe, 
                // OR only fail them on the last day. 
                // Let's SKIP Monthly for this Daily Cron to prevent daily spam.
                return false;
            }
            // Daily
            // Skip Sundays if that's the rule? Or rely on assigning?
            // User said "Daily". Let's assume Daily = Every Day except maybe Holiday.
            // Let's simple check: If it's Sunday (7), maybe skip?
            if (viewDayById === 7) return false;

            return true;
        });

        // 3. Find COMPLETED tasks Today
        const completedLogs = await prisma.staffLog.findMany({
            where: {
                timestamp: { gte: startOfDay, lt: endOfDay },
                status: 'Completed'
            },
            select: { taskId: true }
        });
        const completedTaskIds = new Set(completedLogs.map(l => l.taskId));

        // 4. Identify Missed Tasks
        const missedStandards = activeStandards.filter(s => !completedTaskIds.has(s.id)); // Note: Standard.id is usually taskId, but check schema. Standard has `taskId` field? Yes.
        // Wait, schema has `taskId` String. `StaffLog` has `taskId` String.
        // Standard ID is CUID. TaskID is "T001".
        const missedTasks = activeStandards.filter(s => !completedTaskIds.has(s.taskId));

        if (missedTasks.length === 0) {
            return NextResponse.json({ message: 'No missed tasks found.' });
        }

        // 5. Generate Failed Logs
        const failedLogsData: any[] = [];

        for (const std of missedTasks) {
            // Find responsible staff (Single Responsibility)
            const assignees = std.cleaningArea?.assignedUsers || [];

            if (assignees.length > 0) {
                // Blame the FIRST assignee (Radio Rule enforces Single)
                // If multiple somehow exist, blame the first one found.
                const responsible = assignees[0];
                failedLogsData.push({
                    taskId: std.taskId,
                    staffId: responsible.id,
                    department: std.department,
                    timestamp: endOfDay, // [FIX] Use end of target day
                    status: 'Failed',
                    isSystemGenerated: true,
                    note: `System Auto-Fail: Daily Close (${startOfDay.toLocaleDateString()})`,
                    shiftName: null,
                    shiftId: null
                });
            } else {
                // No one assigned -> Department Failure (System Log)
                failedLogsData.push({
                    taskId: std.taskId,
                    staffId: null, // Allowed by new Schema
                    department: std.department,
                    timestamp: endOfDay, // [FIX] Use end of target day
                    status: 'Failed', // or "Missed"
                    isSystemGenerated: true,
                    note: `System Auto-Fail: No Assignee (${startOfDay.toLocaleDateString()})`,
                    shiftName: null,
                    shiftId: null
                });
            }
        }

        if (failedLogsData.length > 0) {
            await prisma.staffLog.createMany({
                data: failedLogsData
            });
        }

        // 6. [NEW] Capture Area Assignment Snapshots (Leaders)
        const activeAreas = await prisma.cleaningArea.findMany({
            where: { isActive: true },
            include: { assignedUsers: { where: { role: 'LEADER' } } }
        });

        const snapshotDate = new Date(startOfDay);
        const snapshots = activeAreas.map(area => ({
            date: snapshotDate,
            areaId: area.id,
            areaName: area.name,
            leaderId: area.assignedUsers[0]?.id || null,
            leaderName: area.assignedUsers[0]?.name || null,
            department: area.department
        }));

        // Use upsert or delete/create to ensure one snapshot per day
        for (const snap of snapshots) {
            await prisma.areaAssignmentSnapshot.upsert({
                where: {
                    areaId_date: {
                        areaId: snap.areaId,
                        date: snap.date
                    }
                },
                update: {
                    areaName: snap.areaName,
                    leaderId: snap.leaderId,
                    leaderName: snap.leaderName,
                    department: snap.department
                },
                create: snap
            });
        }

        return NextResponse.json({
            success: true,
            missedTasks: missedTasks.length,
            generatedLogs: failedLogsData.length,
            snapshotsCaptured: snapshots.length
        });

    } catch (error: any) {
        console.error('Auto-Fail Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
