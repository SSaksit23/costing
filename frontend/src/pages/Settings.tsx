import { useEffect, useState } from 'react';
import { 
  Settings as SettingsIcon, 
  DollarSign,
  Save,
  RefreshCw,
  History,
  TrendingUp,
  Calendar,
  Globe,
  CloudDownload,
  CheckCircle,
  AlertCircle,
  Zap
} from 'lucide-react';
import { getExchangeRate, getExchangeRateHistory, updateExchangeRate, fetchLiveExchangeRate, syncExchangeRate } from '../services/api';
import type { ExchangeRate } from '../types';

export default function Settings() {
  const [currentRate, setCurrentRate] = useState<ExchangeRate | null>(null);
  const [rateHistory, setRateHistory] = useState<ExchangeRate[]>([]);
  const [newRate, setNewRate] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [liveRate, setLiveRate] = useState<{
    rate: number;
    lastUpdate: string;
    nextUpdate: string;
    source: string;
  } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const [rateResponse, historyResponse] = await Promise.all([
      getExchangeRate(),
      getExchangeRateHistory(),
    ]);
    
    if (rateResponse.success && rateResponse.data) {
      setCurrentRate(rateResponse.data);
      setNewRate(rateResponse.data.rate.toString());
    }
    
    if (historyResponse.success && historyResponse.data) {
      setRateHistory(historyResponse.data);
    }
    
    setLoading(false);
  }

  async function handleUpdateRate() {
    const rate = parseFloat(newRate);
    if (isNaN(rate) || rate <= 0) {
      alert('Please enter a valid rate');
      return;
    }
    
    setSaving(true);
    const response = await updateExchangeRate({ rate });
    
    if (response.success) {
      await loadData();
      alert('Exchange rate updated successfully!');
    } else {
      alert('Failed to update exchange rate');
    }
    setSaving(false);
  }

  async function handleFetchLiveRate() {
    setSyncing(true);
    setApiError(null);
    setLiveRate(null);
    
    try {
      const response = await fetchLiveExchangeRate();
      
      if (response.success && response.data) {
        setLiveRate({
          rate: response.data.rate,
          lastUpdate: response.data.lastUpdate,
          nextUpdate: response.data.nextUpdate,
          source: response.data.source,
        });
        setNewRate(response.data.rate.toString());
      } else {
        setApiError('Failed to fetch live exchange rate');
      }
    } catch (error) {
      setApiError('Error connecting to ExchangeRate-API');
    }
    
    setSyncing(false);
  }

  async function handleSyncRate() {
    setSyncing(true);
    setApiError(null);
    
    try {
      const response = await syncExchangeRate();
      
      if (response.success && response.data) {
        setLiveRate({
          rate: response.data.rate,
          lastUpdate: response.data.lastUpdate,
          nextUpdate: response.data.nextUpdate,
          source: response.data.source,
        });
        await loadData();
        alert(`Exchange rate synced: ฿${response.data.rate.toFixed(4)} per 1 RMB`);
      } else {
        setApiError('Failed to sync exchange rate');
      }
    } catch (error) {
      setApiError('Error syncing with ExchangeRate-API');
    }
    
    setSyncing(false);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold gradient-text">Settings</h1>
        <p className="text-slate-400 mt-1">Manage application settings and exchange rates</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Exchange Rate Card */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <DollarSign size={20} className="text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Exchange Rate</h2>
              <p className="text-sm text-slate-400">RMB to THB conversion rate</p>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {/* Current Rate Display */}
              <div className="p-6 rounded-xl bg-gradient-to-br from-emerald-500/10 to-green-600/10 border border-emerald-500/20 mb-6">
                <div className="text-center">
                  <p className="text-sm text-slate-400 mb-2">Current Rate</p>
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-2xl font-semibold text-white">1 RMB</span>
                    <TrendingUp size={24} className="text-emerald-400" />
                    <span className="text-3xl font-display font-bold text-emerald-400">
                      ฿{currentRate?.rate.toFixed(4)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    {(currentRate as any)?.source && (
                      <span className="text-sky-400">Source: {(currentRate as any).source} • </span>
                    )}
                    Last updated: {currentRate?.effectiveDate ? new Date(currentRate.effectiveDate).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Update Rate Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-2">New Rate</label>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">1 RMB =</span>
                    <input
                      type="number"
                      value={newRate}
                      onChange={(e) => setNewRate(e.target.value)}
                      step="0.0001"
                      min="0"
                      className="w-32 text-center"
                      placeholder="5.00"
                    />
                    <span className="text-slate-400">THB</span>
                  </div>
                </div>
                <button
                  onClick={handleUpdateRate}
                  disabled={saving}
                  className="btn-primary w-full"
                >
                  {saving ? (
                    <RefreshCw size={18} className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}
                  Update Rate Manually
                </button>
              </div>
            </>
          )}
        </div>

        {/* ExchangeRate-API Integration */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-sky-500/20 flex items-center justify-center">
              <Globe size={20} className="text-sky-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Live Exchange Rate</h2>
              <p className="text-sm text-slate-400">Powered by ExchangeRate-API</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Live Rate Preview */}
            {liveRate && (
              <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/20">
                <div className="flex items-center gap-2 text-sky-400 mb-3">
                  <CheckCircle size={18} />
                  <span className="text-sm font-medium">Live Rate Retrieved</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-slate-400">Rate</p>
                    <p className="font-mono font-semibold text-white text-lg">฿{liveRate.rate.toFixed(4)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Source</p>
                    <p className="text-slate-300">{liveRate.source}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-slate-400">Last Updated</p>
                    <p className="text-slate-300 text-xs">{liveRate.lastUpdate}</p>
                  </div>
                </div>
              </div>
            )}

            {/* API Error */}
            {apiError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <div className="flex items-center gap-2 text-rose-400">
                  <AlertCircle size={18} />
                  <span className="text-sm">{apiError}</span>
                </div>
              </div>
            )}

            {/* API Actions */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleFetchLiveRate}
                disabled={syncing}
                className="btn-ghost"
              >
                {syncing ? (
                  <RefreshCw size={18} className="animate-spin" />
                ) : (
                  <CloudDownload size={18} />
                )}
                Preview Rate
              </button>
              <button
                onClick={handleSyncRate}
                disabled={syncing}
                className="btn-secondary"
              >
                {syncing ? (
                  <RefreshCw size={18} className="animate-spin" />
                ) : (
                  <Zap size={18} />
                )}
                Sync & Save
              </button>
            </div>

            {/* API Info */}
            <div className="p-4 rounded-lg bg-slate-800/50 text-xs text-slate-400">
              <p className="mb-2">
                <strong className="text-slate-300">About ExchangeRate-API:</strong>
              </p>
              <ul className="space-y-1 list-disc list-inside">
                <li>Reliable exchange rate API since 2010</li>
                <li>CNY (Chinese Yuan/RMB) to THB conversion</li>
                <li>Updated automatically every 24 hours</li>
                <li>High uptime and fast response</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Rate History */}
        <div className="card lg:col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
              <History size={20} className="text-violet-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Rate History</h2>
              <p className="text-sm text-slate-400">Recent exchange rate changes</p>
            </div>
            <button onClick={loadData} className="ml-auto btn-ghost p-2">
              <RefreshCw size={18} />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : rateHistory.length > 0 ? (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th className="text-center">Rate (1 RMB → THB)</th>
                    <th className="text-center">Source</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rateHistory.map((rate, index) => (
                    <tr
                      key={rate.id}
                      className={index === 0 ? 'bg-emerald-500/5' : ''}
                    >
                      <td>
                        <div className="flex items-center gap-2">
                          <Calendar size={16} className="text-slate-400" />
                          <span className="text-slate-300">
                            {new Date(rate.effectiveDate).toLocaleDateString('en-GB', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                      </td>
                      <td className="text-center">
                        <span className="font-mono font-semibold text-white">
                          ฿{rate.rate.toFixed(4)}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          (rate as any).source?.includes('ExchangeRate') 
                            ? 'bg-sky-500/20 text-sky-400'
                            : 'bg-slate-700 text-slate-400'
                        }`}>
                          {(rate as any).source || 'Manual'}
                        </span>
                      </td>
                      <td className="text-center">
                        {index === 0 && (
                          <span className="badge-success">Current</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <History size={32} className="mx-auto text-slate-600 mb-2" />
              <p className="text-slate-400">No rate history</p>
            </div>
          )}
        </div>
      </div>

      {/* System Info */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
            <SettingsIcon size={20} className="text-amber-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">System Information</h2>
            <p className="text-sm text-slate-400">Application details and status</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-slate-800/50">
            <p className="text-sm text-slate-400 mb-1">Version</p>
            <p className="font-mono text-white">1.0.0</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-800/50">
            <p className="text-sm text-slate-400 mb-1">Database</p>
            <p className="text-emerald-400">Connected (SQLite)</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-800/50">
            <p className="text-sm text-slate-400 mb-1">API Status</p>
            <p className="text-emerald-400">Online</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-800/50">
            <p className="text-sm text-slate-400 mb-1">Exchange Rate API</p>
            <p className="text-sky-400">ExchangeRate-API</p>
          </div>
        </div>
      </div>
    </div>
  );
}
