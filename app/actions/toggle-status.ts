'use server';

import { prisma } from '@/app/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';

import { createAuditLog } from '@/app/lib/audit';

export async function toggleAreaStatus(id: string, currentStatus: boolean) {
    const session = await auth();
    const role = (session?.user as any)?.role;

    if (role !== 'QA' && role !== 'ADMIN' && role !== 'DCC' && role !== 'MANAGER') {
        throw new Error("Unauthorized");
    }

    // Fetch name for log
    const area = await prisma.cleaningArea.findUnique({ where: { id }, select: { name: true } });

    await prisma.cleaningArea.update({
        where: { id },
        data: { isActive: !currentStatus }
    });

    await createAuditLog('TOGGLE', 'AREA', id, area?.name || 'Unknown', `Changed status to ${!currentStatus ? 'Active' : 'Inactive'}`);

    revalidatePath('/admin/standards');
    revalidatePath('/mobile'); // Updating staff view
    revalidatePath('/mobile'); // Updating mobile view
}

export async function toggleStandardStatus(id: string, currentStatus: boolean) {
    const session = await auth();
    const role = (session?.user as any)?.role;

    if (role !== 'QA' && role !== 'ADMIN' && role !== 'DCC' && role !== 'MANAGER') {
        throw new Error("Unauthorized");
    }

    // Fetch details for log
    const std = await prisma.standard.findUnique({ where: { id }, select: { locationName: true } });

    await prisma.standard.update({
        where: { id },
        data: { isActive: !currentStatus }
    });

    await createAuditLog('TOGGLE', 'STANDARD', id, std?.locationName || 'Unknown', `Changed status to ${!currentStatus ? 'Active' : 'Inactive'}`);

    // Revalidate paths where standards are shown
    revalidatePath('/admin/areas/[id]', 'page');
    revalidatePath('/mobile');
    revalidatePath('/mobile');
}
