
import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const session = await auth();
        if (!session?.user || ((session.user as any).role !== 'MANAGER' && (session.user as any).role !== 'ADMIN' && (session.user as any).role !== 'DCC' && (session.user as any).role !== 'LEADER')) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { department: true, name: true } // Added name: true for debugging
        });

        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

        console.log("--- DEBUG ASSIGNMENT API ---");
        const dept = user.department.trim();
        console.log(`Manager: ${user.name}, Dept: '${dept}' (Len: ${dept.length})`);

        // Fetch Areas in Dept
        const areas = await prisma.cleaningArea.findMany({
            where: { department: dept },
            orderBy: [{ sequenceNumber: 'asc' }, { name: 'asc' }],
            select: {
                id: true,
                name: true,
                sequenceNumber: true,
                assignedUsers: {
                    select: {
                        id: true,
                        name: true,
                        shiftId: true,
                        shiftType: { select: { name: true } }
                    }
                }
            }
        });
        console.log("Areas Found:", areas.length);

        // Fetch Staff in Dept
        const staff = await prisma.user.findMany({
            where: {
                department: dept,
                role: 'LEADER'
            },
            orderBy: { name: 'asc' },
            select: {
                id: true,
                name: true,
                shiftId: true,
                shiftType: { select: { id: true, name: true } } // Fetch Shift Info
            }
        });
        console.log("Staff Found:", staff.length);

        return NextResponse.json({ areas, staff });

    } catch (error) {
        console.error("Assignment API Error:", error);
        return NextResponse.json({ error: "Internal Server Error", details: String(error) }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const session = await auth();
        if (!session?.user || ((session.user as any).role !== 'MANAGER' && (session.user as any).role !== 'ADMIN' && (session.user as any).role !== 'DCC' && (session.user as any).role !== 'LEADER')) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();
        const { areaId, userId, action } = body;
        // action: 'assign' | 'unassign' | 'clear_all'
        // If legacy call (only areaId, userId), assume 'assign' if userId present, 'clear_all' if null.

        const mode = action || (userId ? 'assign' : 'clear_all');

        if (mode === 'clear_all') {
            await prisma.cleaningArea.update({
                where: { id: areaId },
                data: { assignedUsers: { set: [] } } // Disconnect all
            });
        }
        else if (mode === 'unassign' && userId) {
            await prisma.cleaningArea.update({
                where: { id: areaId },
                data: { assignedUsers: { disconnect: { id: userId } } }
            });
        }
        else if (mode === 'assign' && userId) {
            // Logic: One User Per Shift per Area.
            // 1. Get the new user's shift
            const newUser = await prisma.user.findUnique({
                where: { id: userId },
                select: { shiftId: true }
            });

            if (!newUser || !newUser.shiftId) {
                // Return error or handle gracefully? 
                // If no shift, just connect (or maybe reject strict mode?)
                // Let's just connect for now.
                await prisma.cleaningArea.update({
                    where: { id: areaId },
                    data: { assignedUsers: { connect: { id: userId } } }
                });
            } else {
                // 2. Find conflicting users in the same shift for this area
                const area = await prisma.cleaningArea.findUnique({
                    where: { id: areaId },
                    include: { assignedUsers: { select: { id: true, shiftId: true } } }
                });

                const conflictingUser = area?.assignedUsers.find(u => u.shiftId === newUser.shiftId);

                // 3. Update: Disconnect old (if exists), Connect new
                if (conflictingUser && conflictingUser.id !== userId) {
                    await prisma.cleaningArea.update({
                        where: { id: areaId },
                        data: {
                            assignedUsers: {
                                disconnect: { id: conflictingUser.id },
                                connect: { id: userId }
                            }
                        }
                    });
                } else {
                    // No conflict, just connect
                    await prisma.cleaningArea.update({
                        where: { id: areaId },
                        data: { assignedUsers: { connect: { id: userId } } }
                    });
                }
            }
        }

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("Assignment Update Error:", error);
        return NextResponse.json({ error: "Failed to update assignment", details: String(error) }, { status: 500 });
    }
}
