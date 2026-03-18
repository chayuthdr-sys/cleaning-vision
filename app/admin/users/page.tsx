import { fetchUsers } from '@/app/lib/data';
import { prisma } from '@/app/lib/prisma'; // Added
import { auth } from '@/auth';
import { Users, Plus, Pencil } from 'lucide-react';
import Search from '@/app/ui/search';
import Link from 'next/link';
import DeleteUserButton from './DeleteUserButton';
import UserFilters from './UserFilters';

export default async function UsersPage({
    searchParams,
}: {
    searchParams?: Promise<{
        query?: string;
        page?: string;
        department?: string;
        role?: string;
        shift?: string;
    }>;
}) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;

    const resolvedParams = await searchParams;
    const query = resolvedParams?.query || '';
    const selectedRole = resolvedParams?.role;
    const selectedShift = resolvedParams?.shift;

    const departments = await prisma.department.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
    });

    let deptFilter: string | undefined = undefined;
    let roleScope: string[] | undefined = undefined;

    if (userRole === 'MANAGER' || userRole === 'DCC') {
        deptFilter = userDept;
    } else {
        deptFilter = resolvedParams?.department;
    }

    if (userRole === 'DCC') {
        roleScope = ['LEADER', 'DCC', 'MANAGER'];
    }

    const users = await fetchUsers(query, deptFilter, roleScope, selectedRole, selectedShift);

    return (
        <div className="w-full">
            <div className="flex w-full items-center justify-between">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <Users className="w-6 h-6" /> User Management
                </h1>
            </div>
            <div className="mt-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:mt-8">
                <div className="w-full md:w-1/4">
                    <Search placeholder="Search users..." />
                </div>

                <UserFilters
                    departments={departments}
                    showDepartmentFilter={userRole === 'QA' || userRole === 'ADMIN'}
                />

                <Link
                    href="/admin/users/create"
                    className="flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap"
                >
                    <span className="hidden md:block">Create User</span> <Plus className="h-5 w-5 md:ml-4" />
                </Link>
            </div>

            <div className="mt-6 flow-root">
                <div className="inline-block min-w-full align-middle">
                    <div className="rounded-lg bg-gray-50 p-2 md:pt-0">
                        <div className="md:hidden">
                            {users?.map((user) => (
                                <div
                                    key={user.id}
                                    className="mb-2 w-full rounded-md bg-white p-4"
                                >
                                    <div className="flex items-center justify-between border-b pb-4">
                                        <div>
                                            <div className="mb-2 flex items-center">
                                                <p>{user.name}</p>
                                            </div>
                                            <p className="text-sm text-gray-500">{user.email}</p>
                                        </div>
                                        <div className="text-sm font-medium text-gray-900">
                                            {user.role}
                                        </div>
                                    </div>
                                    <div className="flex w-full items-center justify-between pt-4">
                                        <div className="flex flex-col">
                                            <p className="text-xl font-medium">{user.department}</p>
                                            <p className="text-xs text-gray-500">{user.shift || 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <table className="hidden min-w-full text-gray-900 md:table">
                            <thead className="rounded-lg text-left text-sm font-normal">
                                <tr>
                                    <th scope="col" className="px-4 py-5 font-medium sm:pl-6">
                                        Name
                                    </th>
                                    <th scope="col" className="px-3 py-5 font-medium">
                                        Email
                                    </th>
                                    <th scope="col" className="px-3 py-5 font-medium">
                                        Role
                                    </th>
                                    <th scope="col" className="px-3 py-5 font-medium">
                                        Department
                                    </th>
                                    <th scope="col" className="px-3 py-5 font-medium">
                                        Shift
                                    </th>
                                    <th scope="col" className="relative py-3 pl-6 pr-3">
                                        <span className="sr-only">Edit</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white">
                                {users?.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="w-full border-b py-3 text-sm last-of-type:border-none [&:first-child>td:first-child]:rounded-tl-lg [&:first-child>td:last-child]:rounded-tr-lg [&:last-child>td:first-child]:rounded-bl-lg [&:last-child>td:last-child]:rounded-br-lg"
                                    >
                                        <td className="whitespace-nowrap py-3 pl-6 pr-3">
                                            <div className="flex items-center gap-3">
                                                <p>{user.name}</p>
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3">
                                            {user.email}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3">
                                            <span className="inline-flex items-center rounded-md bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3">
                                            {user.department}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3">
                                            <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${user.shift === 'NIGHT' ? 'bg-purple-50 text-purple-700 ring-purple-600/20' : 'bg-yellow-50 text-yellow-800 ring-yellow-600/20'}`}>
                                                {user.shift || '-'}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap py-3 pl-6 pr-3 text-right">
                                            <div className="flex justify-end items-center">
                                                <Link
                                                    href={`/admin/users/${user.id}/edit`}
                                                    className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50 transition-colors"
                                                    title="Edit User"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Link>
                                                <DeleteUserButton id={user.id} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
