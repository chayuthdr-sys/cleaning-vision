
import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const session = await auth();
        if (!session?.user || ((session.user as any).role !== 'MANAGER' && (session.user as any).role !== 'ADMIN' && (session.user as any).role !== 'DCC')) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { department: true }
        });

        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

        const assignments = await prisma.workerAssignment.findMany({
            where: {
                area: { department: user.department }
            },
            include: {
                worker: true,
                shift: true
            }
        });

        const shifts = await prisma.shiftType.findMany({
            orderBy: { startTime: 'asc' }
        });

        return NextResponse.json({ assignments, shifts });
    } catch (error) {
        console.error("Worker Assignment API Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const session = await auth();
        if (!session?.user || ((session.user as any).role !== 'MANAGER' && (session.user as any).role !== 'ADMIN' && (session.user as any).role !== 'DCC')) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();
        const { areaId, dayOfWeek, shiftId, workerId } = body;

        if (workerId === null) {
            // Delete assignment
            await prisma.workerAssignment.deleteMany({
                where: {
                    areaId,
                    dayOfWeek,
                    shiftId
                }
            });
        } else {
            // Upsert assignment
            await prisma.workerAssignment.upsert({
                where: {
                    areaId_dayOfWeek_shiftId: {
                        areaId,
                        dayOfWeek,
                        shiftId
                    }
                },
                update: {
                    workerId
                },
                create: {
                    areaId,
                    dayOfWeek,
                    shiftId,
                    workerId
                }
            });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Worker Assignment Update Error:", error);
        return NextResponse.json({ error: "Failed to update assignment" }, { status: 500 });
    }
}
