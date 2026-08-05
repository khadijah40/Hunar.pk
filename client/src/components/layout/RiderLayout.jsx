import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bike,
  LayoutDashboard,
  Package,
  Settings2,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { logout } from '../../features/auth/authSlice';

const NAV_ITEMS = [
  { to: '/rider/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/rider/deliveries', label: 'Deliveries', icon: Package },
  { to: '/rider/setup', label: 'Settings', icon: Settings2 },
];

const RiderLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-primary-50 text-primary-700'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Sidebar (desktop) ─────────────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-40">
        <div className="px-6 py-6 border-b border-gray-100">
          <Link to="/rider/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-sm">
              <Bike className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="block text-lg font-bold text-gray-900 leading-tight">Hunar.pk</span>
              <span className="block text-xs font-medium text-amber-600">Rider Panel</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-gray-100 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            <ExternalLink className="w-5 h-5" />
            View storefront
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Log out
          </button>
        </div>
      </aside>

      {/* ── Main column ───────────────────────────────────────────── */}
      <div className="flex-1 lg:ml-64">
        {/* Mobile top bar */}
        <header className="lg:hidden bg-white border-b border-gray-200 sticky top-0 z-40">
          <div className="flex items-center justify-between px-4 h-14">
            <Link to="/rider/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
                <Bike className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-gray-900">Hunar.pk Rider</span>
            </Link>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
              aria-label="Log out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          {/* Mobile nav */}
          <nav className="flex gap-1 px-2 pb-2 overflow-x-auto">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`
                }
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        {/* User strip (top of main area) */}
        <div className="hidden lg:flex items-center justify-end gap-3 px-8 py-3 border-b border-gray-200 bg-white">
          <span className="text-sm text-gray-500">
            Signed in as <strong className="text-gray-900">{user?.name || 'Rider'}</strong>
          </span>
          <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-semibold text-sm">
            {(user?.name || 'R')[0]?.toUpperCase()}
          </span>
        </div>

        {/* Page content */}
        <main className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div key={location.pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default RiderLayout;
