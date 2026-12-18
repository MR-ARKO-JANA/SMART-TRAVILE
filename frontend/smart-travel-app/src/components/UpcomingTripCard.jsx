import React, { useState, useEffect } from 'react';
import { Calendar, IndianRupee, ArrowRight, PlusCircle, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const UpcomingTripCard = ({ trip, loading }) => {
  const navigate = useNavigate();
  const [photoUrl, setPhotoUrl] = useState(null);

  useEffect(() => {
    if (!trip?.destination) {
      setPhotoUrl(null);
      return;
    }
    let active = true;
    api.get(`/destinations/photo?q=${encodeURIComponent(trip.destination)}`)
      .then(({ data }) => {
        if (active && data?.image_url) setPhotoUrl(data.image_url);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [trip?.destination]);

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-6 shadow-card w-full h-full flex items-center justify-center text-sm text-text-muted">
        Loading upcoming trip...
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="bg-white rounded-3xl p-6 shadow-card w-full h-full flex flex-col items-center justify-center text-center">
        <h2 className="text-lg font-bold text-text-main mb-2">No Upcoming Trips</h2>
        <p className="text-sm text-text-muted mb-5 max-w-sm">
          Plan your next journey to see your itinerary, route, and budget here.
        </p>
        <button
          onClick={() => navigate('/plan')}
          className="px-6 py-3 bg-primary hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition flex items-center gap-2"
        >
          <PlusCircle className="w-4 h-4" /> Plan a Trip
        </button>
      </div>
    );
  }

  const formattedDate = trip.travel_date
    ? new Date(trip.travel_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Date TBD';

  return (
    <div className="bg-white rounded-3xl p-5 shadow-card w-full h-full flex flex-col justify-between">
      <h2 className="text-lg font-bold text-text-main mb-4">Upcoming trip</h2>

      <div className="flex flex-col md:flex-row gap-6 flex-1">
        <div
          className="w-full md:w-[220px] h-[210px] shrink-0 rounded-2xl overflow-hidden bg-blue-50 flex items-center justify-center cursor-pointer"
          onClick={() => navigate(`/trips/${trip.id}`)}
        >
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={trip.destination}
              className="w-full h-full object-cover hover:opacity-95 transition"
            />
          ) : (
            <div className="flex flex-col items-center text-primary/60 text-xs font-semibold">
              <MapPin className="w-8 h-8 mb-1" />
              {trip.destination}
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-between py-1">
          <div>
            <h3
              className="text-xl font-bold text-text-main mb-3 cursor-pointer hover:text-primary transition"
              onClick={() => navigate(`/trips/${trip.id}`)}
            >
              {trip.destination}
            </h3>

            <div className="flex items-center gap-4 text-sm text-text-muted mb-3 font-medium flex-wrap">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                <span>{formattedDate}</span>
              </div>
              {trip.budget && (
                <div className="flex items-center gap-1">
                  <IndianRupee className="w-4 h-4" />
                  <span>{Number(trip.budget).toLocaleString()}</span>
                </div>
              )}
            </div>

            <p className="text-sm text-text-muted leading-relaxed mb-4 font-medium line-clamp-2">
              {trip.notes || `Trip from ${trip.origin} to ${trip.destination}${trip.travel_mode ? ` via ${trip.travel_mode}` : ''}.`}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <span className="px-3 py-1 bg-blue-50 text-primary text-xs font-semibold rounded-lg border border-blue-100">
                {trip.origin}
              </span>
              <ArrowRight className="w-4 h-4 text-gray-400" />
              <span className="px-3 py-1 bg-blue-50 text-primary text-xs font-semibold rounded-lg border border-blue-100">
                {trip.destination}
              </span>
            </div>

            <button
              onClick={() => navigate(`/trips/${trip.id}`)}
              className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-sm cursor-pointer"
            >
              View Trip Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpcomingTripCard;
