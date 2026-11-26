import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/profile', label: 'Profile' },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-svh bg-gray-50 lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-gray-200 bg-white lg:flex lg:min-h-svh lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4 lg:block lg:px-6 lg:pt-8">
          <p className="text-2xl font-bold text-orange-600 tracking-tight">Mock</p>
          <p className="hidden lg:block mt-6 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Workspace
          </p>
        </div>
        <nav className="flex gap-1.5 px-3 pb-3 lg:flex-col lg:px-4 mt-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-orange-500 text-white shadow-sm' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex flex-col h-svh">
        <header className="flex items-center justify-end border-b border-gray-200 bg-white px-5 py-3 sm:px-8 sm:py-4">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-900 leading-tight">{user?.name}</p>
              <p className="text-xs text-gray-500 leading-tight">{user?.email}</p>
            </div>
            <div className="h-7 w-[1px] bg-gray-200 hidden sm:block" />
            <button 
              type="button" 
              onClick={logout} 
              className="rounded-lg border border-gray-200 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
            >
              Sign out
            </button>
          </div>
        </header>
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-gray-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
