import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { redirect } from 'next/navigation';
import ProfileForm from './ProfileForm';

export default async function ProfilePage() {
    const session = await auth();
    if (!session?.user?.email) redirect('/login');

    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: { name: true, email: true }
    });

    if (!user) {
        return <div>User not found.</div>;
    }

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">My Profile</h1>
            <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl border border-white/50 p-6">
                <ProfileForm user={user} />
            </div>
        </div>
    );
}
