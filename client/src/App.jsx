import { Routes, Route, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import IssueList from './pages/IssueList.jsx';
import IssueDetail from './pages/IssueDetail.jsx';
import MapPage from './pages/MapPage.jsx';
import ReportIssue from './pages/citizen/ReportIssue.jsx';
import Departments from './pages/admin/Departments.jsx';
import Users from './pages/admin/Users.jsx';

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
    <p className="text-5xl font-bold text-slate-300">404</p>
    <p className="text-slate-600">That page doesn't exist.</p>
    <Link to="/" className="btn-primary">Back to dashboard</Link>
  </div>
);

export default function App() {
  return (
    <>
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="issues" element={<IssueList />} />
            <Route path="issues/:id" element={<IssueDetail />} />
            <Route path="map" element={<MapPage />} />

            <Route element={<ProtectedRoute roles={['citizen']} />}>
              <Route path="report" element={<ReportIssue />} />
            </Route>
            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="departments" element={<Departments />} />
              <Route path="users" element={<Users />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
