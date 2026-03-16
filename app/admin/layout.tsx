import { auth } from '@/auth';
import AdminShell from './AdminShell';

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    const userRole = (session?.user as any)?.role || 'ADMIN';
    const userName = session?.user?.name || 'User';
    const userDepartment = (session?.user as any)?.department || 'Global';

    return (
        <AdminShell
            userRole={userRole}
            userName={userName}
            userDepartment={userDepartment}
        >
            {children}
        </AdminShell>
    );
}
