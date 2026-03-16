import { prisma } from '@/app/lib/prisma';
import { auth } from '@/auth';

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'TOGGLE';
export type EntityType = 'AREA' | 'STANDARD' | 'AUDIT' | 'APPROVAL';

export async function createAuditLog(
    action: AuditAction,
    entityType: EntityType,
    entityId: string,
    entityName: string,
    details?: string
) {
    try {
        const session = await auth();
        const user = session?.user as any;

        if (!user) {
            console.warn('Audit Log: No authenticated user found for action', action);
            return;
        }

        await prisma.auditLog.create({
            data: {
                action,
                entityType,
                entityId,
                entityName,
                userId: user.id || 'unknown',
                userName: user.name || 'Unknown',
                userRole: user.role || 'UNKNOWN',
                details,
            },
        });
    } catch (error) {
        // Fail silently to not block the main action, but log error
        console.error('Failed to create audit log:', error);
    }
}
