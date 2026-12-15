import { useAuth } from '../context/AuthContext.jsx';
import CitizenDashboard from './citizen/CitizenDashboard.jsx';
import OfficerDashboard from './officer/OfficerDashboard.jsx';
import AdminDashboard from './admin/AdminDashboard.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  if (user.role === 'admin') return <AdminDashboard />;
  if (user.role === 'officer') return <OfficerDashboard />;
  return <CitizenDashboard />;
}
