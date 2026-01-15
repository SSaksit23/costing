import { useRef, useEffect, useCallback } from 'react';
import jspreadsheet, { JspreadsheetInstance } from 'jspreadsheet-ce';
import 'jspreadsheet-ce/dist/jspreadsheet.css';
import 'jsuites/dist/jsuites.css';

interface CostItem {
  name: string;
  nameEn: string;
  amount: number;
  currency: string;
  notes?: string;
}

interface CostSpreadsheetProps {
  title: string;
  data: CostItem[];
  onChange?: (data: CostItem[]) => void;
  readOnly?: boolean;
  showCurrency?: boolean;
}

export default function CostSpreadsheet({
  title,
  data,
  onChange,
  readOnly = false,
  showCurrency = true,
}: CostSpreadsheetProps) {
  const spreadsheetRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<JspreadsheetInstance[] | null>(null);

  // Convert data to spreadsheet format
  const toSpreadsheetData = useCallback((items: CostItem[]) => {
    return items.map(item => [
      item.name,
      item.nameEn,
      item.amount,
      item.currency,
      item.notes || '',
    ]);
  }, []);

  // Convert spreadsheet data back to CostItem format
  const fromSpreadsheetData = useCallback((spreadsheetData: any[][]) => {
    return spreadsheetData.map(row => ({
      name: row[0] || '',
      nameEn: row[1] || '',
      amount: parseFloat(row[2]) || 0,
      currency: row[3] || 'THB',
      notes: row[4] || '',
    }));
  }, []);

  useEffect(() => {
    if (!spreadsheetRef.current) return;

    // Destroy existing instance
    if (instanceRef.current) {
      jspreadsheet.destroy(spreadsheetRef.current);
    }

    // Create columns configuration
    const columns = [
      {
        title: 'รายการ (Thai)',
        type: 'text' as const,
        width: 150,
        readOnly: readOnly,
      },
      {
        title: 'Item (English)',
        type: 'text' as const,
        width: 150,
        readOnly: readOnly,
      },
      {
        title: 'Amount',
        type: 'numeric' as const,
        width: 100,
        mask: '#,##0.00',
        decimal: '.',
        readOnly: readOnly,
      },
      ...(showCurrency ? [{
        title: 'Currency',
        type: 'dropdown' as const,
        width: 80,
        source: ['THB', 'RMB', 'USD'],
        readOnly: readOnly,
      }] : []),
      {
        title: 'Notes',
        type: 'text' as const,
        width: 200,
        readOnly: readOnly,
      },
    ];

    // Prepare data
    const spreadsheetData = toSpreadsheetData(data);

    // Create spreadsheet
    instanceRef.current = jspreadsheet(spreadsheetRef.current, {
      worksheets: [{
        data: spreadsheetData.length > 0 ? spreadsheetData : [['', '', 0, 'THB', '']],
        columns: columns,
        minDimensions: [showCurrency ? 5 : 4, Math.max(data.length, 3)],
        allowInsertRow: !readOnly,
        allowDeleteRow: !readOnly,
        allowInsertColumn: false,
        allowDeleteColumn: false,
        columnSorting: false,
        tableOverflow: true,
        tableWidth: '100%',
        tableHeight: '300px',
        style: {
          A1: 'background-color: #1e293b; color: #e2e8f0;',
        },
      }],
      onchange: () => {
        if (onChange && instanceRef.current) {
          const worksheet = instanceRef.current[0];
          const newData = worksheet.getData();
          onChange(fromSpreadsheetData(newData));
        }
      },
      onafterchanges: () => {
        if (onChange && instanceRef.current) {
          const worksheet = instanceRef.current[0];
          const newData = worksheet.getData();
          onChange(fromSpreadsheetData(newData));
        }
      },
    });

    return () => {
      if (spreadsheetRef.current && instanceRef.current) {
        jspreadsheet.destroy(spreadsheetRef.current);
        instanceRef.current = null;
      }
    };
  }, [data, readOnly, showCurrency, onChange, toSpreadsheetData, fromSpreadsheetData]);

  return (
    <div className="spreadsheet-container">
      <h3 className="text-lg font-semibold text-white mb-3">{title}</h3>
      <div 
        ref={spreadsheetRef} 
        className="jspreadsheet-wrapper rounded-lg overflow-hidden border border-slate-700"
      />
      <style>{`
        .jspreadsheet-wrapper .jss {
          background: #1e293b;
        }
        .jspreadsheet-wrapper .jss thead td {
          background: #334155 !important;
          color: #e2e8f0 !important;
          font-weight: 600;
          border-color: #475569 !important;
        }
        .jspreadsheet-wrapper .jss tbody td {
          background: #1e293b !important;
          color: #e2e8f0 !important;
          border-color: #334155 !important;
        }
        .jspreadsheet-wrapper .jss tbody td:hover {
          background: #334155 !important;
        }
        .jspreadsheet-wrapper .jss tbody td.highlight {
          background: #3b82f6 !important;
        }
        .jspreadsheet-wrapper .jss_content {
          background: #1e293b;
        }
        .jspreadsheet-wrapper .jss input {
          background: #0f172a !important;
          color: #e2e8f0 !important;
          border: 1px solid #3b82f6 !important;
        }
        .jspreadsheet-wrapper .jss .jss_selectall {
          background: #334155 !important;
          border-color: #475569 !important;
        }
        .jspreadsheet-wrapper .jss tbody tr td:first-child {
          background: #334155 !important;
          color: #94a3b8 !important;
        }
        .jspreadsheet-wrapper .jdropdown-container {
          background: #1e293b !important;
          border-color: #475569 !important;
        }
        .jspreadsheet-wrapper .jdropdown-item {
          color: #e2e8f0 !important;
        }
        .jspreadsheet-wrapper .jdropdown-item:hover {
          background: #334155 !important;
        }
      `}</style>
    </div>
  );
}
