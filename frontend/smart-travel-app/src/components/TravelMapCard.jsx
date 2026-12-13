import React from 'react';
import { MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const TravelMapCard = ({ destination }) => {
  const navigate = useNavigate();
  const lat = Number(destination?.latitude || 20.5937);
  const lon = Number(destination?.longitude || 78.9629);
  const delta = destination ? 0.15 : 8;
  const bbox = `${lon - delta},${lat - delta},${lon + delta},${lat + delta}`;
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;

  return (
    <div className="bg-white rounded-3xl p-5 shadow-card w-full h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-text-main">Travel map</h2>
        <button
          onClick={() => navigate('/bucketlist')}
          className="text-xs font-semibold text-primary hover:underline"
        >
          Explore
        </button>
      </div>

      <div className="relative w-full h-[180px] rounded-2xl overflow-hidden mb-3 bg-gray-100 flex-shrink-0">
        <iframe
          title={destination?.name || 'India Travel Map'}
          src={mapUrl}
          className="w-full h-full border-0"
          loading="lazy"
        />
      </div>

      <div className="flex items-start gap-2 text-xs text-text-muted">
        <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-text-main text-sm">{destination?.name || 'India'}</p>
          <p className="line-clamp-2">{destination?.description || 'Live OpenStreetMap view of your destinations.'}</p>
        </div>
      </div>
    </div>
  );
};

export default TravelMapCard;
