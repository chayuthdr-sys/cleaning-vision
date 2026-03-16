import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import CalendarClient from './CalendarClient';

export default async function HolidayPage() {
    const session = await auth();
    const department = (session?.user as any).department;

    // Fetch this month's holidays (or all future ones for simplicity)
    const holidays = await prisma.departmentHoliday.findMany({
        where: { department }
    });

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">ปฏิทินวันหยุด (Holiday Calendar)</h2>
                <div className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-sm font-medium border border-blue-100 uppercase">
                    แผนก: {department}
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <p className="text-gray-500 mb-6 text-sm">
                    คลิกที่วันที่เพื่อกำหนดหรือยกเลิกวันหยุด (วันอาทิตย์เป็นวันหยุดโดยพื้นฐานแล้ว)
                    <br />
                    <span className="text-red-500 font-bold">สีแดง</span> = วันหยุด, <span className="text-gray-400">สีเทา</span> = วันทำงานปกติ
                </p>

                <CalendarClient existingHolidays={holidays} />
            </div>
        </div>
    );
}
