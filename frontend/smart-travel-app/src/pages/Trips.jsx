import React, { useState, useEffect } from 'react';
import { Calendar, Car, Train, Plane, Bike, Ship, IndianRupee, Trash2, Eye, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const modeIcons = { car: Car, train: Train, flight: Plane, bike: Bike, ship: Ship };

const Trips = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [trips, setTrips] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setError('Please sign in to view your saved trips.');
      setTrips([]);
      return;
    }
    const fetchTrips = async () => {
      try {
        setLoading(true);
        setError('');
        const { data } = await api.get('/trips');
        setTrips(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.response?.status === 401) {
          setError('Please sign in to view your saved trips.');
        } else {
          setError(err.response?.data?.message || 'Could not load trips from server.');
        }
        setTrips([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTrips();
  }, [user]);

  const filteredTrips = trips.filter((t) => {
    const matchSearch =
      (t.destination || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.origin || '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (t.travel_mode || '').toLowerCase() === filter;
    return matchSearch && matchFilter;
  });

  const deleteTrip = async (id) => {
    if (!confirm('Are you sure you want to delete this trip?')) return;
    try {
      await api.delete(`/trips/${id}`);
      setTrips((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete trip.');
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-main">My Trips</h1>
          <p className="text-text-muted text-sm mt-1">{filteredTrips.length} trip(s) found</p>
        </div>
        <Link to="/plan" className="px-6 py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition shadow-sm">
          + New Trip
        </Link>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm font-semibold flex items-center justify-between">
          <span>{error}</span>
          <Link to="/login" className="underline font-bold">Sign In</Link>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-card mb-6 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search trips by origin or destination..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary transition"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'flight', 'train', 'car', 'bike', 'ship'].map((mode) => (
            <button
              key={mode}
              onClick={() => setFilter(mode)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition capitalize ${filter === mode ? 'bg-primary text-white' : 'bg-gray-100 text-text-muted hover:bg-gray-200'}`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Trip Cards */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 shadow-card text-center text-text-muted text-sm">Loading trips...</div>
      ) : filteredTrips.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 shadow-card text-center">
          <p className="text-text-muted text-lg font-semibold">No trips found</p>
          <p className="text-text-muted text-sm mt-1">Create a new trip to see it here.</p>
          <Link to="/plan" className="mt-4 inline-block px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition">
            Plan a Trip
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTrips.map((trip) => {
            const ModeIcon = modeIcons[(trip.travel_mode || '').toLowerCase()] || Car;
            const formattedDate = trip.travel_date
              ? new Date(trip.travel_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
              : 'Date TBD';
            return (
              <div key={trip.id} className="bg-white rounded-3xl shadow-card p-5 flex flex-col justify-between hover:shadow-lg transition-shadow">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-bold text-text-main">
                      {trip.origin} → {trip.destination}
                    </h3>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${trip.status === 'completed' ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
                      {trip.status || 'upcoming'}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-text-muted mb-3 flex-wrap">
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formattedDate}</span>
                    <span className="flex items-center gap-1 capitalize"><ModeIcon className="w-3.5 h-3.5" /> {trip.travel_mode || 'N/A'}</span>
                    {trip.budget && (
                      <span className="flex items-center gap-0.5 font-semibold text-text-main">
                        <IndianRupee className="w-3.5 h-3.5" /> {Number(trip.budget).toLocaleString()}
                      </span>
                    )}
                  </div>
                  {trip.notes && <p className="text-xs text-text-muted line-clamp-2 mb-4">{trip.notes}</p>}
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                  <Link
                    to={`/trips/${trip.id}`}
                    className="flex-1 py-2 bg-blue-50 hover:bg-blue-100 text-primary rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Details
                  </Link>
                  <button
                    onClick={() => deleteTrip(trip.id)}
                    className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Trips;
