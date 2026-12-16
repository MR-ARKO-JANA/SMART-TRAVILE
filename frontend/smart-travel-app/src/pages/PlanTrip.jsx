import React, { useState, useEffect } from 'react';
import { MapPin, Calendar, Users, IndianRupee, Navigation, Car, Train, Plane as PlaneIcon, Bike, Ship, StickyNote, Sparkles, Compass, Hotel, ExternalLink, Star, Clock } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';

const travelModes = [
  { value: 'car', label: 'Car', icon: Car },
  { value: 'train', label: 'Train', icon: Train },
  { value: 'flight', label: 'Flight', icon: PlaneIcon },
  { value: 'bike', label: 'Bike', icon: Bike },
  { value: 'ship', label: 'Ship', icon: Ship },
];

const PlanTrip = () => {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    origin: '', destination: searchParams.get('destination') || '', travel_date: '', travel_mode: '', travellers: 1, budget: '', notes: ''
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExploring, setIsExploring] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    const dest = searchParams.get('destination');
    if (dest) {
      setForm((prev) => ({ ...prev, destination: dest }));
    }
  }, [searchParams]);

  useEffect(() => {
    const applyPendingFields = (fields) => {
      if (!fields || typeof fields !== 'object') return;
      setForm((prev) => ({
        ...prev,
        origin: fields.origin ?? prev.origin,
        destination: fields.destination ?? prev.destination,
        travel_date: fields.travel_date ?? prev.travel_date,
        travel_mode: fields.travel_mode ? String(fields.travel_mode).toLowerCase() : prev.travel_mode,
        travellers: fields.travellers ? Number(fields.travellers) : prev.travellers,
        budget: fields.budget !== undefined && fields.budget !== null ? String(fields.budget) : prev.budget,
        notes: fields.notes ?? prev.notes,
      }));
      setErrors({});
    };

    const raw = sessionStorage.getItem('ai_pending_form');
    if (raw) {
      sessionStorage.removeItem('ai_pending_form');
      try {
        applyPendingFields(JSON.parse(raw));
      } catch {}
    }

    const handleAiFill = (e) => {
      sessionStorage.removeItem('ai_pending_form');
      applyPendingFields(e.detail);
    };

    const runAutoExplore = (payload) => {
      if (!payload?.origin || !payload?.destination) return;
      setForm((prev) => ({
        ...prev,
        origin: payload.origin,
        destination: payload.destination,
      }));
      setApiError('');
      setIsExploring(true);
      const params = new URLSearchParams({
        origin: payload.origin,
        destination: payload.destination,
        travellers: '1',
      });
      api.get(`/trips/explore-route?${params.toString()}`)
        .then(({ data }) => setRouteInfo(data))
        .catch((err) => setApiError(err.response?.data?.message || 'Could not load route and hotel details.'))
        .finally(() => setIsExploring(false));
    };

    const rawExplore = sessionStorage.getItem('ai_auto_explore');
    if (rawExplore) {
      sessionStorage.removeItem('ai_auto_explore');
      try {
        runAutoExplore(JSON.parse(rawExplore));
      } catch {}
    }

    const handleAutoExplore = (e) => {
      sessionStorage.removeItem('ai_auto_explore');
      runAutoExplore(e.detail);
    };

    window.addEventListener('ai-fill-form', handleAiFill);
    window.addEventListener('ai-explore-route', handleAutoExplore);
    return () => {
      window.removeEventListener('ai-fill-form', handleAiFill);
      window.removeEventListener('ai-explore-route', handleAutoExplore);
    };
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const newErrors = {};
    if (!form.origin.trim()) newErrors.origin = 'Origin is required';
    if (!form.destination.trim()) newErrors.destination = 'Destination is required';
    if (!form.travel_date) newErrors.travel_date = 'Travel date is required';
    if (!form.travel_mode) newErrors.travel_mode = 'Select a travel mode';
    if (form.budget && (isNaN(form.budget) || Number(form.budget) < 0)) newErrors.budget = 'Enter a valid budget';
    if (form.travellers < 1) newErrors.travellers = 'At least 1 traveller';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAiSuggest = async () => {
    if (!form.destination.trim()) {
      setErrors((prev) => ({ ...prev, destination: 'Enter a destination first for AI suggestions' }));
      return;
    }
    setApiError('');
    setIsGeneratingAi(true);
    try {
      const { data } = await api.post('/trips/ai-plan', {
        origin: form.origin,
        destination: form.destination,
        travel_date: form.travel_date,
        travel_mode: form.travel_mode,
        travellers: form.travellers,
      });
      setForm((prev) => ({
        ...prev,
        budget: data.estimated_budget ? String(data.estimated_budget) : prev.budget,
        notes: data.notes || prev.notes,
      }));
    } catch (err) {
      setApiError(
        err.response?.status === 401
          ? 'Please sign in to use AI Trip Suggestions.'
          : err.response?.data?.message || 'Could not generate AI suggestion.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleExploreRoute = async () => {
    if (!form.origin.trim() || !form.destination.trim()) {
      setErrors((prev) => ({
        ...prev,
        origin: !form.origin.trim() ? 'Enter origin to explore route' : prev.origin,
        destination: !form.destination.trim() ? 'Enter destination to explore route' : prev.destination,
      }));
      return;
    }
    setApiError('');
    setIsExploring(true);
    try {
      const params = new URLSearchParams({
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        travel_date: form.travel_date || '',
        travellers: String(form.travellers || 1),
      });
      const { data } = await api.get(`/trips/explore-route?${params.toString()}`);
      setRouteInfo(data);
    } catch (err) {
      setApiError(err.response?.data?.message || 'Could not load route and hotel details.');
    } finally {
      setIsExploring(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setApiError('');
    try {
      await api.post('/trips', {
        ...form,
        travellers: Number(form.travellers) || 1,
        budget: form.budget ? Number(form.budget) : null,
      });
      setSuccess(true);
      setForm({ origin: '', destination: '', travel_date: '', travel_mode: '', travellers: 1, budget: '', notes: '' });
      setTimeout(() => setSuccess(false), 3500);
    } catch (err) {
      setApiError(
        err.response?.status === 401
          ? 'Please sign in to save your trip.'
          : err.response?.data?.message || 'Failed to save trip.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-[900px] mx-auto w-full">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Plan a Trip</h1>
          <p className="text-text-muted text-sm mt-1">Fill in the details or use Gemini AI to estimate budget & itinerary</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExploreRoute}
            disabled={isExploring}
            className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-primary border border-blue-200 disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            <Compass className="w-4 h-4" />
            {isExploring ? 'Loading Route & Hotels...' : 'Explore Route, Hotels & Costs'}
          </button>
          <button
            type="button"
            onClick={handleAiSuggest}
            disabled={isGeneratingAi}
            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            {isGeneratingAi ? 'Generating AI Plan...' : 'AI Suggest Budget & Notes'}
          </button>
        </div>
      </div>

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-2xl text-green-700 text-sm font-semibold flex items-center justify-between">
          <span>✅ Trip saved to database!</span>
          <Link to="/trips" className="underline font-bold">View My Trips</Link>
        </div>
      )}

      {apiError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm font-semibold flex items-center justify-between">
          <span>{apiError}</span>
          {apiError.includes('sign in') && <Link to="/login" className="underline font-bold">Sign In</Link>}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 shadow-card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="text-sm font-semibold text-text-main mb-1.5 block">Origin</label>
            <div className="relative">
              <Navigation className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input name="origin" placeholder="e.g. Mumbai, Delhi, Bengaluru" value={form.origin} onChange={handleChange}
                className={`w-full pl-11 pr-4 py-3 rounded-xl border ${errors.origin ? 'border-red-400' : 'border-gray-200'} text-sm outline-none focus:border-primary focus:ring-2 focus:ring-blue-100 transition`} />
            </div>
            {errors.origin && <p className="text-red-500 text-xs mt-1">{errors.origin}</p>}
          </div>

          <div>
            <label className="text-sm font-semibold text-text-main mb-1.5 block">Destination</label>
            <div className="relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input name="destination" placeholder="e.g. Goa, Manali, Jaipur, Kerala" value={form.destination} onChange={handleChange}
                className={`w-full pl-11 pr-4 py-3 rounded-xl border ${errors.destination ? 'border-red-400' : 'border-gray-200'} text-sm outline-none focus:border-primary focus:ring-2 focus:ring-blue-100 transition`} />
            </div>
            {errors.destination && <p className="text-red-500 text-xs mt-1">{errors.destination}</p>}
          </div>

          <div>
            <label className="text-sm font-semibold text-text-main mb-1.5 block">Travel Date</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input name="travel_date" type="date" value={form.travel_date} onChange={handleChange}
                className={`w-full pl-11 pr-4 py-3 rounded-xl border ${errors.travel_date ? 'border-red-400' : 'border-gray-200'} text-sm outline-none focus:border-primary focus:ring-2 focus:ring-blue-100 transition`} />
            </div>
            {errors.travel_date && <p className="text-red-500 text-xs mt-1">{errors.travel_date}</p>}
          </div>

          <div>
            <label className="text-sm font-semibold text-text-main mb-1.5 block">Travellers</label>
            <div className="relative">
              <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input name="travellers" type="number" min="1" value={form.travellers} onChange={handleChange}
                className={`w-full pl-11 pr-4 py-3 rounded-xl border ${errors.travellers ? 'border-red-400' : 'border-gray-200'} text-sm outline-none focus:border-primary focus:ring-2 focus:ring-blue-100 transition`} />
            </div>
            {errors.travellers && <p className="text-red-500 text-xs mt-1">{errors.travellers}</p>}
          </div>

          <div>
            <label className="text-sm font-semibold text-text-main mb-1.5 block">Estimated Budget (₹ INR)</label>
            <div className="relative">
              <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input name="budget" type="text" placeholder="e.g. 15000" value={form.budget} onChange={handleChange}
                className={`w-full pl-11 pr-4 py-3 rounded-xl border ${errors.budget ? 'border-red-400' : 'border-gray-200'} text-sm outline-none focus:border-primary focus:ring-2 focus:ring-blue-100 transition`} />
            </div>
            {errors.budget && <p className="text-red-500 text-xs mt-1">{errors.budget}</p>}
          </div>
        </div>

        <div className="mt-6">
          <label className="text-sm font-semibold text-text-main mb-3 block">Travel Mode</label>
          <div className="flex flex-wrap gap-3">
            {travelModes.map((mode) => (
              <button key={mode.value} type="button" onClick={() => { setForm({ ...form, travel_mode: mode.value }); if (errors.travel_mode) setErrors({ ...errors, travel_mode: '' }); }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all ${form.travel_mode === mode.value ? 'bg-primary text-white border-primary shadow-md' : 'bg-gray-50 text-text-muted border-gray-200 hover:border-primary hover:text-primary'}`}>
                <mode.icon className="w-4 h-4" /> {mode.label}
              </button>
            ))}
          </div>
          {errors.travel_mode && <p className="text-red-500 text-xs mt-1">{errors.travel_mode}</p>}
        </div>

        <div className="mt-6">
          <label className="text-sm font-semibold text-text-main mb-1.5 block">Notes (optional)</label>
          <div className="relative">
            <StickyNote className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
            <textarea name="notes" rows="3" placeholder="Any special requirements..." value={form.notes} onChange={handleChange}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-blue-100 transition resize-none" />
          </div>
        </div>

        <div className="mt-8 flex gap-4">
          <button type="submit" disabled={isSubmitting}
            className="flex-1 py-3.5 bg-primary hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl font-semibold transition-all shadow-sm flex items-center justify-center">
            {isSubmitting ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Plan Trip'}
          </button>
          <button type="button" onClick={() => { setForm({ origin: '', destination: '', travel_date: '', travel_mode: '', travellers: 1, budget: '', notes: '' }); setApiError(''); setRouteInfo(null); }}
            className="px-8 py-3.5 bg-gray-100 hover:bg-gray-200 text-text-muted rounded-xl font-semibold transition-all">
            Reset
          </button>
        </div>
      </form>

      {routeInfo && (
        <div className="mt-8 space-y-6">
          {/* Route & Map Overview */}
          <div className="bg-white rounded-3xl p-6 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-text-main">
                  Route: {routeInfo.origin?.name} → {routeInfo.destination?.name}
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Road distance: <strong>{routeInfo.distanceKm} km</strong> • Driving time: <strong>{routeInfo.roadDuration}</strong>
                </p>
              </div>
              <a
                href={routeInfo.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open Directions in Google Maps
              </a>
            </div>

            {routeInfo.destination?.lat && routeInfo.destination?.lon && (
              <div className="w-full h-[240px] rounded-2xl overflow-hidden bg-gray-100 border border-gray-100">
                <iframe
                  title="Destination Map"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${routeInfo.destination.lon - 0.12},${routeInfo.destination.lat - 0.12},${routeInfo.destination.lon + 0.12},${routeInfo.destination.lat + 0.12}&layer=mapnik&marker=${routeInfo.destination.lat},${routeInfo.destination.lon}`}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
            )}
          </div>

          {/* Available Transportation & Cost Breakdown */}
          {routeInfo.transports?.length > 0 && (
            <div className="bg-white rounded-3xl p-6 shadow-card">
              <h2 className="text-lg font-bold text-text-main mb-4">Available Transport & Estimated Cost</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {routeInfo.transports.map((t, idx) => (
                  <div key={idx} className="p-4 rounded-2xl border border-gray-100 bg-gray-50/70 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-sm text-text-main">{t.label}</span>
                        <span className="text-sm font-bold text-primary">₹{Number(t.estimatedCostInr || 0).toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-text-muted flex items-center gap-1 mb-1">
                        <Clock className="w-3.5 h-3.5" /> {t.duration}
                      </p>
                      <p className="text-xs text-text-main leading-relaxed">{t.routeDetails}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const mappedMode = ['flight', 'train', 'car', 'bike', 'ship'].includes(t.mode) ? t.mode : 'car';
                        setForm((prev) => ({
                          ...prev,
                          travel_mode: mappedMode,
                          budget: t.estimatedCostInr ? String(t.estimatedCostInr) : prev.budget,
                        }));
                      }}
                      className="w-full py-2 bg-white hover:bg-blue-50 text-primary border border-blue-200 rounded-xl text-xs font-semibold transition"
                    >
                      Use This Mode & Cost
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Hotels at Destination */}
          <div className="bg-white rounded-3xl p-6 shadow-card">
            <h2 className="text-lg font-bold text-text-main mb-4 flex items-center gap-2">
              <Hotel className="w-5 h-5 text-primary" /> Hotels & Stays in {routeInfo.destination?.name}
            </h2>
            {routeInfo.hotels?.length === 0 ? (
              <p className="text-xs text-text-muted">No live hotel listings found for this location.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {routeInfo.hotels.map((h) => (
                  <div key={h.id} className="rounded-2xl border border-gray-100 overflow-hidden flex flex-col bg-gray-50/40">
                    {h.image && (
                      <img src={h.image} alt={h.name} className="w-full h-32 object-cover" />
                    )}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm text-text-main line-clamp-1">{h.name}</h3>
                        <p className="text-[11px] text-text-muted capitalize">{h.type} • {h.source}</p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs font-bold text-primary">{h.pricePerNight}</span>
                          {h.rating && (
                            <span className="text-xs font-semibold text-text-main flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" /> {h.rating}
                            </span>
                          )}
                        </div>
                      </div>
                      <a
                        href={h.link}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 py-2 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-semibold text-center transition"
                      >
                        View Hotel
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanTrip;
