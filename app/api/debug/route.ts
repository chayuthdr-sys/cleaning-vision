import { prisma } from '@/app/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const dateQuery = searchParams.get('date') || '2026-03-02';
    
    const [year, month, day] = dateQuery.split('-').map(Number);
    const targetDate = new Date(Date.UTC(year, month - 1, day));
    
    // Get permissions
    const permissions = await prisma.lateSubmissionPermission.findMany({
        where: {
            date: targetDate
        },
        include: {
            cleaningArea: true,
            approvedBy: { select: { name: true, role: true } }
        }
    });

    // Get all users in Printing to check department exact strings
    const printingUsers = await prisma.user.findMany({
        where: { department: { contains: 'PRINTING', mode: 'insensitive' } },
         select: { id: true, name: true, role: true, department: true }
    });

    return NextResponse.json({
        targetDateUTC: targetDate.toISOString(),
        permissions,
        printingUsers,
    });
}
