import { useRef, useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import jspreadsheet, { JspreadsheetInstance, CellValue } from 'jspreadsheet-ce';
import 'jspreadsheet-ce/dist/jspreadsheet.css';
import 'jsuites/dist/jsuites.css';
import { 
  Calculator, 
  RefreshCw, 
  Save, 
  FileSpreadsheet,
  Download,
  ArrowLeft,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { getTours, getTour, calculateQuotation, saveQuotation, getExchangeRate } from '../services/api';
import type { TourPackage, CalculationResponse } from '../types';

export default function SpreadsheetCalculator() {
  const { tourId } = useParams();
  const navigate = useNavigate();
  
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [selectedTour, setSelectedTour] = useState<TourPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<CalculationResponse | null>(null);
  const [currentExchangeRate, setCurrentExchangeRate] = useState(4.7);
  
  // Spreadsheet refs
  const costInputRef = useRef<HTMLDivElement>(null);
  const tlCostRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  
  const costInstance = useRef<JspreadsheetInstance[] | null>(null);
  const tlCostInstance = useRef<JspreadsheetInstance[] | null>(null);
  const pricingInstance = useRef<JspreadsheetInstance[] | null>(null);
  const resultsInstance = useRef<JspreadsheetInstance[] | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (tourId && tours.length > 0) {
      loadTourData(tourId);
    }
  }, [tourId, tours]);

  // Initialize spreadsheets when selectedTour changes
  useEffect(() => {
    if (selectedTour) {
      // Use setTimeout to ensure DOM is ready
      const timer = setTimeout(() => {
        initializeSpreadsheets(selectedTour);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [selectedTour]);

  async function loadInitialData() {
    setLoading(true);
    const [toursRes, rateRes] = await Promise.all([
      getTours(),
      getExchangeRate(),
    ]);
    
    if (toursRes.success && toursRes.data) {
      setTours(toursRes.data);
    }
    if (rateRes.success && rateRes.data) {
      setCurrentExchangeRate(rateRes.data.rate);
    }
    setLoading(false);
  }

  async function loadTourData(id: string) {
    const response = await getTour(id);
    if (response.success && response.data) {
      setSelectedTour(response.data);
      // Spreadsheets will be initialized by the useEffect
    }
  }

  function initializeSpreadsheets(tour: TourPackage) {
    // Initialize Cost Components spreadsheet
    if (costInputRef.current) {
      if (costInstance.current) jspreadsheet.destroy(costInputRef.current);
      
      const costData = tour.costComponents?.map(c => [
        c.name,
        c.nameEn,
        c.amount,
        c.currency,
        c.notes || '',
      ]) || [
        ['ตั๋ว + แลนด์', 'Air Ticket + Land', 16500, 'THB', 'แลนด์ 16500'],
        ['โฆษณา', 'Advertising', 0, 'THB', ''],
        ['ประกัน', 'Insurance', 300, 'THB', ''],
        ['ทิปไกด์+คนขับ', 'Guide & Driver Tips', 564, 'THB', '5 days x 30 RMB'],
        ['ค่าใช้จ่ายออฟฟิส', 'Office Expenses', 0, 'THB', ''],
        ['ทิปหัวหน้าทัวร์', 'Tour Leader Tips', 200, 'THB', '4 days x 50 THB'],
        ['คอม OP+SALE', 'OP & Sales Commission', 0, 'THB', ''],
        ['VAT', 'VAT', 4, '%', 'Percentage'],
        ['Penalty/PAX', 'Penalty per PAX', 550, 'RMB', ''],
      ];

      costInstance.current = jspreadsheet(costInputRef.current, {
        worksheets: [{
          data: costData,
          columns: [
            { title: 'รายการ (Thai)', type: 'text', width: 130 },
            { title: 'Item (English)', type: 'text', width: 150 },
            { title: 'Amount', type: 'numeric', width: 100, mask: '#,##0.00' },
            { title: 'Unit', type: 'dropdown', width: 70, source: ['THB', 'RMB', '%'] },
            { title: 'Notes', type: 'text', width: 150 },
          ],
          minDimensions: [5, 10],
          columnSorting: false,
        }],
      });
    }

    // Initialize Tour Leader Costs spreadsheet
    if (tlCostRef.current) {
      if (tlCostInstance.current) jspreadsheet.destroy(tlCostRef.current);
      
      const tlData = tour.tourLeaderCosts?.map(c => [
        c.name,
        c.nameEn,
        c.amount,
        c.formula || '',
      ]) || [
        ['ตั๋วเครื่องบิน (TL)', 'Air Ticket (TL)', 0, 'ค่าตั๋ว (บาท) + YQ'],
        ['ประกัน (TL)', 'Insurance (TL)', 300, ''],
        ['ส่งทัวร์', 'Sending Fee', 1000, ''],
        ['เบี้ยเลี้ยง', 'Daily Allowance', 7500, '5 วัน x 2,500 บาท'],
        ['แท็กซี่', 'Taxi', 800, ''],
        ['ซื้อของ', 'Shopping/Gifts', 250, '5 วัน x 50 บาท'],
      ];

      tlCostInstance.current = jspreadsheet(tlCostRef.current, {
        worksheets: [{
          data: tlData,
          columns: [
            { title: 'รายการ (Thai)', type: 'text', width: 130 },
            { title: 'Item (English)', type: 'text', width: 130 },
            { title: 'Amount (THB)', type: 'numeric', width: 110, mask: '#,##0.00' },
            { title: 'Formula/Notes', type: 'text', width: 150 },
          ],
          minDimensions: [4, 6],
          columnSorting: false,
        }],
      });
    }

    // Initialize Pricing spreadsheet
    if (pricingRef.current) {
      if (pricingInstance.current) jspreadsheet.destroy(pricingRef.current);
      
      pricingInstance.current = jspreadsheet(pricingRef.current, {
        worksheets: [{
          data: [
            ['Exchange Rate (RMB→THB)', currentExchangeRate, ''],
            ['', '', ''],
            ['Selling Price 10+1', 19900, 'THB'],
            ['Selling Price 15+1', 18900, 'THB'],
            ['Selling Price 20+1', 17900, 'THB'],
            ['Selling Price 25+1', 16900, 'THB'],
            ['', '', ''],
            ['คอมพิเศษ (Special)', 1000, 'THB'],
            ['คอม Agent', 0, 'THB'],
            ['คอม Sale', 0, 'THB'],
          ],
          columns: [
            { title: 'Item', type: 'text', width: 180 },
            { title: 'Value', type: 'numeric', width: 100, mask: '#,##0.00' },
            { title: 'Unit', type: 'text', width: 60 },
          ],
          minDimensions: [3, 10],
          columnSorting: false,
        }],
      });
    }
  }

  async function handleCalculate() {
    if (!selectedTour) return;
    
    setCalculating(true);
    
    // Get pricing data from spreadsheet
    const pricingData = pricingInstance.current?.[0]?.getData() || [];
    const exchangeRate = parseFloat(String(pricingData[0]?.[1])) || currentExchangeRate;
    
    const sellingPrices = {
      '10+1': parseFloat(String(pricingData[2]?.[1])) || 0,
      '15+1': parseFloat(String(pricingData[3]?.[1])) || 0,
      '20+1': parseFloat(String(pricingData[4]?.[1])) || 0,
      '25+1': parseFloat(String(pricingData[5]?.[1])) || 0,
    };

    const response = await calculateQuotation({
      tourId: selectedTour.id,
      exchangeRate,
      sellingPrices,
    });
    
    if (response.success && response.data) {
      setResults(response.data);
      updateResultsSpreadsheet(response.data);
    }
    
    setCalculating(false);
  }

  function updateResultsSpreadsheet(data: CalculationResponse) {
    if (!resultsRef.current) return;
    if (resultsInstance.current) jspreadsheet.destroy(resultsRef.current);

    const tiers = ['10+1', '15+1', '20+1', '25+1'];
    const resultsData: CellValue[][] = [
      ['Metric', ...tiers],
      ['Passengers', ...data.results.map(r => r.passengers)],
      ['Total Cost', ...data.results.map(r => r.costs.total)],
      ['Cost/Person', ...data.results.map(r => r.costs.perPerson)],
      ['TL Shared Cost', ...data.results.map(r => r.costs.tourLeaderShared || 0)],
      ['Penalty Cost', ...data.results.map(r => r.costs.penalty || 0)],
      ['Selling Price', ...data.results.map(r => r.revenue.sellingPrice)],
      ['Total Revenue', ...data.results.map(r => r.revenue.total)],
      ['Total Commission', ...data.results.map(r => r.commissions.total)],
      ['Gross Profit', ...data.results.map(r => r.profit.gross)],
      ['Net Profit', ...data.results.map(r => r.profit.net)],
      ['Profit Margin (%)', ...data.results.map(r => r.profit.margin.toFixed(1))],
    ];

    resultsInstance.current = jspreadsheet(resultsRef.current, {
      worksheets: [{
        data: resultsData,
        columns: [
          { title: 'Metric', type: 'text', width: 140, readOnly: true },
          { title: '10+1', type: 'numeric', width: 100, mask: '#,##0', readOnly: true },
          { title: '15+1', type: 'numeric', width: 100, mask: '#,##0', readOnly: true },
          { title: '20+1', type: 'numeric', width: 100, mask: '#,##0', readOnly: true },
          { title: '25+1', type: 'numeric', width: 100, mask: '#,##0', readOnly: true },
        ],
        columnSorting: false,
        allowInsertRow: false,
        allowDeleteRow: false,
        allowInsertColumn: false,
        allowDeleteColumn: false,
      }],
    });
  }

  async function handleSave() {
    if (!selectedTour || !results) return;
    
    setSaving(true);
    const pricingData = pricingInstance.current?.[0]?.getData() || [];
    
    const response = await saveQuotation({
      tourId: selectedTour.id,
      exchangeRate: parseFloat(String(pricingData[0]?.[1])) || currentExchangeRate,
      sellingPrices: {
        '10+1': parseFloat(String(pricingData[2]?.[1])) || 0,
        '15+1': parseFloat(String(pricingData[3]?.[1])) || 0,
        '20+1': parseFloat(String(pricingData[4]?.[1])) || 0,
        '25+1': parseFloat(String(pricingData[5]?.[1])) || 0,
      },
    });
    
    if (response.success) {
      alert('Quotation saved successfully!');
      navigate('/quotations');
    } else {
      alert('Failed to save quotation');
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/calculator')} className="btn-ghost p-2">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-display font-bold gradient-text flex items-center gap-3">
              <FileSpreadsheet className="text-emerald-400" />
              Spreadsheet Calculator
            </h1>
            <p className="text-slate-400 mt-1">Excel-style editing for tour costing</p>
          </div>
        </div>
        
        <div className="flex gap-3">
          <button onClick={handleCalculate} disabled={!selectedTour || calculating} className="btn-primary">
            {calculating ? <RefreshCw size={18} className="animate-spin" /> : <Calculator size={18} />}
            Calculate
          </button>
          <button onClick={handleSave} disabled={!results || saving} className="btn-secondary">
            {saving ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
            Save
          </button>
        </div>
      </div>

      {/* Tour Selection */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Select Tour Package</h2>
        <select
          value={selectedTour?.id || ''}
          onChange={(e) => {
            const tour = tours.find(t => t.id === e.target.value);
            if (tour) {
              setSelectedTour(tour);
              setResults(null);
              // Spreadsheets will be initialized by the useEffect
            }
          }}
          className="w-full md:w-96"
        >
          <option value="">Select a tour...</option>
          {tours.map(tour => (
            <option key={tour.id} value={tour.id}>
              {tour.code} - {tour.name}
            </option>
          ))}
        </select>
        
        {selectedTour && (
          <div className="mt-4 flex gap-4 text-sm text-slate-400">
            <span>📍 {selectedTour.destination}</span>
            <span>📅 {selectedTour.duration} days</span>
            <span>✈️ {selectedTour.airline || 'N/A'}</span>
          </div>
        )}
      </div>

      {selectedTour && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost Components */}
          <div className="card">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Cost Components (Per Person)
            </h3>
            <div ref={costInputRef} className="spreadsheet-dark rounded-lg overflow-hidden" />
          </div>

          {/* Tour Leader Costs */}
          <div className="card">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-500" />
              Tour Leader Costs (Shared)
            </h3>
            <div ref={tlCostRef} className="spreadsheet-dark rounded-lg overflow-hidden" />
          </div>

          {/* Pricing & Settings */}
          <div className="card">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Pricing & Commissions
            </h3>
            <div ref={pricingRef} className="spreadsheet-dark rounded-lg overflow-hidden" />
          </div>

          {/* Results */}
          <div className="card">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Calculation Results
            </h3>
            {results ? (
              <div ref={resultsRef} className="spreadsheet-dark rounded-lg overflow-hidden" />
            ) : (
              <div className="flex items-center justify-center h-48 text-slate-500">
                <div className="text-center">
                  <Calculator size={32} className="mx-auto mb-2 opacity-50" />
                  <p>Click "Calculate" to see results</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Profit Summary Cards */}
      {results && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {results.results.map(r => {
            const isProfit = r.profit.net >= 0;
            return (
              <div
                key={r.paxTier}
                className={`card p-4 border ${isProfit ? 'border-emerald-500/30' : 'border-rose-500/30'}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-white">{r.paxTier}</span>
                  {isProfit ? (
                    <TrendingUp size={18} className="text-emerald-400" />
                  ) : (
                    <TrendingDown size={18} className="text-rose-400" />
                  )}
                </div>
                <p className={`text-2xl font-display font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ฿{r.profit.net.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Margin: {r.profit.margin.toFixed(1)}%
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Spreadsheet Styles - Aggressive dark theme */}
      <style>{`
        /* Base table styling */
        .spreadsheet-dark,
        .spreadsheet-dark * {
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
        }
        
        /* Target jspreadsheet table directly */
        .spreadsheet-dark table,
        .spreadsheet-dark .jss,
        .spreadsheet-dark .jexcel,
        .spreadsheet-dark .jexcel_container,
        .spreadsheet-dark .jexcel_content {
          background-color: #0f172a !important;
          color: #f1f5f9 !important;
          border-collapse: collapse !important;
        }
        
        /* Header cells */
        .spreadsheet-dark table thead td,
        .spreadsheet-dark table thead th,
        .spreadsheet-dark .jss thead td,
        .spreadsheet-dark .jexcel thead td,
        .spreadsheet-dark .jss_header,
        .spreadsheet-dark .jexcel_header {
          background-color: #1e3a5f !important;
          color: #ffffff !important;
          font-weight: 700 !important;
          border: 1px solid #334155 !important;
          font-size: 12px !important;
          padding: 10px 8px !important;
          text-align: center !important;
        }
        
        /* Body cells - ALL of them */
        .spreadsheet-dark table tbody td,
        .spreadsheet-dark .jss tbody td,
        .spreadsheet-dark .jexcel tbody td,
        .spreadsheet-dark td {
          background-color: #0f172a !important;
          color: #f1f5f9 !important;
          border: 1px solid #334155 !important;
          font-size: 13px !important;
          padding: 8px 6px !important;
        }
        
        /* Row number column */
        .spreadsheet-dark table tbody tr td:first-child,
        .spreadsheet-dark .jss tbody tr td:first-child,
        .spreadsheet-dark .jexcel tbody tr td:first-child,
        .spreadsheet-dark .jss_row,
        .spreadsheet-dark .jexcel_row {
          background-color: #1e3a5f !important;
          color: #94a3b8 !important;
          font-weight: 600 !important;
          text-align: center !important;
          width: 50px !important;
        }
        
        /* Hover state */
        .spreadsheet-dark table tbody td:hover,
        .spreadsheet-dark .jss tbody td:hover,
        .spreadsheet-dark .jexcel tbody td:hover {
          background-color: #1e293b !important;
        }
        
        /* Selected cell */
        .spreadsheet-dark td.highlight,
        .spreadsheet-dark td.selected,
        .spreadsheet-dark .highlight,
        .spreadsheet-dark .selected {
          background-color: #0ea5e9 !important;
          color: #ffffff !important;
        }
        
        /* Input fields when editing */
        .spreadsheet-dark input,
        .spreadsheet-dark textarea,
        .spreadsheet-dark .jss input,
        .spreadsheet-dark .jexcel input {
          background-color: #020617 !important;
          color: #f1f5f9 !important;
          border: 2px solid #0ea5e9 !important;
          border-radius: 4px !important;
          padding: 4px 8px !important;
          font-size: 13px !important;
        }
        
        /* Dropdown */
        .spreadsheet-dark select,
        .spreadsheet-dark .jdropdown-container,
        .jdropdown-container {
          background-color: #0f172a !important;
          color: #f1f5f9 !important;
          border: 1px solid #334155 !important;
        }
        
        .spreadsheet-dark .jdropdown-item,
        .jdropdown-item {
          color: #f1f5f9 !important;
          background-color: #0f172a !important;
        }
        
        .spreadsheet-dark .jdropdown-item:hover,
        .spreadsheet-dark .jdropdown-selected,
        .jdropdown-item:hover,
        .jdropdown-selected {
          background-color: #1e293b !important;
        }
        
        /* Context menu */
        .jcontextmenu {
          background-color: #0f172a !important;
          border: 1px solid #334155 !important;
          box-shadow: 0 10px 40px rgba(0,0,0,0.6) !important;
        }
        
        .jcontextmenu > div {
          color: #f1f5f9 !important;
          padding: 10px 14px !important;
        }
        
        .jcontextmenu > div:hover {
          background-color: #1e293b !important;
        }
        
        /* Corner select all */
        .spreadsheet-dark .jss_selectall,
        .spreadsheet-dark .jexcel_selectall {
          background-color: #1e3a5f !important;
          border: 1px solid #334155 !important;
        }
        
        /* Scroll and container */
        .spreadsheet-dark .jss_container,
        .spreadsheet-dark .jexcel_container,
        .spreadsheet-dark > div {
          background-color: #0f172a !important;
        }
        
        /* Corner resize handle */
        .spreadsheet-dark .jss_corner,
        .spreadsheet-dark .jexcel_corner {
          background-color: #0ea5e9 !important;
        }
      `}</style>
    </div>
  );
}
