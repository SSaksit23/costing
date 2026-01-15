import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  MapPin, 
  Calculator, 
  FileText, 
  Settings,
  TrendingUp,
  Menu,
  X,
  Users,
  FileSpreadsheet,
  BarChart3
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/tours', icon: MapPin, label: 'Tour Packages' },
  { to: '/calculator', icon: Calculator, label: 'Calculator' },
  { to: '/spreadsheet', icon: FileSpreadsheet, label: 'Spreadsheet' },
  { to: '/quotations', icon: FileText, label: 'Quotations' },
  { to: '/clv', icon: Users, label: 'CLV Analysis' },
  { to: '/forecasting', icon: BarChart3, label: 'Forecasting' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800">
      {/* Mobile menu button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden btn-ghost p-2 rounded-lg"
      >
        {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-72 transform transition-transform duration-300 ease-in-out
          lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="h-full flex flex-col bg-slate-900/95 backdrop-blur-xl border-r border-slate-700/50">
          {/* Logo */}
          <div className="p-6 border-b border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/30">
                <TrendingUp size={24} className="text-white" />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg text-white">Tour Costing</h1>
                <p className="text-xs text-slate-400">Calculator Pro</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to || 
                (item.to !== '/' && location.pathname.startsWith(item.to));
              
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                    ${isActive 
                      ? 'bg-gradient-to-r from-sky-500/20 to-blue-600/20 text-sky-400 border border-sky-500/30' 
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                    }
                  `}
                >
                  <Icon size={20} className={isActive ? 'text-sky-400' : ''} />
                  <span className="font-medium">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-slate-700/50">
            <div className="glass rounded-xl p-4">
              <p className="text-xs text-slate-400 mb-2">Current Exchange Rate</p>
              <p className="text-lg font-mono font-semibold text-sky-400">
                1 RMB = 5.00 THB
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <main className="lg:ml-72 min-h-screen">
        <div className="p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
