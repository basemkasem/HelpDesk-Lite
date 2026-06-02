import { useAuth } from '../auth/AuthContext';
import { EmployeeDashboardView } from './dashboard/EmployeeDashboardView';
import { ManagerDashboardView } from './dashboard/ManagerDashboardView';

export function DashboardPage() {
  const { user } = useAuth();

  if (user?.role === 'ManagerAdmin') {
    return <ManagerDashboardView />;
  }

  return <EmployeeDashboardView />;
}
