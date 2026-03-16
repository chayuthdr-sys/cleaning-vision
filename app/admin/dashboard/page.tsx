import DashboardContent from './DashboardContent';
import { grantPermission } from './actions';

export const dynamic = 'force-dynamic';
// Actually `DashboardContent` is server component. It might use actions.
// But `DashboardContent` code I wrote does NOT import `grantPermission`.
// Wait, the original `page.tsx` had `grantPermission`.
// Did `MonthlyClosing` use it? `MonthlyClosing` is a Client Component?
// Let's check `MonthlyClosing`.

export default async function AdminDashboard(props: { searchParams?: Promise<{ month?: string; shift?: string; department?: string }> }) {
    return <DashboardContent searchParams={props.searchParams} />;
}
