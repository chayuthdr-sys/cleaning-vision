import { prisma } from '@/app/lib/prisma';

export async function getAllShifts() {
    // Fetch all available shift types
    return await prisma.shiftType.findMany();
}

/**
 * Determines the active shift window based on a specific time.
 * Supports multiple shifts and overnight shifts.
 */
export async function getCurrentShiftWindow(referenceDate?: Date) {
    const shifts = await getAllShifts();

    const now = referenceDate || new Date();
    // Helper to generic time on a given date reference
    const setTime = (timeStr: string, dateRef: Date) => {
        const [hours, minutes] = timeStr.split(':').map(Number);
        const d = new Date(dateRef);
        d.setHours(hours, minutes, 0, 0);
        return d;
    };

    // We check against "Now" logic
    // For each shift, calculate its candidate Window for "Now".
    // 1. Normal: 06:00 - 18:00 (Today Start - Today End)
    // 2. Overnight A (Pre-midnight): 18:00 (Today) - 06:00 (Tomorrow)
    // 3. Overnight B (Post-midnight): 18:00 (Yesterday) - 06:00 (Today)

    for (const shift of shifts) {
        const startH = parseInt(shift.startTime.split(':')[0]);
        const endH = parseInt(shift.endTime.split(':')[0]);
        const isOvernight = startH > endH; // e.g. 18 > 06

        if (!isOvernight) {
            // Case 1: Same day
            const start = setTime(shift.startTime, now);
            const end = setTime(shift.endTime, now);
            if (now >= start && now < end) {
                return { shift: shift.name, shiftId: shift.id, start, end };
            }
        } else {
            // Case 2: Overnight
            // Check Pre-midnight window (Today Start -> Tomorrow End)
            const startPre = setTime(shift.startTime, now);
            const endPre = setTime(shift.endTime, now);
            endPre.setDate(endPre.getDate() + 1); // Tomorrow

            if (now >= startPre && now < endPre) {
                return { shift: shift.name, shiftId: shift.id, start: startPre, end: endPre };
            }

            // Check Post-midnight window (Yesterday Start -> Today End)
            const startPost = setTime(shift.startTime, now);
            startPost.setDate(startPost.getDate() - 1); // Yesterday
            const endPost = setTime(shift.endTime, now);

            if (now >= startPost && now < endPost) {
                return { shift: shift.name, shiftId: shift.id, start: startPost, end: endPost };
            }
        }
    }

    // Fallback? Return first found or null?
    // Let's fallback to the first shift defined in DB for safety, 
    // to ensure dashboard doesn't crash, but maybe empty logs.
    if (shifts.length > 0) {
        const s = shifts[0];
        const start = setTime(s.startTime, now);
        const end = setTime(s.endTime, now);
        // If illogical, just return generic today
        return { shift: s.name, shiftId: s.id, start, end };
    }

    // Extreme fallback if DB empty
    const dStart = new Date(now); dStart.setHours(0, 0, 0, 0);
    const dEnd = new Date(now); dEnd.setHours(23, 59, 59, 999);
    return { shift: 'DEFAULT', shiftId: '0', start: dStart, end: dEnd };
}
