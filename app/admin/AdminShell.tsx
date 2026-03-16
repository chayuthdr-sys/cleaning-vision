'use client';

import { useState } from 'react';
import { BarChart3, CalendarCheck, FileWarning, LogOut, Users, ClipboardList, Sparkles, ShieldCheck, Menu, X, ClipboardCheck, Building2, UserCheck, History, Trophy } from 'lucide-react';
import Link from 'next/link';
import LogoutButton from '@/app/ui/LogoutButton';
import { usePathname } from 'next/navigation';

interface AdminShellProps {
    children: React.ReactNode;
    userRole: string;
    userName: string;
    userDepartment: string;
}

export default function AdminShell({ children, userRole, userName, userDepartment }: AdminShellProps) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const pathname = usePathname();

    const roleTitle =
        userRole === 'MANAGER' ? 'Manager Console' :
            userRole === 'QA' ? 'QA Console' :
                userRole === 'DCC' ? 'DCC Console' :
                    userRole === 'LEADER' ? 'Leader Console' :
                        'Admin Console';
    const isDCC = userRole === 'DCC';
    const isManager = userRole === 'MANAGER';
    const isQA = userRole === 'QA';

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 relative print:block print:h-auto print:overflow-visible">

            {/* Mobile Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-20 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar (Responsive) */}
            <aside
                className={`
                    fixed lg:static inset-y-0 left-0 z-30 w-64 bg-white/80 backdrop-blur-xl border-r border-white/50 flex flex-col shadow-2xl lg:shadow-lg transition-transform duration-300 ease-in-out
                    ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                    print:hidden
                `}
            >
                <div className="p-6 border-b border-white/20 flex justify-between items-center">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <div className="p-2 bg-gradient-to-tr from-[#00529B] to-[#00A9E0] rounded-lg shadow-md text-white">
                                <Sparkles className="w-5 h-5" />
                            </div>
                            <h1 className="text-lg font-bold text-gray-800 tracking-tight">Cleaning Vision</h1>
                        </div>
                        <p className="text-xs text-blue-600 font-bold ml-12 uppercase">{roleTitle}</p>
                    </div>
                    {/* Close Button on Mobile */}
                    <button onClick={toggleSidebar} className="lg:hidden p-1 rounded-md hover:bg-gray-100 text-gray-500">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
                    {/* Group 1: Overview */}
                    <div>
                        <h3 className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Overview</h3>
                        <div className="space-y-1">
                            <NavItem href="/admin/dashboard" icon={BarChart3} label="Dashboard" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                            {(isManager || isQA || userRole === 'ADMIN') && (
                                <NavItem href="/admin/audit" icon={ClipboardCheck} label="Monthly Audit" color="text-orange-600" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                            )}
                            <NavItem href="/admin/profile" icon={Users} label="My Profile" color="text-purple-600" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                        </div>
                    </div>

                    {/* Group 2: Management */}
                    <div>
                        <h3 className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Management</h3>
                        <div className="space-y-1">
                            <NavItem href="/admin/users" icon={Users} label="Users" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />

                            {/* Standards: DCC sees Areas as "Standards", others see actual Standards page */}
                            {isDCC ? (
                                <NavItem href="/admin/areas" icon={ClipboardList} label="Standards" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                            ) : (
                                <NavItem href="/admin/standards" icon={ClipboardList} label="Standards" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                            )}

                            {(isDCC || isManager) && (
                                <NavItem href="/admin/holidays" icon={CalendarCheck} label="Holiday Calendar" color="text-orange-600" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                            )}

                            {(isDCC || isManager || userRole === 'ADMIN' || userRole === 'LEADER') && (
                                <NavItem href="/admin/assignment" icon={UserCheck} label="Work Assignment" color="text-green-600" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                            )}

                            {(isQA || userRole === 'ADMIN') && (
                                <>
                                    <NavItem href="/admin/departments" icon={Building2} label="Departments" color="text-teal-600" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                                    <NavItem href="/admin/audit-logs" icon={History} label="Standards Mgmt Log" color="text-gray-600" currentPath={pathname} onClick={() => setIsSidebarOpen(false)} />
                                </>
                            )}
                        </div>
                    </div>
                </nav>

                <div className="p-4 border-t border-white/20">
                    <LogoutButton className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-all shadow-sm border border-red-100" />
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto relative flex flex-col h-screen w-full print:h-auto print:overflow-visible">
                {/* Header */}
                <header className="sticky top-0 z-10 bg-white/60 backdrop-blur-xl border-b border-white/40 px-4 sm:px-8 py-4 flex justify-between items-center shadow-sm print:hidden">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={toggleSidebar}
                            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-white/50 text-gray-700"
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                        <div>
                            <h2 className="text-lg sm:text-xl font-bold text-gray-800 truncate max-w-[200px] sm:max-w-none">{roleTitle}</h2>
                            <p className="text-xs sm:text-sm text-gray-500 hidden sm:block">Welcome back, {userName}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-right hidden sm:block">
                            <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Department</p>
                            <p className="text-sm font-bold text-gray-700">{userDepartment}</p>
                        </div>
                        <div className={`p-2 rounded-lg shadow-sm ${userRole === 'MANAGER' ? 'bg-blue-100 text-blue-600' : (userRole === 'LEADER') ? 'bg-green-100 text-green-600' : 'bg-purple-100 text-purple-600'}`}>
                            {(userRole === 'MANAGER' || userRole === 'LEADER') ? <Users className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                        </div>
                    </div>
                </header>

                <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10 print:hidden">
                    <div className="absolute top-[-20%] right-[-10%] w-[40rem] h-[40rem] bg-blue-400/10 rounded-full blur-3xl opacity-50" />
                    <div className="absolute bottom-[-10%] left-[-10%] w-[30rem] h-[30rem] bg-cyan-400/10 rounded-full blur-3xl opacity-50" />
                </div>

                <div className="flex-1 p-4 sm:p-8 overflow-y-auto w-full print:p-0 print:overflow-visible">
                    {children}
                </div>
            </main>
        </div>
    );
}

function NavItem({ href, icon: Icon, label, color = "text-gray-600", currentPath, onClick }: { href: string; icon: any; label: string; color?: string; currentPath: string; onClick?: () => void }) {
    const isActive = currentPath?.startsWith(href);
    return (
        <Link
            href={href}
            onClick={onClick}
            className={`flex items-center px-4 py-3 rounded-xl transition-all duration-200 group 
                ${isActive ? 'bg-blue-50 shadow-inner' : 'hover:bg-white/60 hover:shadow-sm hover:scale-[1.02] active:scale-[0.98]'}
            `}
        >
            <Icon className={`w-5 h-5 mr-3 transition-colors ${isActive ? 'text-[#00529B]' : color} group-hover:text-[#00529B]`} />
            <span className={`font-medium ${isActive ? 'text-[#00529B]' : 'text-gray-600'} group-hover:text-[#00529B]`}>{label}</span>
        </Link>
    );
}
