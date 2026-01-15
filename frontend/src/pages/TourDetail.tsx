import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Calculator, 
  Pencil,
  MapPin,
  Plane,
  Clock,
  Building2,
  DollarSign,
  Save,
  X
} from 'lucide-react';
import { getTour, updateTour } from '../services/api';
import type { TourDetails, CostComponent, CommissionRule, TourPackage } from '../types';

const COST_TYPE_LABELS: Record<string, { thai: string; en: string }> = {
  AIR_TICKET: { thai: 'ตั๋วเครื่องบิน', en: 'Air Ticket' },
  LAND_PACKAGE: { thai: 'แลนด์', en: 'Land Package' },
  ADVERTISING: { thai: 'โฆษณา', en: 'Advertising' },
  INSURANCE: { thai: 'ประกัน', en: 'Insurance' },
  GUIDE_DRIVER_TIP: { thai: 'ทิปไกด์ + คนขับ', en: 'Guide & Driver Tips' },
  OFFICE_EXPENSE: { thai: 'ค่าใช้จ่ายออฟฟิส', en: 'Office Expenses' },
  TOUR_LEADER_TIP: { thai: 'ทิปหัวหน้าทัวร์', en: 'Tour Leader Tips' },
  COMMISSION_OP_SALE: { thai: 'คอม OP + SALE', en: 'Op & Sales Commission' },
  VAT: { thai: 'VAT', en: 'VAT' },
  OTHER: { thai: 'อื่นๆ', en: 'Other' },
};

export default function TourDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<TourDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(searchParams.get('edit') === 'true');
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<Partial<TourPackage>>({});

  useEffect(() => {
    if (id && id !== 'new') {
      loadTour();
    } else {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (data?.tour) {
      setEditForm({
        code: data.tour.code,
        name: data.tour.name,
        destination: data.tour.destination,
        airportCode: data.tour.airportCode,
        airline: data.tour.airline,
        landOperator: data.tour.landOperator,
        duration: data.tour.duration,
      });
    }
  }, [data]);

  async function loadTour() {
    if (!id) return;
    setLoading(true);
    const response = await getTour(id);
    if (response.success && response.data) {
      setData(response.data);
    }
    setLoading(false);
  }

  async function handleSave() {
    if (!id || !data) return;
    setSaving(true);
    const response = await updateTour(id, editForm);
    if (response.success) {
      await loadTour();
      setIsEditing(false);
    } else {
      alert('Failed to save changes');
    }
    setSaving(false);
  }

  function handleCancel() {
    setIsEditing(false);
    if (data?.tour) {
      setEditForm({
        code: data.tour.code,
        name: data.tour.name,
        destination: data.tour.destination,
        airportCode: data.tour.airportCode,
        airline: data.tour.airline,
        landOperator: data.tour.landOperator,
        duration: data.tour.duration,
      });
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card text-center py-12">
        <p className="text-slate-400">Tour not found</p>
        <Link to="/tours" className="btn-primary mt-4">
          Back to Tours
        </Link>
      </div>
    );
  }

  const { tour, costComponents, commissionRules } = data;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="btn-ghost p-2 rounded-lg">
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="badge-info">{tour.code}</span>
              <span className="text-slate-500">{tour.airportCode}</span>
            </div>
            <h1 className="text-2xl font-display font-bold text-white">{tour.name}</h1>
          </div>
        </div>
        <div className="flex gap-3">
          {isEditing ? (
            <>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                <Save size={18} />
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button onClick={handleCancel} className="btn-ghost">
                <X size={18} />
                Cancel
              </button>
            </>
          ) : (
            <>
              <Link to={`/calculator/${tour.id}`} className="btn-primary">
                <Calculator size={18} />
                Calculate
              </Link>
              <button onClick={() => setIsEditing(true)} className="btn-secondary">
                <Pencil size={18} />
                Edit
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tour Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
              <MapPin size={20} className="text-cyan-400" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-slate-400">Destination</p>
              {isEditing ? (
                <input
                  type="text"
                  value={editForm.destination || ''}
                  onChange={(e) => setEditForm({ ...editForm, destination: e.target.value })}
                  className="w-full mt-1 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-white text-sm"
                />
              ) : (
                <p className="font-medium text-white">{tour.destination}</p>
              )}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
              <Plane size={20} className="text-violet-400" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-slate-400">Airline</p>
              {isEditing ? (
                <input
                  type="text"
                  value={editForm.airline || ''}
                  onChange={(e) => setEditForm({ ...editForm, airline: e.target.value })}
                  className="w-full mt-1 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-white text-sm"
                />
              ) : (
                <p className="font-medium text-white">{tour.airline || 'N/A'}</p>
              )}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
              <Clock size={20} className="text-amber-400" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-slate-400">Duration</p>
              {isEditing ? (
                <input
                  type="number"
                  value={editForm.duration || ''}
                  onChange={(e) => setEditForm({ ...editForm, duration: parseInt(e.target.value) || 0 })}
                  className="w-full mt-1 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-white text-sm"
                />
              ) : (
                <p className="font-medium text-white">{tour.duration} Days</p>
              )}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <Building2 size={20} className="text-emerald-400" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-slate-400">Land Operator</p>
              {isEditing ? (
                <input
                  type="text"
                  value={editForm.landOperator || ''}
                  onChange={(e) => setEditForm({ ...editForm, landOperator: e.target.value })}
                  className="w-full mt-1 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-white text-sm"
                />
              ) : (
                <p className="font-medium text-white">{tour.landOperator || 'N/A'}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost Components */}
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <DollarSign size={20} className="text-sky-400" />
            Cost Components
          </h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Per</th>
                </tr>
              </thead>
              <tbody>
                {costComponents.map((component) => (
                  <tr key={component.id}>
                    <td>
                      <div>
                        <p className="font-medium text-white">
                          {COST_TYPE_LABELS[component.type]?.thai || component.type}
                        </p>
                        <p className="text-xs text-slate-500">
                          {COST_TYPE_LABELS[component.type]?.en || component.nameEn}
                        </p>
                      </div>
                    </td>
                    <td>
                      <span className="font-mono">
                        {component.currency === 'RMB' ? '¥' : '฿'}
                        {component.amount.toLocaleString()}
                      </span>
                      <span className="text-xs text-slate-500 ml-1">{component.currency}</span>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {component.isPerPerson && (
                          <span className="badge badge-info">Per Person</span>
                        )}
                        {component.isPerDay && (
                          <span className="badge badge-warning">Per Day</span>
                        )}
                        {!component.isPerPerson && !component.isPerDay && (
                          <span className="badge bg-slate-700/50 text-slate-400">Fixed</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Commission Rules */}
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <DollarSign size={20} className="text-amber-400" />
            Commission Rules
          </h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {commissionRules.map((rule) => (
                  <tr key={rule.id}>
                    <td>
                      <p className="font-medium text-white">{rule.name}</p>
                      <p className="text-xs text-slate-500">{rule.type}</p>
                    </td>
                    <td className="font-mono">
                      {rule.isPercentage ? (
                        <span>{rule.percentage}%</span>
                      ) : (
                        <span>฿{rule.amount.toLocaleString()}</span>
                      )}
                    </td>
                    <td>
                      {rule.isActive ? (
                        <span className="badge-success">Active</span>
                      ) : (
                        <span className="badge bg-slate-700/50 text-slate-400">Inactive</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
