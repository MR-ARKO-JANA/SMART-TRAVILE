import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, IndianRupee, Users, StickyNote, CheckCircle2, Trash2 } from 'lucide-react';
import api from '../services/api';

const statusColors = {
  upcoming: 'bg-blue-50 text-blue-600',
  planned: 'bg-yellow-50 text-yellow-600',
  completed: 'bg-green-50 text-green-600',
};

const TripDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTrip = async () => {
      try {
        setLoading(true);
        setError('');
        const { data } = await api.get(`/trips/${id}`);
        setTrip(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Trip not found or requires sign-in.');
      } finally {
        setLoading(false);
      }
    };
    fetchTrip();
  }, [id]);

  const toggleStatus = async () => {
    if (!trip) return;
    const nextStatus = trip.status === 'completed' ? 'upcoming' : 'completed';
    try {
      const { data } = await api.put(`/trips/${trip.id}`, { status: nextStatus });
      setTrip(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update trip status.');
    }
  };

  const handleDelete = async () => {
    if (!trip || !confirm('Are you sure you want to delete this trip?')) return;
    try {
      await api.delete(`/trips/${trip.id}`);
      navigate('/trips');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete trip.');
    }
  };

  if (loading) {
    return <div className="max-w-[800px] mx-auto text-center py-20 text-text-muted text-sm">Loading trip details...</div>;
  }

  if (!trip) {
    return (
      <div className="max-w-[800px] mx-auto text-center py-20">
        <p className="text-text-muted text-lg font-semibold">{error || 'Trip not found'}</p>
        <Link to="/trips" className="text-primary font-semibold hover:underline text-sm mt-2 inline-block">← Back to My Trips</Link>
      </div>
    );
  }

  const formattedDate = trip.travel_date
    ? new Date(trip.travel_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Date TBD';

  return (
    <div className="max-w-[900px] mx-auto w-full">
      <Link to="/trips" className="inline-flex items-center gap-2 text-text-muted hover:text-primary text-sm font-semibold mb-6 transition">
        <ArrowLeft className="w-4 h-4" /> Back to My Trips
      </Link>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm font-semibold">{error}</div>
      )}

      <div className="bg-white rounded-3xl p-8 shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${statusColors[trip.status] || statusColors.upcoming}`}>
              {trip.status || 'upcoming'}
            </span>
            <h1 className="text-3xl font-bold text-text-main mt-3">
              {trip.origin} → {trip.destination}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleStatus}
              className="px-4 py-2.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              {trip.status === 'completed' ? 'Mark Upcoming' : 'Mark Completed'}
            </button>
            <button
              onClick={handleDelete}
              className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="p-4 bg-gray-50 rounded-2xl">
            <p className="text-xs text-text-muted flex items-center gap-1 mb-1"><Calendar className="w-3.5 h-3.5" /> Travel Date</p>
            <p className="text-sm font-bold text-text-main">{formattedDate}</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-2xl">
            <p className="text-xs text-text-muted flex items-center gap-1 mb-1"><MapPin className="w-3.5 h-3.5" /> Mode</p>
            <p className="text-sm font-bold text-text-main capitalize">{trip.travel_mode || 'Not specified'}</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-2xl">
            <p className="text-xs text-text-muted flex items-center gap-1 mb-1"><Users className="w-3.5 h-3.5" /> Travellers</p>
            <p className="text-sm font-bold text-text-main">{trip.travellers || 1}</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-2xl">
            <p className="text-xs text-text-muted flex items-center gap-1 mb-1"><IndianRupee className="w-3.5 h-3.5" /> Budget</p>
            <p className="text-sm font-bold text-text-main">
              {trip.budget ? `₹${Number(trip.budget).toLocaleString()}` : 'Not set'}
            </p>
          </div>
        </div>

        <div className="p-5 bg-blue-50/50 border border-blue-100 rounded-2xl">
          <p className="text-xs font-bold text-primary flex items-center gap-1.5 mb-2">
            <StickyNote className="w-4 h-4" /> Itinerary & Notes
          </p>
          <p className="text-sm text-text-main leading-relaxed">
            {trip.notes || 'No itinerary notes added yet.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default TripDetails;
