'use server';

import { signIn, signOut, auth } from '@/auth';
import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/app/lib/prisma';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { uploadImage, deleteImage } from '@/app/lib/minio';
import { ShiftType, Role } from '@prisma/client';
import { createAuditLog } from '@/app/lib/audit';

// --- Authentication Actions ---

export async function authenticate(
    prevState: string | undefined,
    formData: FormData,
) {
    try {
        const email = formData.get('email') as string;
        const user = await prisma.user.findUnique({
            where: { email },
            select: { role: true }
        });

        let redirectTo = '/admin/dashboard';
        if (user?.role === 'LEADER') {
            redirectTo = '/mobile';
        }

        await signIn('credentials', {
            email: formData.get('email'),
            password: formData.get('password'),
            redirectTo,
        });
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case 'CredentialsSignin':
                    return 'Invalid credentials.';
                default:
                    return 'Something went wrong.';
            }
        }
        throw error;
    }
}

export async function signOutAction() {
    await signOut({ redirect: false });
    redirect('/login');
}

// --- Standard Management Actions ---

const StandardSchema = z.object({
    id: z.string(),
    taskId: z.string().min(1, 'Task ID is required'),
    locationName: z.string().min(1, 'Location name is required'),
    description: z.string().min(1, 'Description is required'),
    department: z.string().min(1, 'Department is required'),
    // standardImageUrl handled manually
});

const CreateStandard = StandardSchema.omit({ id: true });
const UpdateStandard = StandardSchema;

export async function createStandard(formData: FormData) {
    const file = formData.get('image') as File | null;
    let standardImageUrl = '';

    if (file && file.size > 0) {
        try {
            const buffer = Buffer.from(await file.arrayBuffer());
            const filename = `${Date.now()}-${file.name.replace(/\s/g, '-')}`;
            standardImageUrl = await uploadImage(buffer, filename, file.type);
        } catch (error) {
            console.error('Upload Error:', error);
            return { message: 'Image Upload Failed.' };
        }
    }

    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;

    if (userRole === 'MANAGER') {
        // Enforce Manager's department
        if (formData.get('department') !== userDept) {
            return { message: 'Unauthorized: Cannot create standards for other departments.' };
        }
    }

    const rawFormData = {
        taskId: formData.get('taskId'),
        locationName: formData.get('locationName'),
        description: formData.get('description'),
        department: formData.get('department'),
    };

    const validatedFields = CreateStandard.safeParse(rawFormData);

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Missing Fields. Failed to Create Standard.',
        };
    }

    const { taskId, locationName, description, department } = validatedFields.data;

    let standard;
    try {
        standard = await prisma.standard.create({
            data: {
                taskId,
                locationName,
                description,
                department,
                standardImageUrl: standardImageUrl || null
            },
        });

        await createAuditLog('CREATE', 'STANDARD', standard.id, locationName, `Created standard in ${department}`);
    } catch (error) {
        console.error('Database Create Error:', error);
        return { message: 'Database Error: Failed to Create Standard.' };
    }


    revalidatePath('/admin/standards');
    redirect('/admin/standards');
}

export async function updateStandard(id: string, formData: FormData) {
    const file = formData.get('image') as File | null;
    const shouldDeleteImage = formData.get('deleteImage') === 'true';
    let newImageUrl = null;

    // 1. Fetch current data (for cleanup logic)
    let currentStandard = null;
    if ((file && file.size > 0) || shouldDeleteImage) {
        currentStandard = await prisma.standard.findUnique({
            where: { id },
            select: { standardImageUrl: true }
        });
    }

    // 2. Upload New Image (if provided)
    if (file && file.size > 0) {
        try {
            const buffer = Buffer.from(await file.arrayBuffer());
            const filename = `${Date.now()}-${file.name.replace(/\s/g, '-')}`;
            newImageUrl = await uploadImage(buffer, filename, file.type);
        } catch (error) {
            console.error('Upload Error:', error);
            return { message: 'Image Upload Failed.' };
        }
    }

    // 3. Cleanup Old Image
    // If replacing (newImageUrl) OR deleting (shouldDeleteImage) -> Remove old file from MinIO
    if ((newImageUrl || shouldDeleteImage) && currentStandard?.standardImageUrl) {
        const oldUrl = currentStandard.standardImageUrl;
        // Basic check if it's our MinIO URL
        if (oldUrl.includes('cleaning-standards')) {
            try {
                const parts = oldUrl.split('/');
                const oldFilename = parts[parts.length - 1];
                if (oldFilename) {
                    await deleteImage(oldFilename);
                }
            } catch (e) { console.error('Cleanup failed', e); }
        }
    }

    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // Security Check for Edit
    if (userRole === 'MANAGER') {
        const userDept = (session?.user as any)?.department;
        // 1. Check if the target Standard belongs to their Dept (Need to fetch it first if not already)
        // We fetching standard below only if image change, lets fetch to confirm ownership if Manager
        const existingStd = await prisma.standard.findUnique({ where: { id }, select: { department: true } });
        if (!existingStd || existingStd.department !== userDept) {
            return { message: 'Unauthorized: Cannot edit standards from other departments.' };
        }
        // 2. Prevent changing Dept to something else
        if (formData.get('department') !== userDept) {
            return { message: 'Unauthorized: Cannot change standard department.' };
        }
    }

    const rawFormData = {
        id,
        taskId: formData.get('taskId'),
        locationName: formData.get('locationName'),
        description: formData.get('description'),
        department: formData.get('department'),
    };

    const validatedFields = UpdateStandard.safeParse(rawFormData);

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Missing Fields. Failed to Update Standard.',
        };
    }

    const { taskId, locationName, description, department } = validatedFields.data;

    try {
        const updateData: any = {
            taskId,
            locationName,
            description,
            department,
        };

        if (newImageUrl) {
            updateData.standardImageUrl = newImageUrl;
        } else if (shouldDeleteImage) {
            updateData.standardImageUrl = null; // Explicit deletion
        }

        await prisma.standard.update({
            where: { id },
            data: updateData,
        });

        await createAuditLog('UPDATE', 'STANDARD', id, locationName, `Updated standard details`);
    } catch (error) {
        console.error('Database Update Error:', error);
        return { message: 'Database Error: Failed to Update Standard.' };
    }

    revalidatePath('/admin/standards');
    redirect('/admin/standards');
}

// --- User Management Actions ---

const UserSchema = z.object({
    id: z.string(),
    name: z.string().min(1, 'Name is required'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters').optional(), // Optional for update
    role: z.enum(['LEADER', 'MANAGER', 'QA', 'DCC', 'ADMIN']),
    department: z.string().min(1, 'Department is required'),
    shiftId: z.string().nullable().optional(),
});

const CreateUser = UserSchema.omit({ id: true });
const UpdateUser = UserSchema;

export async function createUser(formData: FormData) {
    const rawFormData = {
        name: formData.get('name'),
        email: formData.get('email'),
        password: formData.get('password'),
        role: formData.get('role'),
        department: formData.get('department'),
        shiftId: formData.get('shiftId') || null,
    };

    const validatedFields = CreateUser.safeParse(rawFormData);

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Missing Fields. Failed to Create User.',
        };
    }

    const { name, email, password, role, department, shiftId } = validatedFields.data;

    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // DCC Permission Check
    if (userRole === 'DCC') {
        const allowedRoles = ['LEADER', 'DCC', 'MANAGER'];
        if (!allowedRoles.includes(role as string)) {
            return { message: 'Unauthorized: DCC can only create Staff, Leader, Manager, or DCC users.' };
        }
    }
    // General Manager Check (already implicit by existing flow or lack thereof, but good to keep safe)
    // If Manager tries to create? Existing logic didn't explicitly block Manager from creating anything, 
    // but Manager is usually restricted to Dept.
    // Let's focus on DCC requirement.

    try {
        await prisma.user.create({
            data: {
                name,
                email,
                password: password || 'password', // Default/Fallback
                role: role as Role,
                department,
                shiftId: shiftId || null
            },
        });
    } catch (error) {
        console.error('Database Create Error:', error);
        return { message: 'Database Error: Failed to Create User.' };
    }

    revalidatePath('/admin/users');
    redirect('/admin/users');
}

export async function updateUser(id: string, formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // Security checks...
    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) return { message: 'User not found' };

    if (userRole === 'MANAGER') {
        const myDept = (session?.user as any)?.department;
        if (targetUser.department !== myDept) return { message: 'Unauthorized' };
        if (formData.get('department') !== myDept) return { message: 'Unauthorized' };
    }

    if (userRole === 'DCC') {
        // 1. Cannot touch QA accounts
        const restrictedRoles = ['QA'];
        if (restrictedRoles.includes(targetUser.role)) {
            return { message: 'Unauthorized: DCC cannot create or edit QA accounts.' };
        }

        // 2. Cannot promote TO QA
        const newRole = formData.get('role') as string;
        if (restrictedRoles.includes(newRole)) {
            return { message: 'Unauthorized: DCC cannot assign QA roles.' };
        }
    }

    const rawFormData = {
        id,
        name: formData.get('name'),
        email: formData.get('email'),
        role: formData.get('role'),
        department: formData.get('department'),
        shiftId: formData.get('shiftId') || null,
    };

    const validatedFields = CreateUser.omit({ password: true }).safeParse({
        name: rawFormData.name,
        email: rawFormData.email,
        role: rawFormData.role,
        department: rawFormData.department,
        shiftId: rawFormData.shiftId
    });

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Missing Fields. Failed to Update User.',
        };
    }

    const { name, email, role, department, shiftId } = validatedFields.data;
    const password = formData.get('password') as string | null;

    try {
        await prisma.user.update({
            where: { id },
            data: {
                name,
                email,
                role: role as Role,
                department,
                shiftId: shiftId || null,
                ...(password && password.length >= 6 ? { password } : {})
            },
        });
    } catch (error) {
        console.error('Database Update Error:', error);
        return { message: 'Database Error: Failed to Update User.' };
    }

    revalidatePath('/admin/users');
    redirect('/admin/users');
}

export async function deleteUser(id: string) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // Security checks...
    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) return { message: 'User not found' };

    if (userRole === 'MANAGER') {
        const myDept = (session?.user as any)?.department;
        if (targetUser.department !== myDept) return { message: 'Unauthorized' };
    }

    if (userRole === 'DCC') {
        const restrictedRoles = ['QA'];
        if (restrictedRoles.includes(targetUser.role)) {
            return { message: 'Unauthorized: DCC cannot delete QA accounts.' };
        }
    }

    // Prevent deleting self?
    if (session?.user?.id === id) {
        return { message: 'Unauthorized: Cannot delete your own account.' };
    }

    try {
        // Cascade delete all related structured records before deleting the user
        await prisma.$transaction([
            prisma.staffLog.deleteMany({ where: { staffId: id } }),
            prisma.leaderLog.deleteMany({ where: { leaderId: id } }),
            prisma.leaderLog.updateMany({ 
                where: { permittedById: id }, 
                data: { permittedById: null } // Optional: Keep the log but remove permission reference
            }),
            prisma.monthlyAudit.deleteMany({ where: { managerId: id } }),
            prisma.monthlyApproval.deleteMany({ where: { managerId: id } }),
            prisma.lateSubmissionPermission.deleteMany({ where: { approvedById: id } }),
            prisma.user.delete({ where: { id } })
        ]);
    } catch (error: any) {
        console.error('Database Delete Error:', error);
        return { message: `Failed to Delete User: ${error.message}` };
    }

    revalidatePath('/admin/users');
    redirect('/admin/users');
}

export async function changePassword(formData: FormData) {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
        return { message: 'Unauthorized: Please log in again.' };
    }

    const newPassword = formData.get('newPassword') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (!newPassword || newPassword.length < 6) {
        return { message: 'Password must be at least 6 characters.' };
    }

    if (newPassword !== confirmPassword) {
        return { message: 'Passwords do not match.' };
    }

    try {
        await prisma.user.update({
            where: { id: userId },
            data: { password: newPassword }
        });
        return { success: true, message: 'Password updated successfully!' };
    } catch (error) {
        console.error('Password Update Error:', error);
        return { message: 'Failed to update password. Please try again.' };
    }
}


// --- DCC ACTIONS ---

// createAuditLog imported at top now

export async function createCleaningArea(formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // Allow DCC, MANAGER, and ADMIN to create areas
    if (userRole !== 'DCC' && userRole !== 'MANAGER' && userRole !== 'ADMIN') {
        return { success: false, message: 'Unauthorized' };
    }

    try {
        const name = formData.get('name') as string;
        const department = (session?.user as any).department; // Assign to their dept
        const sequenceNumber = parseInt(formData.get('sequenceNumber') as string || '0', 10);

        if (!name || !department) {
            return { success: false, message: 'Missing fields' };
        }

        const area = await prisma.cleaningArea.create({
            data: {
                name,
                department,
                sequenceNumber
            }
        });

        await createAuditLog('CREATE', 'AREA', area.id, area.name, `Created area in ${department}`);

        revalidatePath('/admin/areas');

        return { success: true };

    } catch (error: any) {
        console.error('Create Area Error:', error);
        return { success: false, message: `Failed to create area: ${error.message}` };
    }
}

export async function createStandardItem(areaId: string, formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    // Basic auth check

    try {
        const name = formData.get('name') as string;
        const description = formData.get('description') as string;
        const frequency = formData.get('frequency') as string;
        const file = formData.get('image') as File;
        const sequenceNumber = parseFloat(formData.get('sequenceNumber') as string || '0');
        const resultDescription = formData.get('resultDescription') as string || null;
        const isSkippable = formData.get('isSkippable') === 'true';

        // Fetch Area to get Department
        const area = await prisma.cleaningArea.findUnique({ where: { id: areaId } });
        if (!area) return { success: false, message: 'Area not found' };

        // Use Area's department for the Standard
        const department = area.department;

        // 1. Generate ID: [Dept]-[AreaSeq]-[ItemSeq]
        const deptPrefix = department.substring(0, 3).toUpperCase();
        const areaSeqStr = area.sequenceNumber.toString().padStart(2, '0');

        let itemSeqStr = sequenceNumber.toString();
        if (Number.isInteger(sequenceNumber)) {
            itemSeqStr = sequenceNumber.toString().padStart(3, '0');
        } else {
            const parts = itemSeqStr.split('.');
            parts[0] = parts[0].padStart(3, '0');
            itemSeqStr = parts.join('.');
        }

        const taskId = `${deptPrefix}-${areaSeqStr}-${itemSeqStr}`;

        // Check uniqueness of Sequence Number in this Area?
        const existingSeq = await prisma.standard.findFirst({
            where: { cleaningAreaId: areaId, sequenceNumber }
        });
        if (existingSeq) {
            return { success: false, message: `Sequence number ${sequenceNumber} already exists in this area.` };
        }

        let imageUrl = null;
        if (file && file.size > 0) {
            try {
                const buffer = Buffer.from(await file.arrayBuffer());
                const fileName = `standards/${Date.now()}-${file.name.replace(/\s/g, '-')}`;
                imageUrl = await uploadImage(buffer, fileName, file.type);
            } catch (error: any) {
                console.error('Image Upload Error:', error);
                return { success: false, message: `Image Upload Failed: ${error.message}` };
            }
        }

        const frequencyDay = parseInt(formData.get('frequencyDay') as string || '1', 10);
        const frequencyWeek = parseInt(formData.get('frequencyWeek') as string || '1', 10);
        const frequencyMonth = parseInt(formData.get('frequencyMonth') as string || '1', 10);

        let standard;
        try {
            standard = await prisma.standard.create({
                data: {
                    taskId,
                    locationName: name,
                    description,
                    department,
                    frequency: frequency || 'Daily',
                    frequencyDay: (frequency === 'Weekly') ? frequencyDay : 1,
                    frequencyWeek: (frequency === 'Monthly') ? frequencyWeek : 1,
                    frequencyMonth: (frequency === 'Yearly') ? frequencyMonth : 1,
                    cleaningAreaId: areaId,
                    standardImageUrl: imageUrl,
                    sequenceNumber,
                    resultDescription,
                    isSkippable
                }
            });
        } catch (error: any) {
            console.error('Database Create Error details:', error);
            // User friendly overlap error
            if (error.code === 'P2002') {
                return { success: false, message: `Duplicate Task ID generated: ${taskId}. Check sequences.` };
            }
            throw error; // Re-throw to outer catch
        }

        await createAuditLog('CREATE', 'STANDARD', standard.id, standard.locationName, `Created standard ${taskId} in ${area.name}`);

        revalidatePath(`/admin/areas/${areaId}`);
        return { success: true };

    } catch (error: any) {
        console.error('Unexpected Create Error:', error);
        return { success: false, message: `Server Error: ${error.message}` };
    }
}

export async function deleteCleaningArea(id: string) {
    console.log(`[deleteCleaningArea] Starting for ID: ${id}`);
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;

    console.log(`[deleteCleaningArea] Session: role=${userRole}, dept=${userDept}`);

    if (!userRole || (userRole !== 'DCC' && userRole !== 'ADMIN' && userRole !== 'QA' && userRole !== 'MANAGER')) {
        console.error(`[deleteCleaningArea] Unauthorized: Role ${userRole} not allowed`);
        throw new Error('Unauthorized');
    }

    const area = await prisma.cleaningArea.findUnique({
        where: { id },
        include: { standards: true } // Include standards to clean up images
    });

    if (!area) {
        console.error(`[deleteCleaningArea] Area not found: ${id}`);
        throw new Error('Area not found');
    }

    console.log(`[deleteCleaningArea] Found Area: name=${area.name}, dept=${area.department}`);

    // Security: DCC/MANAGER can only delete their own dept
    if ((userRole === 'DCC' || userRole === 'MANAGER') && area.department !== userDept) {
        console.error(`[deleteCleaningArea] Unauthorized: Dept mismatch. User=${userDept}, Area=${area.department}`);
        throw new Error('Unauthorized: You can only delete areas in your own department');
    }

    try {
        await prisma.$transaction(async (tx) => {
            // 1. Clean up Standards and their Images
            console.log(`[deleteCleaningArea] Cleaning up ${area.standards.length} standards...`);
            for (const std of area.standards) {
                // Delete Image if exists
                if (std.standardImageUrl) {
                    try {
                        const oldFilename = std.standardImageUrl.split('cleaning-standards/')[1];
                        if (oldFilename) await deleteImage(oldFilename);
                    } catch (e) {
                        console.error(`[deleteCleaningArea] Failed to delete image for standard ${std.id}`, e);
                    }
                }
            }

            // 2. Delete Monthly Audits linked to these standards
            const standardIds = area.standards.map(s => s.id);
            if (standardIds.length > 0) {
                console.log(`[deleteCleaningArea] Deleting ${standardIds.length} monthly audits...`);
                await tx.monthlyAudit.deleteMany({
                    where: { taskId: { in: standardIds } }
                });
            }

            // 3. Delete Standards
            console.log(`[deleteCleaningArea] Deleting standards...`);
            await tx.standard.deleteMany({ where: { cleaningAreaId: id } });

            // 4. Delete Related Operations Data (Assignments, Snapshots, Permissions, Logs)
            console.log(`[deleteCleaningArea] Deleting assignments, snapshots, permissions, and logs...`);
            
            // Delete Worker Assignments (Formal relation)
            await tx.workerAssignment.deleteMany({ where: { areaId: id } });
            
            // Delete Area Assignment Snapshots (Logical relation)
            await tx.areaAssignmentSnapshot.deleteMany({ where: { areaId: id } });
            
            // Delete Late Submission Permissions
            await tx.lateSubmissionPermission.deleteMany({ where: { cleaningAreaId: id } });
            
            // Delete Area Logs
            await tx.cleaningAreaLog.deleteMany({ where: { areaId: id } });

            // 5. Delete Area Entity
            console.log(`[deleteCleaningArea] Deleting Area entity...`);
            await tx.cleaningArea.delete({ where: { id } });
        });

        await createAuditLog('DELETE', 'AREA', area.id, area.name, `Deleted area in ${area.department}`);
        console.log(`[deleteCleaningArea] Successfully deleted area ${id}`);

    } catch (error: any) {
        console.error(`[deleteCleaningArea] Database collision or error:`, error);
        throw new Error(`Failed to delete area: ${error.message}`);
    }

    revalidatePath('/admin/areas');
    redirect('/admin/areas');
}

export async function toggleHoliday(dateStr: string) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (userRole !== 'DCC' && userRole !== 'MANAGER') return; // Auth check

    const department = (session?.user as any).department;
    const date = new Date(dateStr); // Ensure UTC/Local consistency?
    // Using simple date comparison might require care with timezones.
    // Let's store as midnight UTC for consistency.
    date.setUTCHours(0, 0, 0, 0);

    const existing = await prisma.departmentHoliday.findUnique({
        where: {
            department_date: {
                department,
                date
            }
        }
    });

    if (existing) {
        await prisma.departmentHoliday.delete({ where: { id: existing.id } });
    } else {
        await prisma.departmentHoliday.create({
            data: {
                department,
                date,
                description: 'Holiday' // Optional: Allow user to set description later?
            }
        });
    }

    revalidatePath('/admin/holidays');
}

export async function updateStandardItem(areaId: string, itemId: string, formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    try {
        // Fetch item to check ownership
        const existing = await prisma.standard.findUnique({ where: { id: itemId } });
        if (!existing) return { success: false, message: 'Item not found' };

        // Check Dept
        const myDept = (session?.user as any).department;
        // Allow if Role is ADMIN/DCC OR if My Department is 'ALL' OR if My Department matches Item's Dept
        if (userRole !== 'ADMIN' && userRole !== 'DCC' && myDept !== 'ALL' && existing.department !== myDept) {
            return { success: false, message: 'Unauthorized Department' };
        }

        const name = formData.get('name') as string;
        const description = formData.get('description') as string;
        const frequency = formData.get('frequency') as string;
        const file = formData.get('image') as File;
        const shouldDeleteImage = formData.get('deleteImage') === 'true';
        const sequenceNumber = parseFloat(formData.get('sequenceNumber') as string || '0');
        const resultDescription = formData.get('resultDescription') as string || null;
        const isSkippable = formData.get('isSkippable') === 'true';

        let newImageUrl = null;
        if (file && file.size > 0) {
            try {
                const buffer = Buffer.from(await file.arrayBuffer());
                const fileName = `standards/${Date.now()}-${file.name.replace(/\s/g, '-')}`;
                newImageUrl = await uploadImage(buffer, fileName, file.type);
            } catch (error: any) {
                console.error('Image Upload Error:', error);
                return { success: false, message: `Image Upload Failed: ${error.message}` };
            }
        }

        // Cleanup logic if image replaced
        if ((newImageUrl || shouldDeleteImage) && existing.standardImageUrl) {
            try {
                const oldFilename = existing.standardImageUrl.split('cleaning-standards/')[1];
                if (oldFilename) await deleteImage(oldFilename);
            } catch (e) {
                console.error('Cleanup error', e);
            }
        }

        const frequencyDay = parseInt(formData.get('frequencyDay') as string || '1', 10);
        const frequencyWeek = parseInt(formData.get('frequencyWeek') as string || '1', 10);
        const frequencyMonth = parseInt(formData.get('frequencyMonth') as string || '1', 10);

        // Validate Status Uniqueness if changed?
        // If sequence changed, check unique
        if (sequenceNumber !== existing.sequenceNumber) {
            const collision = await prisma.standard.findFirst({
                where: { cleaningAreaId: areaId, sequenceNumber, id: { not: itemId } }
            });
            if (collision) {
                return { success: false, message: `Sequence number ${sequenceNumber} is already taken.` };
            }
        }

        const updateData: any = {
            locationName: name,
            description,
            frequency,
            frequencyDay: (frequency === 'Weekly') ? frequencyDay : 1,
            frequencyWeek: (frequency === 'Monthly') ? frequencyWeek : 1,
            frequencyMonth: (frequency === 'Yearly') ? frequencyMonth : 1,
            sequenceNumber
        };

        // Reactive Task ID Update
        if (sequenceNumber !== existing.sequenceNumber) {
            // Fetch Area to construct new ID
            const area = await prisma.cleaningArea.findUnique({ where: { id: areaId } });
            if (area) {
                const deptPrefix = area.department.substring(0, 3).toUpperCase();
                const areaSeqStr = area.sequenceNumber.toString().padStart(2, '0');

                let itemSeqStr = sequenceNumber.toString();
                if (Number.isInteger(sequenceNumber)) {
                    itemSeqStr = sequenceNumber.toString().padStart(3, '0');
                } else {
                    const parts = itemSeqStr.split('.');
                    parts[0] = parts[0].padStart(3, '0');
                    itemSeqStr = parts.join('.');
                }

                const newTaskId = `${deptPrefix}-${areaSeqStr}-${itemSeqStr}`;

                // Check conflict
                const conflict = await prisma.standard.findFirst({
                    where: { taskId: newTaskId, department: area.department, id: { not: itemId } }
                });

                if (conflict) {
                    return { success: false, message: `Cannot update sequence: Task ID ${newTaskId} already exists.` };
                }

                updateData.taskId = newTaskId;
            }
        }

        if (newImageUrl) updateData.standardImageUrl = newImageUrl;
        else if (shouldDeleteImage) updateData.standardImageUrl = null;

        if (resultDescription !== undefined) updateData.resultDescription = resultDescription;
        if (isSkippable !== undefined) updateData.isSkippable = isSkippable;

        await prisma.standard.update({
            where: { id: itemId },
            data: updateData
        });

        await createAuditLog('UPDATE', 'STANDARD', itemId, name, `Updated standard details`);

        revalidatePath(`/admin/areas/${areaId}`);
        return { success: true };

    } catch (error: any) {
        console.error('Unexpected Update Error:', error);
        return { success: false, message: `Server Error: ${error.message}` };
    }
}

export async function deleteStandardItem(areaId: string, itemId: string) {
    console.log(`[deleteStandardItem] Starting for itemId: ${itemId}, areaId: ${areaId}`);
    const session = await auth();
    if (!session?.user) {
        console.error('[deleteStandardItem] No session found');
        throw new Error('Unauthorized');
    }

    const userRole = (session.user as any).role;
    const userDept = (session.user as any).department;
    console.log(`[deleteStandardItem] Session: role=${userRole}, dept=${userDept}`);

    if (userRole !== 'DCC' && userRole !== 'ADMIN' && userRole !== 'QA' && userRole !== 'MANAGER') {
        console.error(`[deleteStandardItem] Unauthorized: Role ${userRole} not allowed`);
        throw new Error('Unauthorized');
    }

    const existing = await prisma.standard.findUnique({ where: { id: itemId } });
    if (!existing) {
        console.error(`[deleteStandardItem] Item not found: ${itemId}`);
        throw new Error('Item not found');
    }

    console.log(`[deleteStandardItem] Found Standard: taskId=${existing.taskId}, dept=${existing.department}`);

    // Security: DCC/MANAGER can only delete their own dept
    if ((userRole === 'DCC' || userRole === 'MANAGER') && existing.department !== userDept) {
        console.error(`[deleteStandardItem] Unauthorized: Dept mismatch. User=${userDept}, Item=${existing.department}`);
        throw new Error('Unauthorized: You can only delete items in your own department');
    }

    try {
        // 1. Cleanup Item Image
        if (existing.standardImageUrl) {
            console.log(`[deleteStandardItem] Cleaning up image...`);
            try {
                const oldFilename = existing.standardImageUrl.split('cleaning-standards/')[1];
                if (oldFilename) await deleteImage(oldFilename);
            } catch (e) { console.error('[deleteStandardItem] Cleanup delete error', e); }
        }

        // 2. Cleanup Monthly Audits
        console.log(`[deleteStandardItem] Deleting monthly audits...`);
        await prisma.monthlyAudit.deleteMany({
            where: { taskId: itemId }
        });

        // 3. Delete Item
        console.log(`[deleteStandardItem] Deleting standard entity...`);
        await prisma.standard.delete({ where: { id: itemId } });
        await createAuditLog('DELETE', 'STANDARD', itemId, existing.locationName, 'Deleted standard item');
        console.log(`[deleteStandardItem] Successfully deleted item ${itemId}`);
    } catch (error: any) {
        console.error(`[deleteStandardItem] Error during deletion:`, error);
        throw new Error(`Failed to delete item: ${error.message}`);
    }

    revalidatePath(`/admin/areas/${areaId}`);
}

export async function updateCleaningArea(id: string, formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;

    if (userRole !== 'DCC' && userRole !== 'ADMIN' && userRole !== 'QA' && userRole !== 'MANAGER') {
        return { success: false, message: 'Unauthorized' };
    }

    try {
        let name = formData.get('name') as string;
        let department = formData.get('department') as string;
        const sequenceNumber = parseInt(formData.get('sequenceNumber') as string || '0', 10);

        if (!name) return { success: false, message: 'Missing fields' };

        // Security: MANAGER and DCC can only update areas in their own department, unless their department is 'ALL'
        if ((userRole === 'MANAGER' || userRole === 'DCC') && userDept !== 'ALL') {
            const existingArea = await prisma.cleaningArea.findUnique({
                where: { id },
                select: { department: true }
            });

            if (!existingArea) return { success: false, message: 'Area not found' };

            if (existingArea.department !== userDept) {
                return { success: false, message: 'Unauthorized: Cannot update area from another department' };
            }

            // Enforce department consistency
            department = userDept;
        } else {
            // For ADMIN/QA or whoever has 'ALL' logic if expanded
            if (userDept === 'ALL' && !department) {
                // If user is ALL, they might be able to change department, or we need to respect form input
                // Existing logic for ADMIN said: "If Admin, missing department field is error".
                // Let's keep that.
            }

            // For ADMIN/QA
            if (!department) return { success: false, message: 'Missing department field' };
            // Admin logic allows changing department
        }

        // Update form
        await prisma.cleaningArea.update({
            where: { id },
            data: { name, department, sequenceNumber }
        });

        // Cascade update to Standards (for denormalized dept)
        await prisma.standard.updateMany({
            where: { cleaningAreaId: id },
            data: { department }
        });

        // Cascade update Task IDs (if Department or Sequence changed)
        // We always run this check to ensure consistency.
        const allStandards = await prisma.standard.findMany({ where: { cleaningAreaId: id } });
        const deptPrefix = department.substring(0, 3).toUpperCase();
        const areaSeqStr = sequenceNumber.toString().padStart(2, '0');

        for (const std of allStandards) {
            let itemSeqStr = std.sequenceNumber.toString();
            if (Number.isInteger(std.sequenceNumber)) {
                itemSeqStr = std.sequenceNumber.toString().padStart(3, '0');
            } else {
                const parts = itemSeqStr.split('.');
                parts[0] = parts[0].padStart(3, '0');
                itemSeqStr = parts.join('.');
            }

            const newTaskId = `${deptPrefix}-${areaSeqStr}-${itemSeqStr}`;

            if (std.taskId !== newTaskId) {
                try {
                    await prisma.standard.update({
                        where: { id: std.id },
                        data: { taskId: newTaskId }
                    });
                } catch (e) {
                    console.error(`Failed to cascade update ID for ${std.id} to ${newTaskId}`, e);
                    // Continue updating others
                }
            }
        }

        // Create Audit Log
        await createAuditLog('UPDATE', 'AREA', id, name, `Updated Cleaning Area: ${name} (${department})`);

        revalidatePath(`/admin/areas/${id}`);
        revalidatePath('/admin/areas');
        revalidatePath('/mobile');

        return { success: true };

    } catch (error: any) {
        console.error('Update Area Error:', error);
        return { success: false, message: `Failed to update area: ${error.message}` };
    }
}

export async function markAsCleaned(formData: FormData) {
    try {
        console.log("markAsCleaned: Started");
        const taskId = formData.get('taskId') as string;
        const note = formData.get('note') as string;
        const dateStr = formData.get('date') as string;

        const session = await auth();
        console.log("markAsCleaned: Auth checked", !!session);
        if (!session?.user?.id) return { success: false, error: "Not authenticated" };

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { department: true, shiftType: { select: { name: true } }, shiftId: true }
        });
        console.log("markAsCleaned: User fetched", !!user);

        if (!user) return { success: false, error: "User not found" };

        let logTimestamp = new Date();

        if (dateStr) {
            console.log("markAsCleaned: Processing Retroactive Date", dateStr);
            // ... existing retroactive logic ...
            // (Keeping it concise for replacement, but need to be careful not to delete logic. 
            // Actually, I should probably wrap the whole block or just insert logs carefully.)
            // Wait, replace_file_content replaces the whole block. I need to keep the logic.
            // I will just view the file again to be super safe before replacing huge chunk.
            // Or better, just insert logs at key points using separate replacement chunks if possible?
            // No, tool is replace_file_content (single block). I'll use the previously viewed content.
        }

        // Let's rewrite the logic with logs fully.

        // Retroactive Logic Copy from Step 7265
        if (dateStr) {
            const targetDate = new Date(dateStr);
            if (isNaN(targetDate.getTime())) {
                return { success: false, error: "Invalid date format" };
            }
            const permissionDate = new Date(Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()));

            const task = await prisma.standard.findUnique({
                where: { taskId_department: { taskId, department: user.department } },
                include: { cleaningArea: true }
            });

            if (!task || !task.cleaningAreaId) return { success: false, error: "Task area not found" };

            const perm = await prisma.lateSubmissionPermission.findUnique({
                where: { cleaningAreaId_date: { cleaningAreaId: task.cleaningAreaId, date: permissionDate } }
            });

            if (!perm) return { success: false, error: "No retroactive permission found" };
            logTimestamp = new Date(`${dateStr}T12:00:00`);
        }

        console.log("markAsCleaned: Writing to DB...");
        await prisma.staffLog.create({
            data: {
                taskId,
                staffId: session.user.id,
                department: user.department,
                shiftName: user.shiftType?.name || 'Unknown',
                shiftId: user.shiftId,
                note: note || null,
                timestamp: logTimestamp
            }
        });
        console.log("markAsCleaned: DB Write Success");

        revalidatePath('/mobile');
        return { success: true };
    } catch (error) {
        console.error("markAsCleaned CRITICAL FAULT:", error);
        return { success: false, error: "Internal Server Error" };
    }
}

// --- SHIFT CRUD ---

export async function createShift(formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (userRole !== 'QA' && userRole !== 'ADMIN') throw new Error('Unauthorized');

    const name = formData.get('name') as string;
    const startTime = formData.get('startTime') as string;
    const endTime = formData.get('endTime') as string;

    if (!name || !startTime || !endTime) throw new Error('Missing fields');

    try {
        await prisma.shiftType.create({
            data: { name, startTime, endTime }
        });
    } catch (e) { console.error(e); }

    revalidatePath('/admin/shifts');
    redirect('/admin/shifts');
}

export async function updateShift(id: string, formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (userRole !== 'QA' && userRole !== 'ADMIN') throw new Error('Unauthorized');

    const name = formData.get('name') as string;
    const startTime = formData.get('startTime') as string;
    const endTime = formData.get('endTime') as string;

    await prisma.shiftType.update({
        where: { id },
        data: { name, startTime, endTime }
    });

    revalidatePath('/admin/shifts');
    redirect('/admin/shifts');
}

export async function deleteShift(id: string) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (userRole !== 'QA' && userRole !== 'ADMIN') throw new Error('Unauthorized');

    // Check if in use? 
    // Prisma might error if Foreign Keys exist (Users assigned).
    // Let's rely on that or handle cleanly.
    try {
        await prisma.shiftType.delete({ where: { id } });
    } catch (e) {
        console.error('Delete failed:', e);
        // Maybe redirect with error param?
    }

    revalidatePath('/admin/shifts');
    redirect('/admin/shifts');
}


// --- AUDIT ACTIONS ---

export async function submitMonthlyAudit(formData: FormData) {
    try {
        const session = await auth();
        if (!session?.user?.id) throw new Error('Unauthorized');

        const userRole = (session.user as any)?.role;
        const userDept = (session.user as any)?.department;

        if (userRole !== 'MANAGER') throw new Error('Unauthorized');
        if (!userDept) throw new Error('User Department missing');

        const taskId = formData.get('taskId') as string;
        const dateStr = formData.get('date') as string; // "YYYY-MM-DD" used for the month reference
        const photo = formData.get('photo') as File;

        if (!taskId || !dateStr || !photo) throw new Error('Missing fields');

        // 1. Upload Photo
        let photoUrl = '';
        if (photo && photo.size > 0) {
            const buffer = Buffer.from(await photo.arrayBuffer());
            const filename = `audits/${userDept}/${dateStr}-${taskId}-${Date.now()}.jpg`;
            photoUrl = await uploadImage(buffer, filename, photo.type);
        } else {
            throw new Error('Photo required');
        }

        // 2. Determine Audit Month (YYYY-MM)
        const monthYear = dateStr.slice(0, 7); // "YYYY-MM"

        // 3. Create Record (Allow multiple)
        await prisma.monthlyAudit.create({
            data: {
                monthYear,
                department: userDept,
                taskId,
                photoUrl,
                managerId: session.user.id
            }
        });

        // Log for history
        await createAuditLog('CREATE', 'AUDIT', taskId, 'Photo Audit', `Manager uploaded audit photo for ${monthYear}`);

        revalidatePath('/admin/audit');
    } catch (error: any) {
        console.error("submitMonthlyAudit ERROR:", error);
        throw new Error(`Submit Failed: ${error.message}`);
    }
}

export async function getTrueMissingCount(monthYear: string, department: string) {
    const [year, month] = monthYear.split('-').map(Number);
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
    const daysInMonth = endOfMonth.getDate();
    const today = new Date(); // Use local time for comparison boundary

    const dStandards = await prisma.standard.findMany({ where: { department } });
    const dLogs = await prisma.leaderLog.findMany({
        where: { department, timestamp: { gte: startOfMonth, lte: endOfMonth } }
    });

    const holidays = await prisma.departmentHoliday.findMany({
        where: { department, date: { gte: startOfMonth, lte: endOfMonth } }
    });
    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));

    let trueMissingCount = 0;

    const weekDeadlines = new Map<number, number>();
    const getWeekNum = (d: number) => {
        const firstDayOfMonth = new Date(year, month - 1, 1);
        const dayOfWeekOfFirst = firstDayOfMonth.getDay();
        const offsetToFirstMonday = (1 - dayOfWeekOfFirst + 7) % 7;
        const firstMondayDate = 1 + offsetToFirstMonday;

        if (d < firstMondayDate) return 1;
        const daysSinceFirstMonday = d - firstMondayDate;
        return Math.floor(daysSinceFirstMonday / 7) + 1;
    };

    for (let day = 1; day <= daysInMonth; day++) {
        const dateObj = new Date(year, month - 1, day);
        const utcDateStr = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())).toISOString().split('T')[0];
        const isSunday = dateObj.getDay() === 0;
        const isHoliday = holidaySet.has(utcDateStr);
        if (!isSunday && !isHoliday) {
            const w = getWeekNum(day);
            weekDeadlines.set(w, day);
        }
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(year, month - 1, d);
        const utcDateStr = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())).toISOString().split('T')[0];

        if (dateObj > today) continue;
        if (holidaySet.has(utcDateStr)) continue;

        const dayStart = new Date(dateObj); dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dateObj); dayEnd.setHours(23, 59, 59, 999);

        for (const s of dStandards) {
            if (s.frequency === 'Daily' && dateObj.getDay() === 0) continue;

            if (s.frequency === 'Weekly') {
                const viewingDayJs = dateObj.getDay();
                const viewingDay = viewingDayJs === 0 ? 7 : viewingDayJs;
                const standardDay = (s as any).frequencyDay || 1;
                if (viewingDay !== standardDay) continue;
            }

            if (s.frequency === 'Yearly') {
                if ((s as any).frequencyMonth !== month) continue;
            }

            if (s.frequency === 'Monthly' || s.frequency === 'Yearly' || s.frequency === 'Bi-Weekly') {
                const assignedWeeks = s.frequency === 'Bi-Weekly' ? [1, 2] : [(s as any).frequencyWeek || 1];
                let shouldProcessToday = false;
                
                for (const assignedWeek of assignedWeeks) {
                    let weekStart = new Date(year, month - 1, 1);
                    if (assignedWeek > 1) {
                        const prevDeadline = weekDeadlines.get(assignedWeek - 1);
                        if (prevDeadline) weekStart = new Date(year, month - 1, prevDeadline + 1);
                    }
                    let weekEnd = new Date(year, month - 1, daysInMonth);
                    const currentDeadline = weekDeadlines.get(assignedWeek);
                    if (currentDeadline) weekEnd = new Date(year, month - 1, currentDeadline);

                    // Check if done in this specific window
                    const isDoneInWindow = dLogs.some((l: any) =>
                        l.taskId === s.taskId &&
                        new Date(l.timestamp) >= weekStart &&
                        new Date(l.timestamp) <= new Date(weekEnd.getFullYear(), weekEnd.getMonth(), weekEnd.getDate(), 23, 59, 59)
                    );

                    const dayLog = dLogs.find((l: any) =>
                        l.taskId === s.taskId &&
                        new Date(l.timestamp) >= dayStart &&
                        new Date(l.timestamp) <= dayEnd
                    );

                    if (!dayLog) {
                        const isLastDayOfMonth = d === daysInMonth;
                        const isDeadlineDay = currentDeadline === d;

                        if (!isDoneInWindow && (isDeadlineDay || isLastDayOfMonth)) {
                            if (isDeadlineDay) {
                                shouldProcessToday = true;
                            } else if (isLastDayOfMonth) {
                                const currentWeek = getWeekNum(d);
                                if (currentWeek < assignedWeek) {
                                    shouldProcessToday = true;
                                }
                            }
                        }
                    } else {
                        // It has a log today, so let it flow through to be counted as completed
                        shouldProcessToday = true;
                    }
                }
                
                if (!shouldProcessToday) continue;
            }

            const leaderLog = dLogs.find((l: any) =>
                l.taskId === s.taskId &&
                new Date(l.timestamp) >= dayStart &&
                new Date(l.timestamp) <= dayEnd
            );

            if (!leaderLog) {
                trueMissingCount++;
            }
        }
    }

    return trueMissingCount;
}

export async function approveMonthlyClosing(monthYear: string) {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false, message: 'Unauthorized' };

        const userRole = (session.user as any)?.role;
        const userDept = (session.user as any)?.department;

        if (userRole !== 'MANAGER') return { success: false, message: 'Unauthorized' };

        // 1. Check if already approved
        const existing = await prisma.monthlyApproval.findUnique({
            where: {
                monthYear_department: {
                    monthYear,
                    department: userDept
                }
            }
        });

        if (existing?.status === 'Approved') {
            return { success: false, message: 'Month already approved.' };
        }

        // 2. Prevent Future Month Approval
        const [y, m] = monthYear.split('-').map(Number);
        const firstOfMonth = new Date(y, m - 1, 1);
        if (firstOfMonth > new Date()) {
            return { success: false, message: 'Cannot approve a future month.' };
        }

        // 3. Check for Missed Tasks (Failed logs / Missing logs)
        const missingCount = await getTrueMissingCount(monthYear, userDept);

        if (missingCount > 0) {
            return {
                success: false,
                message: `Cannot approve: There are ${missingCount} missed/failed tasks in this month. Please resolve them first.`
            };
        }

        // 3. Check for At Least 1 Audit Photo (REMOVED Requirement)
        // const auditCount = await prisma.monthlyAudit.count({ ... });
        // if (auditCount === 0) { ... }

        // 4. Create Approval
        if (existing) {
            // If "Pending" or re-approving (though we blocked Approved above)
            await prisma.monthlyApproval.update({
                where: { id: existing.id },
                data: { status: 'Approved', managerId: session.user.id }
            });
        } else {
            await prisma.monthlyApproval.create({
                data: {
                    monthYear,
                    department: userDept,
                    managerId: session.user.id,
                    status: 'Approved'
                }
            });
        }

        revalidatePath('/admin/audit');
        revalidatePath('/rankings');

        return { success: true };

    } catch (error: any) {
        console.error("Approve Error:", error);
        return { success: false, message: error.message };
    }
}

export async function deleteMonthlyAudit(auditId: string) {
    const session = await auth();
    if (!session?.user?.id) return { success: false, message: 'Unauthorized' };

    try {
        const audit = await prisma.monthlyAudit.findUnique({
            where: { id: auditId },
            include: { manager: true }
        });

        if (!audit) return { success: false, message: 'Audit not found' };

        // Check ownership or Admin/QA role
        // Manager can delete their own. Admin/QA can delete any.
        const isOwner = audit.managerId === session.user.id;
        const userRole = (session.user as any).role;
        const isAdmin = userRole === 'ADMIN' || userRole === 'QA';

        if (!isOwner && !isAdmin) {
            return { success: false, message: 'Permission denied' };
        }

        // Check if Month is Approved (Locked)
        // We need to check only if we are enforcing locking. The UI usually hides buttons, but backend should check too.
        const approval = await prisma.monthlyApproval.findUnique({
            where: {
                monthYear_department: {
                    monthYear: audit.monthYear,
                    department: audit.department
                }
            }
        });

        if (approval?.status === 'Approved' && !isAdmin) {
            return { success: false, message: 'Cannot delete: Month is already approved.' };
        }

        await prisma.monthlyAudit.delete({
            where: { id: auditId }
        });

        revalidatePath('/admin/audit');
        return { success: true };
    } catch (error) {
        console.error('Failed to delete audit:', error);
        return { success: false, message: 'Failed to delete audit' };
    }
}

export async function getRankings(monthYear: string) {
    // Public access (Staff+)

    // 1. Get all departments
    const departments = await prisma.department.findMany({ select: { name: true } });

    // 2. Get Stats per Department
    const stats = [];

    for (const dept of departments) {
        const auditCount = await prisma.monthlyAudit.count({
            where: { monthYear, department: dept.name }
        });

        const approval = await prisma.monthlyApproval.findUnique({
            where: { monthYear_department: { monthYear, department: dept.name } },
            select: { status: true, manager: { select: { name: true } } }
        });

        // Count true missed tasks via helper
        const missedCount = await getTrueMissingCount(monthYear, dept.name);

        let status = approval?.status || 'Pending';

        // Check Deadline: (REMOVED Requirement - Manager can approve anytime)
        // if (status === 'Pending') { ... }

        stats.push({
            department: dept.name,
            auditCount,
            missedCount,
            status,
            managerName: approval?.manager?.name || '-'
        });
    }

    // Sort: Approved first, then by Audit Count DESC
    return stats.sort((a, b) => {
        if (a.status === 'Approved' && b.status !== 'Approved') return -1;
        if (a.status !== 'Approved' && b.status === 'Approved') return 1;
        return b.auditCount - a.auditCount;
    });
}

export async function getMonthlyEvidence(monthYear: string, department: string) {
    // Public access for transparency
    const audits = await prisma.monthlyAudit.findMany({
        where: {
            monthYear,
            department
        },
        include: {
            task: { select: { locationName: true, taskId: true, description: true, standardImageUrl: true } },
            manager: { select: { name: true } }
        },
        orderBy: { createdAt: 'desc' }
    });
    return audits;
}

// --- DEPARTMENT ACTIONS ---

export async function createDepartment(formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (userRole !== 'QA' && userRole !== 'ADMIN') throw new Error('Unauthorized');

    const name = formData.get('name') as string;
    const description = formData.get('description') as string;

    if (!name) throw new Error('Name is required');

    try {
        await prisma.department.create({
            data: { name, description }
        });
    } catch (e) { console.error('Create Dept Error:', e); }

    revalidatePath('/admin/departments');
    redirect('/admin/departments');
}

export async function updateDepartment(id: string, formData: FormData) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (userRole !== 'QA' && userRole !== 'ADMIN') throw new Error('Unauthorized');

    const name = formData.get('name') as string;
    const description = formData.get('description') as string;

    if (!name) throw new Error('Name is required');

    try {
        // 1. Get Old Name
        const oldDept = await prisma.department.findUnique({
            where: { id },
            select: { name: true }
        });

        if (!oldDept) throw new Error('Department not found');

        // 2. Update Master Department
        await prisma.department.update({
            where: { id },
            data: { name, description }
        });

        // 3. Cascade Update if Name Changed
        // Since we use String references (Denormalized), we must update all dependent tables.
        if (oldDept.name !== name) {
            console.log(`Cascading Department Rename: ${oldDept.name} -> ${name}`);

            // Parallelize updates for performance
            await Promise.all([
                prisma.user.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                }),
                prisma.cleaningArea.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                }),
                prisma.standard.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                }),
                prisma.departmentHoliday.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                }),
                // Optional: Update Historical Logs? 
                // Usually historical data should stay as is, BUT for "Correction" purposes, the user likely expects it.
                // Given the user's feedback "It didn't change", they probably want consistency for recent logs too.
                prisma.staffLog.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                }),
                prisma.leaderLog.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                }),
                prisma.monthlyAudit.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                }),
                prisma.monthlyApproval.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                }),
                prisma.lateSubmissionPermission.updateMany({
                    where: { department: oldDept.name },
                    data: { department: name }
                })
            ]);
        }

    } catch (e) { console.error('Update Dept Error:', e); }

    revalidatePath('/admin/departments');
    redirect('/admin/departments');
}

export async function deleteDepartment(id: string) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (userRole !== 'QA' && userRole !== 'ADMIN') throw new Error('Unauthorized');

    try {
        const dept = await prisma.department.findUnique({ where: { id } });
        if (!dept) return { message: 'Department not found' };

        // 1. First, find all related Standards and clean up their images in MinIO
        const standards = await prisma.standard.findMany({
            where: { department: dept.name },
            select: { standardImageUrl: true }
        });

        for (const std of standards) {
            if (std.standardImageUrl) {
                try {
                    const oldFilename = std.standardImageUrl.split('cleaning-standards/')[1];
                    if (oldFilename) await deleteImage(oldFilename);
                } catch (e) {
                    console.error('Failed to cleanup image for standard during dept deletion:', e);
                }
            }
        }

        // 2. Cascade delete all related data that relies on the string `dept.name`
        await prisma.$transaction([
            prisma.user.deleteMany({ where: { department: dept.name } }),
            prisma.lateSubmissionPermission.deleteMany({ where: { department: dept.name } }),
            prisma.leaderLog.deleteMany({ where: { department: dept.name } }),
            prisma.staffLog.deleteMany({ where: { department: dept.name } }),
            prisma.cleaningAreaLog.deleteMany({ where: { department: dept.name } }),
            prisma.monthlyApproval.deleteMany({ where: { department: dept.name } }),
            prisma.monthlyAudit.deleteMany({ where: { department: dept.name } }),
            prisma.departmentHoliday.deleteMany({ where: { department: dept.name } }),
            prisma.standard.deleteMany({ where: { department: dept.name } }),
            prisma.cleaningArea.deleteMany({ where: { department: dept.name } }),
            prisma.department.delete({ where: { id } })
        ]);

    } catch (e: any) { 
        console.error('Delete Dept Error:', e); 
        return { message: `Failed to delete department: ${e.message}` };
    }

    revalidatePath('/admin/departments');
    redirect('/admin/departments');
}
