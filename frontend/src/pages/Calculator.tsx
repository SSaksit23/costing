import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Calculator as CalcIcon, 
  RefreshCw, 
  Save, 
  TrendingUp, 
  TrendingDown,
  Users,
  DollarSign,
  Percent,
  ChevronDown,
  AlertCircle,
  UserCheck,
  Ticket
} from 'lucide-react';
import { getTours, getTour, calculateQuotation, saveQuotation, getExchangeRate } from '../services/api';
import type { TourPackage, CalculationResult, CalculationResponse, TourLeaderCost } from '../types';

const PAX_TIERS = ['10+1', '15+1', '20+1', '25+1'];

export default function Calculator() {
  const { tourId } = useParams();
  const navigate = useNavigate();
  
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [selectedTourId, setSelectedTourId] = useState<string>(tourId || '');
  const [exchangeRate, setExchangeRate] = useState(5.0);
  const [sellingPrices, setSellingPrices] = useState<Record<string, number>>({
    '10+1': 0,
    '15+1': 0,
    '20+1': 0,
    '25+1': 0,
  });
  const [customerName, setCustomerName] = useState('');
  const [agentName, setAgentName] = useState('');
  const [notes, setNotes] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<CalculationResponse | null>(null);
  const [breakEvenPrices, setBreakEvenPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (tourId && tours.length > 0) {
      setSelectedTourId(tourId);
      handleCalculate(tourId);
    }
  }, [tourId, tours]);

  async function loadInitialData() {
    setLoading(true);
    const [toursResponse, rateResponse] = await Promise.all([
      getTours(),
      getExchangeRate(),
    ]);
    
    if (toursResponse.success && toursResponse.data) {
      setTours(toursResponse.data);
    }
    
    if (rateResponse.success && rateResponse.data) {
      setExchangeRate(rateResponse.data.rate);
    }
    
    setLoading(false);
  }

  async function handleCalculate(overrideTourId?: string) {
    const tid = overrideTourId || selectedTourId;
    if (!tid) return;
    
    setCalculating(true);
    const response = await calculateQuotation({
      tourId: tid,
      exchangeRate,
      sellingPrices,
    });
    
    if (response.success && response.data) {
      setResults(response.data);
      setBreakEvenPrices(response.data.breakEvenPrices);
      
      // Auto-fill selling prices if empty
      if (Object.values(sellingPrices).every(v => v === 0)) {
        const newPrices: Record<string, number> = {};
        for (const tier of PAX_TIERS) {
          // Set selling price to break-even + 15% margin
          newPrices[tier] = Math.ceil(response.data.breakEvenPrices[tier] * 1.15 / 100) * 100;
        }
        setSellingPrices(newPrices);
      }
    }
    setCalculating(false);
  }

  async function handleSave() {
    if (!selectedTourId) return;
    
    setSaving(true);
    const response = await saveQuotation({
      tourId: selectedTourId,
      customerName,
      agentName,
      exchangeRate,
      sellingPrices,
      notes,
    });
    
    if (response.success) {
      alert('Quotation saved successfully!');
      navigate('/quotations');
    } else {
      alert('Failed to save quotation');
    }
    setSaving(false);
  }

  function handlePriceChange(tier: string, value: string) {
    setSellingPrices(prev => ({
      ...prev,
      [tier]: parseFloat(value) || 0,
    }));
  }

  function applyBreakEvenPrice(tier: string, margin: number = 15) {
    const breakEven = breakEvenPrices[tier] || 0;
    const newPrice = Math.ceil(breakEven * (1 + margin / 100) / 100) * 100;
    setSellingPrices(prev => ({
      ...prev,
      [tier]: newPrice,
    }));
  }

  const selectedTour = tours.find(t => t.id === selectedTourId);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold gradient-text">Cost Calculator</h1>
          <p className="text-slate-400 mt-1">Calculate tour pricing and profitability</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel - Input */}
        <div className="lg:col-span-1 space-y-6">
          {/* Tour Selection */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Select Tour</h2>
            <div className="relative">
              <select
                value={selectedTourId}
                onChange={(e) => setSelectedTourId(e.target.value)}
                className="w-full appearance-none pr-10"
                disabled={loading}
              >
                <option value="">Select a tour package...</option>
                {tours.map(tour => (
                  <option key={tour.id} value={tour.id}>
                    {tour.code} - {tour.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
            </div>
            
            {selectedTour && (
              <div className="mt-4 p-3 rounded-lg bg-slate-800/50 text-sm">
                <p className="text-slate-400">Destination: <span className="text-white">{selectedTour.destination}</span></p>
                <p className="text-slate-400">Duration: <span className="text-white">{selectedTour.duration} days</span></p>
                <p className="text-slate-400">Airline: <span className="text-white">{selectedTour.airline || 'N/A'}</span></p>
              </div>
            )}
          </div>

          {/* Exchange Rate */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Exchange Rate</h2>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">1 RMB =</span>
              <input
                type="number"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 0)}
                step="0.01"
                className="w-24 text-center"
              />
              <span className="text-slate-400">THB</span>
            </div>
          </div>

          {/* Selling Prices */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Selling Prices (per person)</h2>
            <div className="space-y-3">
              {PAX_TIERS.map(tier => (
                <div key={tier} className="flex items-center gap-3">
                  <div className="w-16 text-sm text-slate-400">{tier}</div>
                  <div className="flex-1 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">฿</span>
                    <input
                      type="number"
                      value={sellingPrices[tier] || ''}
                      onChange={(e) => handlePriceChange(tier, e.target.value)}
                      placeholder="0"
                      className="w-full pl-8"
                    />
                  </div>
                  <button
                    onClick={() => applyBreakEvenPrice(tier)}
                    className="btn-ghost px-2 py-1 text-xs"
                    title="Set to break-even + 15%"
                  >
                    Auto
                  </button>
                </div>
              ))}
            </div>
            {Object.keys(breakEvenPrices).length > 0 && (
              <div className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="text-amber-400 mt-0.5" />
                  <div className="text-xs text-amber-400">
                    <p className="font-medium">Break-even prices:</p>
                    {PAX_TIERS.map(tier => (
                      <p key={tier}>
                        {tier}: ฿{breakEvenPrices[tier]?.toLocaleString() || '0'}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Customer Info */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Customer Info (Optional)</h2>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Customer Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full"
              />
              <input
                type="text"
                placeholder="Agent Name"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                className="w-full"
              />
              <textarea
                placeholder="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full resize-none"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => handleCalculate()}
              disabled={!selectedTourId || calculating}
              className="btn-primary flex-1"
            >
              {calculating ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : (
                <CalcIcon size={18} />
              )}
              Calculate
            </button>
            <button
              onClick={handleSave}
              disabled={!results || saving}
              className="btn-secondary"
            >
              {saving ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}
              Save
            </button>
          </div>
        </div>

        {/* Right Panel - Results */}
        <div className="lg:col-span-2">
          {calculating ? (
            <div className="card flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-12 h-12 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-slate-400">Calculating...</p>
              </div>
            </div>
          ) : results ? (
            <div className="space-y-6">
              {/* Summary */}
              <div className="card">
                <h2 className="text-lg font-semibold text-white mb-4">Summary</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-slate-800/50">
                    <p className="text-xs text-slate-400 mb-1">Tour Code</p>
                    <p className="font-semibold text-white">{results.tour.code}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-800/50">
                    <p className="text-xs text-slate-400 mb-1">Duration</p>
                    <p className="font-semibold text-white">{results.tour.duration} days</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-800/50">
                    <p className="text-xs text-slate-400 mb-1">Cost Range</p>
                    <p className="font-semibold text-white">{results.summary.costRange}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-sky-500/20 border border-sky-500/30">
                    <p className="text-xs text-sky-400 mb-1">Recommended</p>
                    <p className="font-semibold text-white">{results.summary.recommendedTier}</p>
                  </div>
                </div>
              </div>

              {/* Results by Tier */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.results.map((result) => (
                  <ResultCard key={result.paxTier} result={result} />
                ))}
              </div>

              {/* Tour Leader & Penalty Info */}
              {(results.tourLeaderCosts?.length > 0 || results.penaltyPerPax > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Tour Leader Costs (Shared Costs) */}
                  {results.tourLeaderCosts?.length > 0 && (
                    <div className="card border border-violet-500/30">
                      <div className="flex items-center gap-2 mb-4">
                        <UserCheck size={20} className="text-violet-400" />
                        <h3 className="font-semibold text-white">Tour Leader Costs (Shared)</h3>
                      </div>
                      <div className="space-y-2 text-sm">
                        {results.tourLeaderCosts.map((cost: TourLeaderCost, idx: number) => (
                          <div key={idx} className="flex justify-between items-center">
                            <span className="text-slate-400">{cost.nameEn || cost.name}</span>
                            <span className="font-mono text-white">
                              {cost.currency === 'RMB' ? '¥' : '฿'}{cost.amount.toLocaleString()}
                              {cost.isPerDay && <span className="text-xs text-slate-500">/day</span>}
                            </span>
                          </div>
                        ))}
                        <div className="pt-2 border-t border-slate-700/50 flex justify-between items-center">
                          <span className="text-slate-300 font-medium">Total (per tier)</span>
                          <span className="font-mono text-violet-400 font-semibold">
                            ฿{results.results[0]?.costs.tourLeaderShared?.toLocaleString() || '0'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Ticket Penalty */}
                  {results.penaltyPerPax > 0 && (
                    <div className="card border border-rose-500/30">
                      <div className="flex items-center gap-2 mb-4">
                        <Ticket size={20} className="text-rose-400" />
                        <h3 className="font-semibold text-white">Ticket Penalty</h3>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Penalty per PAX (RMB)</span>
                          <span className="font-mono text-rose-400">
                            ¥{results.penaltyPerPax.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Penalty per PAX (THB)</span>
                          <span className="font-mono text-white">
                            ฿{(results.penaltyPerPax * results.exchangeRate).toLocaleString()}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-slate-700/50">
                          <p className="text-xs text-slate-500">
                            Penalty cost is included in the total cost calculation per tier
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Detailed Comparison Table */}
              <div className="card overflow-hidden">
                <h2 className="text-lg font-semibold text-white mb-4">Detailed Comparison</h2>
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Metric</th>
                        {PAX_TIERS.map(tier => (
                          <th key={tier} className="text-center">{tier}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="font-medium text-white">Total Cost</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className="text-center font-mono">
                            ฿{r.costs.total.toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="font-medium text-white">Cost/Person</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className="text-center font-mono">
                            ฿{r.costs.perPerson.toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      {/* Tour Leader Shared Cost Row */}
                      <tr>
                        <td className="font-medium text-violet-400">TL Shared Cost</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className="text-center font-mono text-violet-400">
                            ฿{(r.costs.tourLeaderShared || 0).toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      {/* Penalty Cost Row */}
                      <tr>
                        <td className="font-medium text-rose-400">Penalty Cost</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className="text-center font-mono text-rose-400">
                            ฿{(r.costs.penalty || 0).toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="font-medium text-white">Selling Price</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className="text-center font-mono text-sky-400">
                            ฿{r.revenue.sellingPrice.toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="font-medium text-white">Total Revenue</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className="text-center font-mono">
                            ฿{r.revenue.total.toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="font-medium text-white">Total Commission</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className="text-center font-mono text-amber-400">
                            ฿{r.commissions.total.toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      <tr className="bg-slate-800/30">
                        <td className="font-medium text-white">Net Profit</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className={`text-center font-mono font-semibold ${
                            r.profit.net >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}>
                            ฿{r.profit.net.toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      <tr className="bg-slate-800/30">
                        <td className="font-medium text-white">Profit Margin</td>
                        {results.results.map(r => (
                          <td key={r.paxTier} className="text-center">
                            <span className={`badge ${
                              r.profit.margin >= 10 ? 'badge-success' :
                              r.profit.margin >= 0 ? 'badge-warning' : 'badge-danger'
                            }`}>
                              {r.profit.margin.toFixed(1)}%
                            </span>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="card flex items-center justify-center py-20">
              <div className="text-center">
                <CalcIcon size={48} className="mx-auto text-slate-600 mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Ready to Calculate</h3>
                <p className="text-slate-400">
                  Select a tour and enter selling prices to see results
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultCard({ result }: { result: CalculationResult }) {
  const isProfit = result.profit.net >= 0;
  
  return (
    <div className={`card border ${
      isProfit ? 'border-emerald-500/30' : 'border-rose-500/30'
    }`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Users size={18} className="text-slate-400" />
          <span className="font-semibold text-white">{result.paxTier}</span>
          <span className="text-sm text-slate-500">({result.passengers} pax)</span>
        </div>
        {isProfit ? (
          <TrendingUp size={20} className="text-emerald-400" />
        ) : (
          <TrendingDown size={20} className="text-rose-400" />
        )}
      </div>
      
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <div className="flex items-center gap-1 text-slate-400 mb-1">
            <DollarSign size={14} />
            Cost/Person
          </div>
          <p className="font-mono font-semibold text-white">
            ฿{result.costs.perPerson.toLocaleString()}
          </p>
        </div>
        <div>
          <div className="flex items-center gap-1 text-slate-400 mb-1">
            <DollarSign size={14} />
            Revenue
          </div>
          <p className="font-mono font-semibold text-white">
            ฿{result.revenue.total.toLocaleString()}
          </p>
        </div>
        <div>
          <div className="flex items-center gap-1 text-slate-400 mb-1">
            <Percent size={14} />
            Commission
          </div>
          <p className="font-mono font-semibold text-amber-400">
            ฿{result.commissions.total.toLocaleString()}
          </p>
        </div>
        <div>
          <div className="flex items-center gap-1 text-slate-400 mb-1">
            {isProfit ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            Net Profit
          </div>
          <p className={`font-mono font-semibold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
            ฿{result.profit.net.toLocaleString()}
          </p>
        </div>
      </div>
      
      <div className="mt-4 pt-4 border-t border-slate-700/50 flex items-center justify-between">
        <span className="text-sm text-slate-400">Profit Margin</span>
        <span className={`badge ${
          result.profit.margin >= 10 ? 'badge-success' :
          result.profit.margin >= 0 ? 'badge-warning' : 'badge-danger'
        }`}>
          {result.profit.margin.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}
