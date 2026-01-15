import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  TrendingUp,
  Award,
  AlertTriangle,
  Sparkles,
  Clock,
  DollarSign,
  Target,
  ChevronRight,
  RefreshCw,
  BarChart3,
} from 'lucide-react';
import { getCLVSummary, getAllCustomersCLV, getCLVSegments } from '../services/api';
import type { CLVSummary, CustomerSegment } from '../types';

// Segment styling
const SEGMENT_CONFIG: Record<CustomerSegment, {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: React.ReactNode;
  description: string;
}> = {
  CHAMPION: {
    label: 'Champion',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    icon: <Award size={18} className="text-amber-400" />,
    description: 'High-value, frequent customers',
  },
  LOYAL: {
    label: 'Loyal',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    icon: <TrendingUp size={18} className="text-emerald-400" />,
    description: 'Regular, reliable customers',
  },
  POTENTIAL: {
    label: 'Potential',
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    borderColor: 'border-sky-500/30',
    icon: <Sparkles size={18} className="text-sky-400" />,
    description: 'Promising new customers',
  },
  AT_RISK: {
    label: 'At Risk',
    color: 'text-rose-400',
    bgColor: 'bg-rose-500/10',
    borderColor: 'border-rose-500/30',
    icon: <AlertTriangle size={18} className="text-rose-400" />,
    description: 'Declining engagement',
  },
  NEW: {
    label: 'New',
    color: 'text-violet-400',
    bgColor: 'bg-violet-500/10',
    borderColor: 'border-violet-500/30',
    icon: <Users size={18} className="text-violet-400" />,
    description: 'Recently acquired customers',
  },
  DORMANT: {
    label: 'Dormant',
    color: 'text-slate-400',
    bgColor: 'bg-slate-500/10',
    borderColor: 'border-slate-500/30',
    icon: <Clock size={18} className="text-slate-400" />,
    description: 'Inactive customers',
  },
};

interface SegmentData {
  segment: string;
  count: number;
  totalCLV: number;
  averageCLV: number;
  percentage: number;
  topCustomers: Array<{
    customerName: string;
    estimatedCLV: number;
    totalBookings: number;
  }>;
}

interface CustomerListItem {
  customerName: string;
  totalBookings: number;
  totalRevenue: number;
  totalProfit: number;
  estimatedCLV: number;
  segment: string;
  averageBookingValue: number;
  purchaseFrequency: number;
}

export default function CLVAnalysis() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<CLVSummary | null>(null);
  const [segments, setSegments] = useState<SegmentData[]>([]);
  const [customers, setCustomers] = useState<CustomerListItem[]>([]);
  const [selectedSegment, setSelectedSegment] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [summaryRes, segmentsRes, customersRes] = await Promise.all([
        getCLVSummary(),
        getCLVSegments(),
        getAllCustomersCLV(20),
      ]);

      if (summaryRes.success && summaryRes.data) {
        setSummary(summaryRes.data);
      }

      if (segmentsRes.success && segmentsRes.data) {
        setSegments(segmentsRes.data);
      }

      if (customersRes.success && customersRes.data) {
        setCustomers(customersRes.data.customers);
      }
    } catch (error) {
      console.error('Error loading CLV data:', error);
    }
    setLoading(false);
  }

  const filteredCustomers = selectedSegment
    ? customers.filter(c => c.segment === selectedSegment)
    : customers;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading CLV Analysis...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold gradient-text">CLV Analysis</h1>
          <p className="text-slate-400 mt-1">Customer Lifetime Value insights and segmentation</p>
        </div>
        <button onClick={loadData} className="btn-ghost">
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-sky-500/10">
              <Users size={24} className="text-sky-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Customers</p>
              <p className="text-2xl font-bold text-white">{summary?.totalCustomers || 0}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-emerald-500/10">
              <DollarSign size={24} className="text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Est. CLV</p>
              <p className="text-2xl font-bold text-white">
                ฿{(summary?.totalEstimatedCLV || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-violet-500/10">
              <Target size={24} className="text-violet-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Average CLV</p>
              <p className="text-2xl font-bold text-white">
                ฿{(summary?.averageCLV || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-amber-500/10">
              <Award size={24} className="text-amber-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Champions</p>
              <p className="text-2xl font-bold text-white">
                {summary?.segmentBreakdown?.CHAMPION || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Segment Overview */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Customer Segments</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {segments.map(seg => {
            const config = SEGMENT_CONFIG[seg.segment as CustomerSegment];
            if (!config) return null;

            const isSelected = selectedSegment === seg.segment;

            return (
              <button
                key={seg.segment}
                onClick={() => setSelectedSegment(isSelected ? null : seg.segment)}
                className={`p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? `${config.bgColor} ${config.borderColor} border-2`
                    : 'bg-slate-800/50 border-slate-700/50 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {config.icon}
                    <span className={`font-semibold ${config.color}`}>{config.label}</span>
                  </div>
                  <span className="text-white font-bold">{seg.count}</span>
                </div>
                <p className="text-xs text-slate-400 mb-3">{config.description}</p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Avg CLV</span>
                  <span className="font-mono text-white">฿{seg.averageCLV.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-sm mt-1">
                  <span className="text-slate-400">Total CLV</span>
                  <span className="font-mono text-emerald-400">฿{seg.totalCLV.toLocaleString()}</span>
                </div>
                <div className="mt-3 h-1 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${config.bgColor.replace('/10', '/50')}`}
                    style={{ width: `${seg.percentage}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">{seg.percentage.toFixed(1)}% of customers</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer List */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">
            {selectedSegment
              ? `${SEGMENT_CONFIG[selectedSegment as CustomerSegment]?.label || selectedSegment} Customers`
              : 'Top Customers by CLV'}
          </h2>
          {selectedSegment && (
            <button
              onClick={() => setSelectedSegment(null)}
              className="text-sm text-slate-400 hover:text-white"
            >
              Show All
            </button>
          )}
        </div>

        {filteredCustomers.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th className="text-center">Segment</th>
                  <th className="text-center">Bookings</th>
                  <th className="text-right">Total Profit</th>
                  <th className="text-right">Avg. Booking</th>
                  <th className="text-right">Est. CLV</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer, idx) => {
                  const config = SEGMENT_CONFIG[customer.segment as CustomerSegment];
                  return (
                    <tr key={idx}>
                      <td>
                        <span className="font-medium text-white">
                          {customer.customerName || 'Anonymous'}
                        </span>
                      </td>
                      <td className="text-center">
                        {config && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${config.bgColor} ${config.color}`}
                          >
                            {config.icon}
                            {config.label}
                          </span>
                        )}
                      </td>
                      <td className="text-center font-mono">{customer.totalBookings}</td>
                      <td className="text-right font-mono text-emerald-400">
                        ฿{customer.totalProfit.toLocaleString()}
                      </td>
                      <td className="text-right font-mono">
                        ฿{customer.averageBookingValue.toLocaleString()}
                      </td>
                      <td className="text-right">
                        <span className="font-mono font-semibold text-sky-400">
                          ฿{customer.estimatedCLV.toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() =>
                            navigate(`/clv/${encodeURIComponent(customer.customerName)}`)
                          }
                          className="btn-ghost p-2"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <BarChart3 size={48} className="mx-auto text-slate-600 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">No Customer Data</h3>
            <p className="text-slate-400">
              CLV analysis requires completed quotations with customer information
            </p>
          </div>
        )}
      </div>

      {/* Insights */}
      <div className="card bg-gradient-to-br from-sky-500/10 to-violet-500/10 border border-sky-500/20">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-sky-500/20">
            <Sparkles size={24} className="text-sky-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">CLV Insights</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <TrendingUp size={16} className="text-emerald-400 mt-0.5" />
                <span>
                  Focus retention efforts on <strong className="text-amber-400">Champions</strong> and{' '}
                  <strong className="text-emerald-400">Loyal</strong> customers for maximum ROI
                </span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle size={16} className="text-rose-400 mt-0.5" />
                <span>
                  Run win-back campaigns for <strong className="text-rose-400">At Risk</strong> and{' '}
                  <strong className="text-slate-400">Dormant</strong> segments before they churn
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Sparkles size={16} className="text-violet-400 mt-0.5" />
                <span>
                  Nurture <strong className="text-sky-400">Potential</strong> customers with
                  personalized offers to convert them into loyal patrons
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
