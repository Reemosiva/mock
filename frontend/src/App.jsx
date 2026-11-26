import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import AtsResult from './pages/AtsResult';
import Dashboard from './pages/Dashboard';
import ForgotPassword from './pages/ForgotPassword';
import InterviewSession from './pages/InterviewSession';
import Login from './pages/Login';
import Profile from './pages/Profile';
import ProfileSetup from './pages/ProfileSetup';
import Register from './pages/Register';

function Protected({ children, requireProfile = false }) {
  const { isAuthenticated, isProfileComplete } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requireProfile && !isProfileComplete) return <Navigate to="/setup" replace />;
  return children;
}

function SetupGate() {
  const { isAuthenticated, isProfileComplete } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (isProfileComplete) return <Navigate to="/dashboard" replace />;
  return <ProfileSetup />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/setup" element={<SetupGate />} />
          <Route
            element={
              <Protected requireProfile>
                <DashboardLayout />
              </Protected>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/ats-result" element={<AtsResult />} />
          </Route>
          <Route
            path="/interview"
            element={
              <Protected requireProfile>
                <InterviewSession />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
