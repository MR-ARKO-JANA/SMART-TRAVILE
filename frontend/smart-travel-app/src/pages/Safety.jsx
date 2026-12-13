import React, { useState, useRef, useEffect } from 'react';
import { Phone, Shield, MapPin, Siren, Heart, Flame, Copy, Check } from 'lucide-react';

const emergencyContacts = [
  { name: 'National Emergency (All-in-One)', number: '112', icon: Siren, color: 'bg-purple-500' },
  { name: 'Police', number: '100', icon: Shield, color: 'bg-blue-500' },
  { name: 'Ambulance', number: '108', icon: Heart, color: 'bg-red-500' },
  { name: 'Fire Department', number: '101', icon: Flame, color: 'bg-orange-500' },
  { name: 'Tourist Helpline (India)', number: '1363', icon: Phone, color: 'bg-teal-500' },
];

const safetyTips = [
  { title: 'Share Your Itinerary', desc: 'Always share your travel plans with a trusted friend or family member before departing.' },
  { title: 'Keep Copies of Documents', desc: 'Photograph your passport, ID, insurance, and tickets. Store them securely.' },
  { title: 'Verify Local Advisories', desc: 'Check live weather and regional advisories on the Alerts page before mountain or coastal travel.' },
  { title: 'Stay Alert in Crowded Areas', desc: 'Keep your valuables secure in transit hubs and tourist-heavy zones.' },
];

const Safety = () => {
  const [sosTriggered, setSosTriggered] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [locationInfo, setLocationInfo] = useState(null);
  const [locError, setLocError] = useState('');
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const fetchRealLocation = () => {
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser.');
      return;
    }
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        setLocationInfo({
          lat,
          lon,
          mapsUrl: `https://maps.google.com/?q=${lat},${lon}`,
        });
      },
      (err) => {
        setLocError(`Location permission denied or unavailable (${err.message}).`);
      }
    );
  };

  const triggerSOS = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSosTriggered(true);
    setCountdown(5);
    fetchRealLocation();

    let count = 5;
    timerRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      if (count <= 0) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setSosTriggered(false);
        setCountdown(5);
      }
    }, 1000);
  };

  const cancelSOS = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setSosTriggered(false);
    setCountdown(5);
  };

  const copyLocation = () => {
    if (!locationInfo) return;
    navigator.clipboard?.writeText(`Emergency SOS Location: ${locationInfo.mapsUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-[900px] mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
          <Shield className="w-6 h-6" /> Safety & Emergency
        </h1>
        <p className="text-text-muted text-sm mt-1">Verified Indian emergency helplines and live GPS location sharing</p>
      </div>

      {/* Live SOS & GPS Card */}
      <div className="bg-white rounded-3xl p-8 shadow-card mb-6 text-center">
        <Siren className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-text-main mb-2">Emergency SOS & Live GPS</h2>
        <p className="text-text-muted text-sm mb-6 max-w-md mx-auto">
          Capture your real GPS coordinates to share immediately or dial 112.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {!sosTriggered ? (
            <button onClick={triggerSOS} className="px-8 py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold text-sm transition shadow-md">
              🚨 Capture GPS & Activate SOS
            </button>
          ) : (
            <button onClick={cancelSOS} className="px-8 py-3.5 bg-gray-800 hover:bg-gray-900 text-white rounded-2xl font-bold text-sm transition">
              Cancel SOS ({countdown}s)
            </button>
          )}
          <a href="tel:112" className="px-6 py-3.5 bg-blue-50 hover:bg-blue-100 text-primary rounded-2xl font-bold text-sm transition">
            📞 Dial 112 Now
          </a>
        </div>

        {locError && <p className="mt-4 text-xs text-red-600 font-semibold">{locError}</p>}

        {locationInfo && (
          <div className="mt-5 p-4 bg-red-50 border border-red-200 rounded-2xl text-left max-w-md mx-auto">
            <p className="text-xs font-bold text-red-700 flex items-center gap-1 mb-1">
              <MapPin className="w-3.5 h-3.5" /> Your Current Coordinates
            </p>
            <p className="text-xs text-text-main mb-2">Lat: {locationInfo.lat}, Lon: {locationInfo.lon}</p>
            <div className="flex items-center gap-2">
              <a href={locationInfo.mapsUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-primary underline">
                Open in Google Maps
              </a>
              <button onClick={copyLocation} className="ml-auto px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-semibold flex items-center gap-1">
                {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Verified Emergency Numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {emergencyContacts.map((c) => (
          <a key={c.number} href={`tel:${c.number}`} className="bg-white rounded-2xl p-5 shadow-card flex items-center gap-4 hover:shadow-md transition">
            <div className={`w-12 h-12 rounded-xl ${c.color} text-white flex items-center justify-center shrink-0`}>
              <c.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-text-muted font-medium">{c.name}</p>
              <p className="text-xl font-bold text-text-main">{c.number}</p>
            </div>
          </a>
        ))}
      </div>

      {/* Safety Tips */}
      <div className="bg-white rounded-3xl p-6 shadow-card">
        <h2 className="text-lg font-bold text-text-main mb-4">Essential Travel Safety Tips</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {safetyTips.map((tip) => (
            <div key={tip.title} className="p-4 bg-gray-50 rounded-2xl">
              <h3 className="font-bold text-text-main text-sm mb-1">{tip.title}</h3>
              <p className="text-xs text-text-muted leading-relaxed">{tip.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Safety;
