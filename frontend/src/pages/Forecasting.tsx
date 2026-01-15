import { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  BarChart3,
  PieChart,
  RefreshCw,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { getCompleteForecast, getForecastSummary, runForecastSimulation } from '../services/api';
import type { ForecastResult, ForecastSummary } from '../types';

// Helper function to format currency
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

// Helper function to format percentage
function formatPercent(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

// Trend icon component
function TrendIcon({ trend }: { trend: 'increasing' | 'decreasing' | 'stable' | 'improving' | 'declining' }) {
  if (trend === 'increasing' || trend === 'improving') {
    return <TrendingUp size={16} className="text-emerald-400" />;
  } else if (trend === 'decreasing' || trend === 'declining') {
    return <TrendingDown size={16} className="text-rose-400" />;
  }
  return <Minus size={16} className="text-slate-400" />;
}

// Stat card component
function StatCard({
  title,
  value,
  subValue,
  trend,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  subValue?: string;
  trend?: 'increasing' | 'decreasing' | 'stable' | 'improving' | 'declining';
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center`}>
          <Icon size={20} className="text-white" />
        </div>
        {trend && <TrendIcon trend={trend} />}
      </div>
      <p className="text-sm text-slate-400 mb-1">{title}</p>
      <p className="text-2xl font-display font-bold text-white">{value}</p>
      {subValue && <p className="text-sm text-slate-500 mt-1">{subValue}</p>}
    </div>
  );
}

export default function Forecasting() {
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [summary, setSummary] = useState<ForecastSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [forecastPeriods, setForecastPeriods] = useState(6);
  const [scenario, setScenario] = useState<'conservative' | 'moderate' | 'optimistic'>('moderate');

  useEffect(() => {
    loadForecast();
  }, [forecastPeriods]);

  async function loadForecast() {
    setLoading(true);
    const [forecastRes, summaryRes] = await Promise.all([
      getCompleteForecast(forecastPeriods),
      getForecastSummary(),
    ]);

    if (forecastRes.success && forecastRes.data) {
      setForecast(forecastRes.data);
    }
    if (summaryRes.success && summaryRes.data) {
      setSummary(summaryRes.data);
    }
    setLoading(false);
  }

  async function runSimulation() {
    setLoading(true);
    const res = await runForecastSimulation({
      forecastPeriods,
      growthScenario: scenario,
    });
    if (res.success && res.data) {
      setForecast(res.data);
    }
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Generating forecast...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold gradient-text">Revenue & Cost Forecasting</h1>
          <p className="text-slate-400 mt-1">
            Numerical predictions based on historical tour data
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={forecastPeriods}
            onChange={(e) => setForecastPeriods(Number(e.target.value))}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm"
          >
            <option value={3}>3 Months</option>
            <option value={6}>6 Months</option>
            <option value={12}>12 Months</option>
          </select>
          <select
            value={scenario}
            onChange={(e) => setScenario(e.target.value as 'conservative' | 'moderate' | 'optimistic')}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm"
          >
            <option value="conservative">Conservative</option>
            <option value="moderate">Moderate</option>
            <option value="optimistic">Optimistic</option>
          </select>
          <button onClick={runSimulation} className="btn-primary">
            <RefreshCw size={18} />
            Run Forecast
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Avg Monthly Revenue"
            value={formatCurrency(summary.revenue.averageMonthly)}
            subValue={`Growth: ${formatPercent(summary.revenue.growthRate)}`}
            trend={summary.revenue.trend}
            icon={DollarSign}
            color="bg-emerald-500"
          />
          <StatCard
            title="Avg Monthly Cost"
            value={formatCurrency(summary.costs.averageMonthly)}
            subValue={`Growth: ${formatPercent(summary.costs.growthRate)}`}
            trend={summary.costs.trend}
            icon={BarChart3}
            color="bg-amber-500"
          />
          <StatCard
            title="Profit Margin"
            value={`${summary.profitability.averageMargin.toFixed(1)}%`}
            subValue={`Projected: ${summary.profitability.projectedMargin.toFixed(1)}%`}
            trend={summary.profitability.trend}
            icon={PieChart}
            color="bg-violet-500"
          />
          <StatCard
            title="Break-Even Point"
            value={`${summary.profitability.breakEvenPax} PAX`}
            subValue="Minimum passengers needed"
            icon={Target}
            color="bg-sky-500"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Forecast */}
        {forecast && (
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <TrendingUp size={20} className="text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Revenue Forecast</h2>
                <p className="text-sm text-slate-400">Projected monthly revenue</p>
              </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-2 gap-4 mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <div>
                <p className="text-xs text-slate-400 uppercase">Average Revenue</p>
                <p className="text-xl font-bold text-white">
                  {formatCurrency(forecast.revenueForecast.summary.averageRevenue)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase">Growth Rate</p>
                <p className={`text-xl font-bold ${forecast.revenueForecast.summary.growthRate >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatPercent(forecast.revenueForecast.summary.growthRate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase">Projected Total ({forecastPeriods}mo)</p>
                <p className="text-xl font-bold text-emerald-400">
                  {formatCurrency(forecast.revenueForecast.summary.projectedTotal)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase">Trend</p>
                <div className="flex items-center gap-2">
                  <TrendIcon trend={forecast.revenueForecast.summary.trend} />
                  <span className="text-white capitalize">{forecast.revenueForecast.summary.trend}</span>
                </div>
              </div>
            </div>

            {/* Monthly Projections Table */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-slate-300 mb-3">Monthly Projections</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left py-2 text-slate-400 font-medium">Period</th>
                      <th className="text-right py-2 text-slate-400 font-medium">Projected</th>
                      <th className="text-right py-2 text-slate-400 font-medium">Range (95%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forecast.revenueForecast.forecast.map((f, i) => (
                      <tr key={f.period} className="border-b border-slate-700/50">
                        <td className="py-2 text-white flex items-center gap-2">
                          <Calendar size={14} className="text-slate-400" />
                          {f.period}
                        </td>
                        <td className="py-2 text-right font-mono text-emerald-400">
                          {formatCurrency(f.value)}
                        </td>
                        <td className="py-2 text-right text-slate-400 text-xs">
                          {formatCurrency(f.confidence.low)} - {formatCurrency(f.confidence.high)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Cost Trend Analysis */}
        {forecast && (
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                <BarChart3 size={20} className="text-amber-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Cost Trend Analysis</h2>
                <p className="text-sm text-slate-400">Projected monthly costs</p>
              </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-2 gap-4 mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <div>
                <p className="text-xs text-slate-400 uppercase">Average Cost</p>
                <p className="text-xl font-bold text-white">
                  {formatCurrency(forecast.costTrendAnalysis.summary.averageCost)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase">Cost Growth</p>
                <p className={`text-xl font-bold ${forecast.costTrendAnalysis.summary.costGrowthRate <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatPercent(forecast.costTrendAnalysis.summary.costGrowthRate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase">Projected Total ({forecastPeriods}mo)</p>
                <p className="text-xl font-bold text-amber-400">
                  {formatCurrency(forecast.costTrendAnalysis.summary.projectedTotal)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase">Trend</p>
                <div className="flex items-center gap-2">
                  <TrendIcon trend={forecast.costTrendAnalysis.summary.trend} />
                  <span className="text-white capitalize">{forecast.costTrendAnalysis.summary.trend}</span>
                </div>
              </div>
            </div>

            {/* Major Cost Drivers */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-slate-300 mb-2">Major Cost Drivers</h3>
              <div className="flex flex-wrap gap-2">
                {forecast.costTrendAnalysis.summary.majorCostDrivers.map((driver, i) => (
                  <span key={i} className="badge bg-amber-500/20 text-amber-300 border-amber-500/30">
                    {driver}
                  </span>
                ))}
              </div>
            </div>

            {/* Monthly Projections Table */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-slate-300 mb-3">Monthly Projections</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left py-2 text-slate-400 font-medium">Period</th>
                      <th className="text-right py-2 text-slate-400 font-medium">Projected</th>
                      <th className="text-right py-2 text-slate-400 font-medium">Range (95%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forecast.costTrendAnalysis.forecast.map((f, i) => (
                      <tr key={f.period} className="border-b border-slate-700/50">
                        <td className="py-2 text-white flex items-center gap-2">
                          <Calendar size={14} className="text-slate-400" />
                          {f.period}
                        </td>
                        <td className="py-2 text-right font-mono text-amber-400">
                          {formatCurrency(f.value)}
                        </td>
                        <td className="py-2 text-right text-slate-400 text-xs">
                          {formatCurrency(f.confidence.low)} - {formatCurrency(f.confidence.high)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Profitability Forecast */}
      {forecast && (
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
              <PieChart size={20} className="text-violet-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Profitability Forecast</h2>
              <p className="text-sm text-slate-400">Projected profit margins and break-even analysis</p>
            </div>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-xs text-slate-400 uppercase mb-1">Avg Margin</p>
              <p className="text-2xl font-bold text-white">
                {forecast.profitabilityForecast.summary.averageMargin.toFixed(1)}%
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-xs text-slate-400 uppercase mb-1">Projected Margin</p>
              <p className={`text-2xl font-bold ${
                forecast.profitabilityForecast.summary.projectedMargin >= forecast.profitabilityForecast.summary.averageMargin
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}>
                {forecast.profitabilityForecast.summary.projectedMargin.toFixed(1)}%
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-xs text-slate-400 uppercase mb-1">Break-Even PAX</p>
              <p className="text-2xl font-bold text-sky-400">
                {forecast.profitabilityForecast.summary.breakEvenPoint}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-xs text-slate-400 uppercase mb-1">Trend</p>
              <div className="flex items-center gap-2 mt-1">
                <TrendIcon trend={forecast.profitabilityForecast.summary.trend} />
                <span className="text-lg font-semibold text-white capitalize">
                  {forecast.profitabilityForecast.summary.trend}
                </span>
              </div>
            </div>
          </div>

          {/* Profitability Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-2 text-slate-400 font-medium">Period</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Revenue</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Cost</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Profit</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Margin</th>
                </tr>
              </thead>
              <tbody>
                {forecast.profitabilityForecast.forecast.map((f) => (
                  <tr key={f.period} className="border-b border-slate-700/50">
                    <td className="py-2 text-white">{f.period}</td>
                    <td className="py-2 text-right font-mono text-emerald-400">{formatCurrency(f.revenue)}</td>
                    <td className="py-2 text-right font-mono text-amber-400">{formatCurrency(f.cost)}</td>
                    <td className={`py-2 text-right font-mono ${f.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatCurrency(f.profit)}
                    </td>
                    <td className="py-2 text-right">
                      <span className={`badge ${
                        f.margin >= 15 ? 'badge-success' : f.margin >= 10 ? 'badge-warning' : 'badge-danger'
                      }`}>
                        {f.margin.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Exchange Rate Impact */}
      {forecast && (
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-sky-500/20 flex items-center justify-center">
              <Zap size={20} className="text-sky-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Exchange Rate Sensitivity</h2>
              <p className="text-sm text-slate-400">Impact of exchange rate changes on costs and profits</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/20">
              <p className="text-xs text-slate-400 uppercase mb-1">Current Rate</p>
              <p className="text-2xl font-bold text-white">
                1 CNY = ฿{forecast.exchangeRateImpact.currentRate.toFixed(4)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/20">
              <p className="text-xs text-slate-400 uppercase mb-1">Projected Rate</p>
              <p className="text-2xl font-bold text-sky-400">
                1 CNY = ฿{forecast.exchangeRateImpact.projectedRate.toFixed(4)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/20">
              <p className="text-xs text-slate-400 uppercase mb-1">Rate Change</p>
              <p className={`text-2xl font-bold ${
                forecast.exchangeRateImpact.projectedRate > forecast.exchangeRateImpact.currentRate
                  ? 'text-rose-400'
                  : 'text-emerald-400'
              }`}>
                {((forecast.exchangeRateImpact.projectedRate - forecast.exchangeRateImpact.currentRate) / forecast.exchangeRateImpact.currentRate * 100).toFixed(2)}%
              </p>
            </div>
          </div>

          {/* Sensitivity Table */}
          <div className="overflow-x-auto">
            <h3 className="text-sm font-medium text-slate-300 mb-3">Sensitivity Analysis</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-2 text-slate-400 font-medium">Exchange Rate</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Cost Impact</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Profit Impact</th>
                </tr>
              </thead>
              <tbody>
                {forecast.exchangeRateImpact.sensitivity.map((s, i) => {
                  const isCurrent = Math.abs(s.rate - forecast.exchangeRateImpact.currentRate) < 0.05;
                  return (
                    <tr key={i} className={`border-b border-slate-700/50 ${isCurrent ? 'bg-sky-500/10' : ''}`}>
                      <td className="py-2 text-white flex items-center gap-2">
                        {isCurrent && <span className="w-2 h-2 rounded-full bg-sky-400" />}
                        ฿{s.rate.toFixed(2)}
                        {isCurrent && <span className="text-xs text-sky-400">(Current)</span>}
                      </td>
                      <td className={`py-2 text-right font-mono ${s.costImpact > 0 ? 'text-rose-400' : s.costImpact < 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {s.costImpact > 0 ? '+' : ''}{formatCurrency(s.costImpact)}
                      </td>
                      <td className={`py-2 text-right font-mono ${s.profitImpact > 0 ? 'text-emerald-400' : s.profitImpact < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                        {s.profitImpact > 0 ? '+' : ''}{formatCurrency(s.profitImpact)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cost Component Breakdown */}
      {forecast && (
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
              <BarChart3 size={20} className="text-orange-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Cost Component Analysis</h2>
              <p className="text-sm text-slate-400">Individual cost trends and projections</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-2 text-slate-400 font-medium">Component</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Current Avg</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Monthly Change</th>
                  <th className="text-center py-2 text-slate-400 font-medium">Trend</th>
                  <th className="text-right py-2 text-slate-400 font-medium">Next Month</th>
                </tr>
              </thead>
              <tbody>
                {forecast.costTrendAnalysis.componentBreakdown.map((comp, i) => {
                  const currentAvg = comp.values.length > 0 
                    ? comp.values.reduce((a, b) => a + b, 0) / comp.values.length 
                    : 0;
                  const nextMonth = comp.forecast.length > 0 ? comp.forecast[0] : currentAvg;
                  
                  return (
                    <tr key={i} className="border-b border-slate-700/50">
                      <td className="py-2">
                        <div>
                          <p className="text-white font-medium">{comp.nameEn}</p>
                          <p className="text-xs text-slate-400">{comp.name}</p>
                        </div>
                      </td>
                      <td className="py-2 text-right font-mono text-white">
                        {formatCurrency(currentAvg)}
                      </td>
                      <td className={`py-2 text-right font-mono ${
                        comp.averageChange > 0 ? 'text-rose-400' : comp.averageChange < 0 ? 'text-emerald-400' : 'text-slate-400'
                      }`}>
                        {comp.averageChange > 0 ? '+' : ''}{comp.averageChange.toFixed(2)}%
                      </td>
                      <td className="py-2 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <TrendIcon trend={comp.trend} />
                          <span className="text-xs text-slate-400 capitalize">{comp.trend}</span>
                        </div>
                      </td>
                      <td className="py-2 text-right font-mono text-orange-400">
                        {formatCurrency(nextMonth)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Footer Note */}
      <div className="card bg-slate-800/30 border-slate-700/30">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-medium text-white mb-1">Forecast Disclaimer</h3>
            <p className="text-xs text-slate-400">
              These forecasts are based on historical patterns and statistical models. Actual results may vary due to 
              market conditions, seasonal factors, exchange rate fluctuations, and other external factors. Use these 
              projections as guidance for planning purposes only.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
