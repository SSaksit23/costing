import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  MapPin, 
  Plane, 
  Clock, 
  Calculator,
  MoreVertical,
  Pencil,
  Trash2,
  Eye
} from 'lucide-react';
import { getTours, deleteTour } from '../services/api';
import type { TourPackage } from '../types';

export default function Tours() {
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  useEffect(() => {
    loadTours();
  }, []);

  async function loadTours() {
    setLoading(true);
    const response = await getTours();
    if (response.success && response.data) {
      setTours(response.data);
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (confirm('Are you sure you want to delete this tour?')) {
      const response = await deleteTour(id);
      if (response.success) {
        setTours(tours.filter(t => t.id !== id));
      }
    }
    setMenuOpen(null);
  }

  const filteredTours = tours.filter(tour => 
    tour.code.toLowerCase().includes(search.toLowerCase()) ||
    tour.name.toLowerCase().includes(search.toLowerCase()) ||
    tour.destination.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold gradient-text">Tour Packages</h1>
          <p className="text-slate-400 mt-1">Manage your tour packages and cost configurations</p>
        </div>
        <Link to="/tours/new" className="btn-primary">
          <Plus size={20} />
          Add Tour
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          placeholder="Search tours by code, name, or destination..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl"
        />
      </div>

      {/* Tours Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredTours.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTours.map((tour, index) => (
            <div
              key={tour.id}
              className={`card-hover relative animate-slide-up animate-delay-${Math.min((index % 6 + 1) * 100, 500)}`}
            >
              {/* Menu */}
              <div className="absolute top-4 right-4">
                <button
                  onClick={() => setMenuOpen(menuOpen === tour.id ? null : tour.id)}
                  className="btn-ghost p-2 rounded-lg"
                >
                  <MoreVertical size={18} />
                </button>
                {menuOpen === tour.id && (
                  <div className="absolute right-0 top-10 z-10 w-48 bg-slate-800 border border-slate-700 rounded-xl shadow-xl animate-scale-in overflow-hidden">
                    <Link
                      to={`/tours/${tour.id}`}
                      className="flex items-center gap-2 px-4 py-3 hover:bg-slate-700 transition-colors"
                      onClick={() => setMenuOpen(null)}
                    >
                      <Eye size={16} /> View Details
                    </Link>
                    <Link
                      to={`/calculator/${tour.id}`}
                      className="flex items-center gap-2 px-4 py-3 hover:bg-slate-700 transition-colors"
                      onClick={() => setMenuOpen(null)}
                    >
                      <Calculator size={16} /> Calculate
                    </Link>
                    <Link
                      to={`/tours/${tour.id}?edit=true`}
                      className="flex items-center gap-2 px-4 py-3 hover:bg-slate-700 transition-colors"
                      onClick={() => setMenuOpen(null)}
                    >
                      <Pencil size={16} /> Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(tour.id)}
                      className="flex items-center gap-2 px-4 py-3 w-full text-left text-rose-400 hover:bg-slate-700 transition-colors"
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="pr-10">
                <div className="flex items-center gap-2 mb-3">
                  <span className="badge-info">{tour.airportCode}</span>
                  <span className="text-slate-500 text-sm">{tour.code}</span>
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{tour.name}</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-slate-400">
                    <MapPin size={14} />
                    <span>{tour.destination}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Plane size={14} />
                    <span>{tour.airline || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Clock size={14} />
                    <span>{tour.duration} days</span>
                  </div>
                </div>
              </div>

              {/* Quick Calculate Button */}
              <Link
                to={`/calculator/${tour.id}`}
                className="mt-4 flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 transition-colors"
              >
                <Calculator size={16} />
                Calculate
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-16">
          <MapPin size={48} className="mx-auto text-slate-600 mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">
            {search ? 'No tours found' : 'No tour packages yet'}
          </h3>
          <p className="text-slate-400 mb-4">
            {search ? 'Try adjusting your search terms' : 'Start by adding your first tour package'}
          </p>
          {!search && (
            <Link to="/tours/new" className="btn-primary">
              <Plus size={20} />
              Add Tour Package
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
