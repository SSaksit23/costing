import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, 
  Search, 
  Clock, 
  Trash2,
  Eye,
  Calculator,
  Plus
} from 'lucide-react';
import { getQuotations, deleteQuotation } from '../services/api';
import type { Quotation } from '../types';

export default function Quotations() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadQuotations();
  }, []);

  async function loadQuotations() {
    setLoading(true);
    const response = await getQuotations();
    if (response.success && response.data) {
      setQuotations(response.data);
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (confirm('Are you sure you want to delete this quotation?')) {
      const response = await deleteQuotation(id);
      if (response.success) {
        setQuotations(quotations.filter(q => q.id !== id));
      }
    }
  }

  const filteredQuotations = quotations.filter(q => 
    q.tourCode.toLowerCase().includes(search.toLowerCase()) ||
    q.tourName.toLowerCase().includes(search.toLowerCase()) ||
    q.customerName?.toLowerCase().includes(search.toLowerCase()) ||
    q.agentName?.toLowerCase().includes(search.toLowerCase())
  );

  function getStatusBadge(status: string) {
    switch (status) {
      case 'DRAFT':
        return 'badge bg-slate-700/50 text-slate-400';
      case 'SENT':
        return 'badge-info';
      case 'ACCEPTED':
        return 'badge-success';
      case 'REJECTED':
        return 'badge-danger';
      case 'EXPIRED':
        return 'badge-warning';
      default:
        return 'badge bg-slate-700/50 text-slate-400';
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold gradient-text">Quotations</h1>
          <p className="text-slate-400 mt-1">View and manage your saved quotations</p>
        </div>
        <Link to="/calculator" className="btn-primary">
          <Plus size={20} />
          New Quotation
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          placeholder="Search by tour, customer, or agent..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl"
        />
      </div>

      {/* Quotations Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredQuotations.length > 0 ? (
        <div className="card overflow-hidden p-0">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Tour</th>
                  <th>Customer</th>
                  <th>Agent</th>
                  <th>Exchange Rate</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotations.map((quotation) => (
                  <tr key={quotation.id}>
                    <td>
                      <div>
                        <p className="font-medium text-white">{quotation.tourCode}</p>
                        <p className="text-xs text-slate-500">{quotation.tourName}</p>
                      </div>
                    </td>
                    <td className="text-slate-300">{quotation.customerName || '-'}</td>
                    <td className="text-slate-300">{quotation.agentName || '-'}</td>
                    <td className="font-mono text-slate-300">
                      {quotation.exchangeRate?.toFixed(2)}
                    </td>
                    <td>
                      <span className={getStatusBadge(quotation.status)}>
                        {quotation.status}
                      </span>
                    </td>
                    <td className="text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock size={14} />
                        {new Date(quotation.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/quotations/${quotation.id}`}
                          className="btn-ghost p-2 rounded-lg"
                          title="View details"
                        >
                          <Eye size={16} />
                        </Link>
                        <Link
                          to={`/calculator/${quotation.tourId}`}
                          className="btn-ghost p-2 rounded-lg"
                          title="Recalculate"
                        >
                          <Calculator size={16} />
                        </Link>
                        <button
                          onClick={() => handleDelete(quotation.id)}
                          className="btn-ghost p-2 rounded-lg text-rose-400 hover:text-rose-300"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card text-center py-16">
          <FileText size={48} className="mx-auto text-slate-600 mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">
            {search ? 'No quotations found' : 'No quotations yet'}
          </h3>
          <p className="text-slate-400 mb-4">
            {search ? 'Try adjusting your search terms' : 'Start by creating a new quotation'}
          </p>
          {!search && (
            <Link to="/calculator" className="btn-primary">
              <Calculator size={20} />
              Create Quotation
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
