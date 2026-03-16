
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

        const workers = await prisma.workerMaster.findMany({
            where: { department: user.department },
            orderBy: { name: 'asc' }
        });

        return NextResponse.json(workers);
    } catch (error) {
        console.error("Worker Master API Error:", error);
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
        const { action, id, name, employeeId } = body;

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { department: true }
        });

        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

        if (action === 'create') {
            const worker = await prisma.workerMaster.create({
                data: {
                    name,
                    employeeId,
                    department: user.department
                }
            });
            return NextResponse.json(worker);
        }

        if (action === 'update' && id) {
            const worker = await prisma.workerMaster.update({
                where: { id },
                data: { name, employeeId }
            });
            return NextResponse.json(worker);
        }

        if (action === 'delete' && id) {
            console.log(`[API] Attempting to delete worker: ${id}`);
            try {
                await prisma.workerMaster.delete({
                    where: { id }
                });
                console.log(`[API] Successfully deleted worker: ${id}`);
                return NextResponse.json({ success: true });
            } catch (dbError: any) {
                console.error("[API] Prisma Delete Error:", dbError);
                if (dbError.code === 'P2003') {
                    return NextResponse.json({ error: "Cannot delete worker: Data is still linked to assignments." }, { status: 400 });
                }
                throw dbError; // Rethrow for general catch
            }
        }

        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    } catch (error) {
        console.error("Worker Master Update Error:", error);
        return NextResponse.json({ error: "Failed to update worker" }, { status: 500 });
    }
}
