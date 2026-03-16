import { createDepartment } from '@/app/lib/actions';
import DepartmentForm from '../DepartmentForm';

export default function CreateDepartmentPage() {
    return (
        <DepartmentForm
            title="Create New Department"
            action={createDepartment}
        />
    );
}
