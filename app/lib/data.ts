import { prisma } from '@/app/lib/prisma';
import { unstable_noStore as noStore } from 'next/cache';

export async function fetchUsers(
    query: string,
    department?: string,
    allowedRoles?: string[],
    selectedRole?: string,
    selectedShiftId?: string
) {
    noStore();
    try {
        const users = await prisma.user.findMany({
            where: {
                AND: [
                    {
                        OR: [
                            { name: { contains: query, mode: 'insensitive' } },
                            { email: { contains: query, mode: 'insensitive' } },
                        ],
                    },
                    department && department !== 'ALL' ? { department } : {},
                    allowedRoles ? { role: { in: allowedRoles as any } } : {},
                    selectedRole && selectedRole !== 'ALL' ? { role: selectedRole as any } : {},
                    selectedShiftId && selectedShiftId !== 'ALL' ? { shiftId: selectedShiftId } : {},
                ],
            },
            orderBy: { name: 'asc' },
            include: { shiftType: true } // Include shift name for display
        });

        // Map shiftType.name to shift for backward compatibility with UI
        return users.map(u => ({
            ...u,
            shift: u.shiftType?.name || null
        }));
    } catch (error) {
        console.error('Database Error:', error);
        throw new Error('Failed to fetch users.');
    }
}

export async function fetchStandards(query: string, department?: string) {
    noStore();
    try {
        const standards = await prisma.standard.findMany({
            where: {
                AND: [
                    {
                        OR: [
                            { taskId: { contains: query, mode: 'insensitive' } },
                            { locationName: { contains: query, mode: 'insensitive' } },
                            { description: { contains: query, mode: 'insensitive' } },
                        ],
                    },
                    department && department !== 'ALL' ? { department } : {},
                ],
            },
            orderBy: { taskId: 'asc' },
        });
        return standards;
    } catch (error) {
        console.error('Database Error:', error);
        throw new Error('Failed to fetch standards.');
    }
}
