import LogoutButton from '@/app/ui/LogoutButton';

export default function MobileLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col min-h-screen w-full max-w-[100vw] overflow-x-hidden">
            <header className="bg-blue-600 text-white p-4 flex justify-between items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold shrink">Cleaning Vision - Mobile</h1>
                <div className="shrink-0 flex items-center">
                    <LogoutButton />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 bg-gradient-to-br from-slate-50 to-blue-50 w-full flex flex-col min-w-0">
                {children}
            </main>
        </div>
    );
}
