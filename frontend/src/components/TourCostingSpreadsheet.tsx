import { useRef, useEffect, useCallback, useState } from 'react';
import jspreadsheet, { JspreadsheetInstance } from 'jspreadsheet-ce';
import 'jspreadsheet-ce/dist/jspreadsheet.css';
import 'jsuites/dist/jsuites.css';
import { RefreshCw, Save, Calculator, Download } from 'lucide-react';

interface TourCostingData {
  // Tour Info
  tourCode: string;
  tourName: string;
  destination: string;
  duration: number;
  airline: string;
  
  // Exchange Rate
  exchangeRate: number;
  
  // Cost Components (per person)
  costComponents: {
    airTicketLand: number;
    advertising: number;
    insurance: number;
    guideDriverTip: number;
    officeExpense: number;
    tourLeaderTip: number;
    commissionOpSale: number;
    vat: number;
    penaltyPerPax: number;
  };
  
  // Tour Leader Costs (shared)
  tourLeaderCosts: {
    airTicket: number;
    insurance: number;
    sendingFee: number;
    allowance: number;
    taxi: number;
    shopping: number;
  };
  
  // Selling Prices
  sellingPrices: {
    '10+1': number;
    '15+1': number;
    '20+1': number;
    '25+1': number;
  };
  
  // Commission Rules
  commissions: {
    special: number;
    agent: number;
    sale: number;
  };
}

interface TourCostingSpreadsheetProps {
  initialData?: Partial<TourCostingData>;
  onCalculate?: (data: TourCostingData) => void;
  onSave?: (data: TourCostingData) => void;
}

export default function TourCostingSpreadsheet({
  initialData,
  onCalculate,
  onSave,
}: TourCostingSpreadsheetProps) {
  const infoRef = useRef<HTMLDivElement>(null);
  const costRef = useRef<HTMLDivElement>(null);
  const tlCostRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  
  const infoInstance = useRef<JspreadsheetInstance[] | null>(null);
  const costInstance = useRef<JspreadsheetInstance[] | null>(null);
  const tlCostInstance = useRef<JspreadsheetInstance[] | null>(null);
  const pricingInstance = useRef<JspreadsheetInstance[] | null>(null);
  const resultInstance = useRef<JspreadsheetInstance[] | null>(null);
  
  const [calculating, setCalculating] = useState(false);

  // Initialize Tour Info spreadsheet
  useEffect(() => {
    if (!infoRef.current) return;
    if (infoInstance.current) jspreadsheet.destroy(infoRef.current);

    infoInstance.current = jspreadsheet(infoRef.current, {
      worksheets: [{
        data: [
          ['Tour Code', initialData?.tourCode || 'XIY-9C002'],
          ['Tour Name', initialData?.tourName || "Xi'an Classic Tour"],
          ['Destination', initialData?.destination || "China - Xi'an"],
          ['Duration (Days)', initialData?.duration || 5],
          ['Airline', initialData?.airline || '9C'],
          ['Exchange Rate (RMB→THB)', initialData?.exchangeRate || 4.7],
        ],
        columns: [
          { title: 'Field', type: 'text', width: 180, readOnly: true },
          { title: 'Value', type: 'text', width: 200 },
        ],
        columnSorting: false,
        allowInsertRow: false,
        allowDeleteRow: false,
        allowInsertColumn: false,
        allowDeleteColumn: false,
      }],
    });

    return () => {
      if (infoRef.current) jspreadsheet.destroy(infoRef.current);
    };
  }, [initialData]);

  // Initialize Cost Components spreadsheet
  useEffect(() => {
    if (!costRef.current) return;
    if (costInstance.current) jspreadsheet.destroy(costRef.current);

    const costs = initialData?.costComponents || {};
    costInstance.current = jspreadsheet(costRef.current, {
      worksheets: [{
        data: [
          ['ตั๋ว + แลนด์', 'Air Ticket + Land', costs.airTicketLand || 16500, 'THB', ''],
          ['โฆษณา', 'Advertising', costs.advertising || 0, 'THB', ''],
          ['ประกัน', 'Insurance', costs.insurance || 300, 'THB', ''],
          ['ทิปไกด์ + คนขับ', 'Guide & Driver Tips', costs.guideDriverTip || 564, 'THB', '5 days x 30 RMB'],
          ['ค่าใช้จ่ายออฟฟิส', 'Office Expenses', costs.officeExpense || 0, 'THB', ''],
          ['ทิปหัวหน้าทัวร์', 'Tour Leader Tips', costs.tourLeaderTip || 200, 'THB', '4 days x 50 THB'],
          ['คอม OP + SALE', 'OP & Sales Commission', costs.commissionOpSale || 0, 'THB', ''],
          ['VAT', 'VAT (%)', costs.vat || 4, '%', 'Percentage'],
          ['Penalty/PAX', 'Penalty per PAX', costs.penaltyPerPax || 550, 'RMB', ''],
        ],
        columns: [
          { title: 'รายการ (Thai)', type: 'text', width: 140 },
          { title: 'Item (English)', type: 'text', width: 150 },
          { title: 'Amount', type: 'numeric', width: 100, mask: '#,##0.00' },
          { title: 'Unit', type: 'dropdown', width: 70, source: ['THB', 'RMB', '%'] },
          { title: 'Notes', type: 'text', width: 150 },
        ],
        columnSorting: false,
        allowInsertRow: true,
        allowDeleteRow: true,
        allowInsertColumn: false,
        allowDeleteColumn: false,
      }],
    });

    return () => {
      if (costRef.current) jspreadsheet.destroy(costRef.current);
    };
  }, [initialData]);

  // Initialize Tour Leader Costs spreadsheet
  useEffect(() => {
    if (!tlCostRef.current) return;
    if (tlCostInstance.current) jspreadsheet.destroy(tlCostRef.current);

    const tlCosts = initialData?.tourLeaderCosts || {};
    tlCostInstance.current = jspreadsheet(tlCostRef.current, {
      worksheets: [{
        data: [
          ['ตั๋วเครื่องบิน (TL)', 'Air Ticket (TL)', tlCosts.airTicket || 0, ''],
          ['ประกัน (TL)', 'Insurance (TL)', tlCosts.insurance || 300, ''],
          ['ส่งทัวร์', 'Sending Fee', tlCosts.sendingFee || 1000, ''],
          ['เบี้ยเลี้ยง', 'Daily Allowance', tlCosts.allowance || 7500, '5 days x 2,500 THB'],
          ['แท็กซี่', 'Taxi', tlCosts.taxi || 800, ''],
          ['ซื้อของ', 'Shopping/Gifts', tlCosts.shopping || 250, '5 days x 50 THB'],
        ],
        columns: [
          { title: 'รายการ (Thai)', type: 'text', width: 140, readOnly: true },
          { title: 'Item (English)', type: 'text', width: 140, readOnly: true },
          { title: 'Amount (THB)', type: 'numeric', width: 120, mask: '#,##0.00' },
          { title: 'Formula/Notes', type: 'text', width: 150 },
        ],
        columnSorting: false,
        allowInsertRow: false,
        allowDeleteRow: false,
        allowInsertColumn: false,
        allowDeleteColumn: false,
      }],
    });

    return () => {
      if (tlCostRef.current) jspreadsheet.destroy(tlCostRef.current);
    };
  }, [initialData]);

  // Initialize Pricing spreadsheet
  useEffect(() => {
    if (!pricingRef.current) return;
    if (pricingInstance.current) jspreadsheet.destroy(pricingRef.current);

    const prices = initialData?.sellingPrices || {};
    const comms = initialData?.commissions || {};
    pricingInstance.current = jspreadsheet(pricingRef.current, {
      worksheets: [{
        data: [
          ['Selling Price 10+1', prices['10+1'] || 19900, 'THB'],
          ['Selling Price 15+1', prices['15+1'] || 18900, 'THB'],
          ['Selling Price 20+1', prices['20+1'] || 17900, 'THB'],
          ['Selling Price 25+1', prices['25+1'] || 16900, 'THB'],
          ['', '', ''],
          ['คอมพิเศษ (Special Commission)', comms.special || 1000, 'THB'],
          ['คอม Agent', comms.agent || 0, 'THB'],
          ['คอม Sale', comms.sale || 0, 'THB'],
        ],
        columns: [
          { title: 'Item', type: 'text', width: 220, readOnly: true },
          { title: 'Amount', type: 'numeric', width: 120, mask: '#,##0.00' },
          { title: 'Unit', type: 'text', width: 60, readOnly: true },
        ],
        columnSorting: false,
        allowInsertRow: false,
        allowDeleteRow: false,
        allowInsertColumn: false,
        allowDeleteColumn: false,
      }],
    });

    return () => {
      if (pricingRef.current) jspreadsheet.destroy(pricingRef.current);
    };
  }, [initialData]);

  // Get all data from spreadsheets
  const getAllData = useCallback((): TourCostingData => {
    // Tour Info
    const infoData = infoInstance.current?.[0]?.getData() || [];
    const tourCode = infoData[0]?.[1] || '';
    const tourName = infoData[1]?.[1] || '';
    const destination = infoData[2]?.[1] || '';
    const duration = parseFloat(infoData[3]?.[1]) || 5;
    const airline = infoData[4]?.[1] || '';
    const exchangeRate = parseFloat(infoData[5]?.[1]) || 4.7;

    // Cost Components
    const costData = costInstance.current?.[0]?.getData() || [];
    const costComponents = {
      airTicketLand: parseFloat(costData[0]?.[2]) || 0,
      advertising: parseFloat(costData[1]?.[2]) || 0,
      insurance: parseFloat(costData[2]?.[2]) || 0,
      guideDriverTip: parseFloat(costData[3]?.[2]) || 0,
      officeExpense: parseFloat(costData[4]?.[2]) || 0,
      tourLeaderTip: parseFloat(costData[5]?.[2]) || 0,
      commissionOpSale: parseFloat(costData[6]?.[2]) || 0,
      vat: parseFloat(costData[7]?.[2]) || 0,
      penaltyPerPax: parseFloat(costData[8]?.[2]) || 0,
    };

    // Tour Leader Costs
    const tlData = tlCostInstance.current?.[0]?.getData() || [];
    const tourLeaderCosts = {
      airTicket: parseFloat(tlData[0]?.[2]) || 0,
      insurance: parseFloat(tlData[1]?.[2]) || 0,
      sendingFee: parseFloat(tlData[2]?.[2]) || 0,
      allowance: parseFloat(tlData[3]?.[2]) || 0,
      taxi: parseFloat(tlData[4]?.[2]) || 0,
      shopping: parseFloat(tlData[5]?.[2]) || 0,
    };

    // Pricing
    const priceData = pricingInstance.current?.[0]?.getData() || [];
    const sellingPrices = {
      '10+1': parseFloat(priceData[0]?.[1]) || 0,
      '15+1': parseFloat(priceData[1]?.[1]) || 0,
      '20+1': parseFloat(priceData[2]?.[1]) || 0,
      '25+1': parseFloat(priceData[3]?.[1]) || 0,
    };
    const commissions = {
      special: parseFloat(priceData[5]?.[1]) || 0,
      agent: parseFloat(priceData[6]?.[1]) || 0,
      sale: parseFloat(priceData[7]?.[1]) || 0,
    };

    return {
      tourCode,
      tourName,
      destination,
      duration,
      airline,
      exchangeRate,
      costComponents,
      tourLeaderCosts,
      sellingPrices,
      commissions,
    };
  }, []);

  const handleCalculate = async () => {
    setCalculating(true);
    const data = getAllData();
    
    if (onCalculate) {
      await onCalculate(data);
    }
    
    setCalculating(false);
  };

  const handleSave = () => {
    const data = getAllData();
    if (onSave) {
      onSave(data);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-display font-bold text-white">Tour Cost Input</h2>
        <div className="flex gap-3">
          <button onClick={handleCalculate} disabled={calculating} className="btn-primary">
            {calculating ? <RefreshCw size={18} className="animate-spin" /> : <Calculator size={18} />}
            Calculate
          </button>
          <button onClick={handleSave} className="btn-secondary">
            <Save size={18} />
            Save
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tour Information */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-500" />
            Tour Information
          </h3>
          <div ref={infoRef} className="spreadsheet-dark rounded-lg overflow-hidden" />
        </div>

        {/* Selling Prices & Commissions */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Selling Prices & Commissions
          </h3>
          <div ref={pricingRef} className="spreadsheet-dark rounded-lg overflow-hidden" />
        </div>
      </div>

      {/* Cost Components */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          Cost Components (Per Person)
        </h3>
        <div ref={costRef} className="spreadsheet-dark rounded-lg overflow-hidden" />
      </div>

      {/* Tour Leader Costs */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-violet-500" />
          Tour Leader Costs (Shared)
        </h3>
        <div ref={tlCostRef} className="spreadsheet-dark rounded-lg overflow-hidden" />
        <p className="text-xs text-slate-500 mt-2">
          * These costs are shared across all passengers in the group
        </p>
      </div>

      {/* Global Styles for Dark Theme */}
      <style>{`
        .spreadsheet-dark .jss {
          background: #1e293b !important;
          font-family: inherit;
        }
        .spreadsheet-dark .jss thead td {
          background: #334155 !important;
          color: #e2e8f0 !important;
          font-weight: 600;
          border-color: #475569 !important;
          font-size: 13px;
        }
        .spreadsheet-dark .jss tbody td {
          background: #1e293b !important;
          color: #e2e8f0 !important;
          border-color: #334155 !important;
          font-size: 13px;
        }
        .spreadsheet-dark .jss tbody td:hover {
          background: #334155 !important;
        }
        .spreadsheet-dark .jss tbody td.highlight {
          background: #3b82f6 !important;
          color: white !important;
        }
        .spreadsheet-dark .jss tbody td.readonly {
          background: #0f172a !important;
          color: #94a3b8 !important;
        }
        .spreadsheet-dark .jss_content {
          background: #1e293b !important;
        }
        .spreadsheet-dark .jss input,
        .spreadsheet-dark .jss textarea {
          background: #0f172a !important;
          color: #e2e8f0 !important;
          border: 2px solid #3b82f6 !important;
          border-radius: 4px;
        }
        .spreadsheet-dark .jss .jss_selectall {
          background: #334155 !important;
          border-color: #475569 !important;
        }
        .spreadsheet-dark .jss tbody tr td:first-child {
          background: #334155 !important;
          color: #94a3b8 !important;
          font-weight: 500;
        }
        .spreadsheet-dark .jdropdown-container {
          background: #1e293b !important;
          border-color: #475569 !important;
        }
        .spreadsheet-dark .jdropdown-item {
          color: #e2e8f0 !important;
        }
        .spreadsheet-dark .jdropdown-item:hover,
        .spreadsheet-dark .jdropdown-selected {
          background: #334155 !important;
        }
        .spreadsheet-dark .jss_pagination {
          background: #1e293b !important;
          border-color: #334155 !important;
        }
        .spreadsheet-dark .jss_pagination select {
          background: #334155 !important;
          color: #e2e8f0 !important;
          border-color: #475569 !important;
        }
        .spreadsheet-dark .jcontextmenu {
          background: #1e293b !important;
          border-color: #475569 !important;
        }
        .spreadsheet-dark .jcontextmenu > div {
          color: #e2e8f0 !important;
        }
        .spreadsheet-dark .jcontextmenu > div:hover {
          background: #334155 !important;
        }
        .spreadsheet-dark .jss_corner {
          background: #334155 !important;
          border-color: #475569 !important;
        }
      `}</style>
    </div>
  );
}
