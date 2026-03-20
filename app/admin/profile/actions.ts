'use server';

import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function updateProfile(formData: FormData) {
    const session = await auth();
    if (!session?.user?.email) throw new Error("Not authenticated");

    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const password = formData.get('password') as string | null;

    await prisma.user.update({
        where: { email: session.user.email },
        data: {
            name,
            email,
            ...(password && password.length >= 6 ? { password } : {})
        }
    });

    revalidatePath('/admin/profile');
    return { success: true };
}
