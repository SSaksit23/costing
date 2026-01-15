import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  MapPin, 
  FileText, 
  TrendingUp, 
  DollarSign,
  ArrowUpRight,
  Clock,
  Calculator
} from 'lucide-react';
import { getStats } from '../services/api';
import type { DashboardStats } from '../types';

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    setLoading(true);
    const response = await getStats();
    if (response.success && response.data) {
      setStats(response.data);
    }
    setLoading(false);
  }

  const statCards = [
    {
      label: 'Tour Packages',
      value: stats?.totalTours || 0,
      icon: MapPin,
      color: 'from-cyan-500 to-sky-600',
      link: '/tours',
    },
    {
      label: 'Quotations',
      value: stats?.totalQuotations || 0,
      icon: FileText,
      color: 'from-violet-500 to-purple-600',
      link: '/quotations',
    },
    {
      label: 'Exchange Rate',
      value: `฿${stats?.currentExchangeRate?.toFixed(2) || '5.00'}`,
      subtitle: 'per 1 RMB',
      icon: DollarSign,
      color: 'from-emerald-500 to-green-600',
      link: '/settings',
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold gradient-text">Dashboard</h1>
          <p className="text-slate-400 mt-1">Tour Costing & Quotation Calculator</p>
        </div>
        <Link to="/calculator" className="btn-primary">
          <Calculator size={20} />
          New Calculation
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              to={stat.link}
              className={`
                stat-card card-hover animate-slide-up
                animate-delay-${(index + 1) * 100}
              `}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-5 rounded-2xl`} />
              <div className="relative flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-400 mb-1">{stat.label}</p>
                  <p className="text-3xl font-display font-bold text-white">{stat.value}</p>
                  {stat.subtitle && (
                    <p className="text-xs text-slate-500 mt-1">{stat.subtitle}</p>
                  )}
                </div>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                  <Icon size={24} className="text-white" />
                </div>
              </div>
              <div className="relative mt-4 flex items-center text-sm text-slate-400">
                <span>View details</span>
                <ArrowUpRight size={16} className="ml-1" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Quotations */}
      <div className="card animate-slide-up animate-delay-400">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-display font-semibold text-white">Recent Quotations</h2>
          <Link to="/quotations" className="text-sm text-sky-400 hover:text-sky-300 flex items-center gap-1">
            View all <ArrowUpRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : stats?.recentQuotations && stats.recentQuotations.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Tour</th>
                  <th>Customer</th>
                  <th>Best Profit</th>
                  <th>Margin</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentQuotations.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <div>
                        <p className="font-medium text-white">{q.tourCode}</p>
                        <p className="text-xs text-slate-500">{q.tourName}</p>
                      </div>
                    </td>
                    <td className="text-slate-300">{q.customerName || '-'}</td>
                    <td>
                      <span className={q.bestProfit >= 0 ? 'profit-positive' : 'profit-negative'}>
                        ฿{q.bestProfit?.toLocaleString() || '0'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${
                        q.bestMargin >= 10 ? 'badge-success' : 
                        q.bestMargin >= 0 ? 'badge-warning' : 'badge-danger'
                      }`}>
                        {q.bestMargin?.toFixed(1) || '0'}%
                      </span>
                    </td>
                    <td className="text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock size={14} />
                        {new Date(q.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <FileText size={48} className="mx-auto text-slate-600 mb-4" />
            <p className="text-slate-400">No quotations yet</p>
            <Link to="/calculator" className="btn-primary mt-4">
              Create your first quotation
            </Link>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card animate-slide-up animate-delay-500">
          <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Link to="/tours" className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                <MapPin size={20} className="text-cyan-400" />
              </div>
              <div>
                <p className="font-medium text-white">Manage Tours</p>
                <p className="text-xs text-slate-400">Add, edit, or view tour packages</p>
              </div>
            </Link>
            <Link to="/calculator" className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
                <Calculator size={20} className="text-violet-400" />
              </div>
              <div>
                <p className="font-medium text-white">Calculate Quotation</p>
                <p className="text-xs text-slate-400">Generate pricing for any tour</p>
              </div>
            </Link>
            <Link to="/settings" className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <DollarSign size={20} className="text-emerald-400" />
              </div>
              <div>
                <p className="font-medium text-white">Update Exchange Rate</p>
                <p className="text-xs text-slate-400">Set current RMB to THB rate</p>
              </div>
            </Link>
          </div>
        </div>

        <div className="card animate-slide-up animate-delay-500">
          <h3 className="text-lg font-semibold text-white mb-4">System Info</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-800/50">
              <span className="text-slate-400">Version</span>
              <span className="font-mono text-white">1.0.0</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-800/50">
              <span className="text-slate-400">Database</span>
              <span className="badge-success">Connected</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-800/50">
              <span className="text-slate-400">Last Updated</span>
              <span className="text-white">{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
