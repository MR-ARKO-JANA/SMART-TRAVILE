import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';

const DoneTripList = ({ trips = [] }) => {
  const navigate = useNavigate();

  return (
    <div className="w-full">
      <h2 className="text-lg font-bold text-text-main mb-4 px-2">Completed Trips</h2>

      {trips.length === 0 ? (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-50 text-center text-xs text-text-muted">
          No completed trips yet.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {trips.slice(0, 4).map((trip) => (
            <div
              key={trip.id}
              onClick={() => navigate(`/trips/${trip.id}`)}
              className="bg-white rounded-2xl p-3.5 shadow-sm flex items-center justify-between border border-gray-50 hover:bg-gray-50 cursor-pointer transition"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                <div>
                  <h4 className="font-bold text-text-main text-sm">{trip.destination}</h4>
                  <p className="text-[11px] text-text-muted">From {trip.origin}</p>
                </div>
              </div>
              <div className="text-xs text-text-muted font-medium">
                {trip.travel_date ? new Date(trip.travel_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DoneTripList;
