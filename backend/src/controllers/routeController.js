const routeCache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;

const geocodePlace = async (place) => {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'SmartTravelInsights/1.0' },
  });
  if (!res.ok) return null;
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return {
    name: place,
    displayName: rows[0].display_name,
    lat: Number(rows[0].lat),
    lon: Number(rows[0].lon),
  };
};

const haversineKm = (a, b) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)));
};

const fetchRoadRoute = async (originCoords, destCoords) => {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${originCoords.lon},${originCoords.lat};${destCoords.lon},${destCoords.lat}?overview=false`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('OSRM failed');
    const data = await res.json();
    const route = data.routes?.[0];
    if (!route) throw new Error('No route');
    const distanceKm = Math.round(route.distance / 1000);
    const totalMinutes = Math.round(route.duration / 60);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return {
      distanceKm,
      durationText: `${hours}h ${mins}m`,
    };
  } catch {
    const distanceKm = haversineKm(originCoords, destCoords);
    return {
      distanceKm,
      durationText: `~${Math.max(1, Math.round(distanceKm / 55))}h`,
    };
  }
};

const fetchHotelsFromSerpApi = async (destination, checkIn, adults) => {
  const serpKey = process.env.SERPAPI_KEY;
  if (!serpKey) return [];

  const inDate = checkIn || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
  const outDate = new Date(new Date(inDate).getTime() + 2 * 86400000).toISOString().split('T')[0];

  const params = new URLSearchParams({
    engine: 'google_hotels',
    q: `Hotels in ${destination}`,
    check_in_date: inDate,
    check_out_date: outDate,
    adults: String(adults || 1),
    currency: 'INR',
    gl: 'in',
    hl: 'en',
    api_key: serpKey,
  });

  const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`);
  if (!res.ok) return [];
  const data = await res.json();
  const props = data.properties || [];

  return props.slice(0, 6).map((h, i) => ({
    id: `serp-${i}`,
    name: h.name,
    type: h.type || 'Hotel',
    pricePerNight: h.rate_per_night?.lowest || h.total_rate?.lowest || 'Check price',
    rating: h.overall_rating || null,
    reviews: h.reviews || null,
    image: h.images?.[0]?.thumbnail || h.images?.[0]?.original_image || null,
    link: h.link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name} ${destination}`)}`,
    source: 'Google Hotels (SerpApi)',
  }));
};

const fetchHotelsFromOverpass = async (destCoords, destination) => {
  try {
    const query = `[out:json][timeout:10];(node["tourism"~"hotel|guest_house|resort|hostel"](around:6000,${destCoords.lat},${destCoords.lon}););out body 8;`;
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: query,
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.elements || [])
      .filter((el) => el.tags?.name)
      .slice(0, 6)
      .map((el) => ({
        id: `osm-${el.id}`,
        name: el.tags.name,
        type: el.tags.tourism || 'Hotel',
        pricePerNight: 'See Maps',
        rating: null,
        reviews: null,
        image: null,
        link: `https://www.google.com/maps/search/?api=1&query=${el.lat},${el.lon}`,
        source: 'OpenStreetMap',
      }));
  } catch {
    return [];
  }
};

const fetchTransportOptions = async (origin, destination, distanceKm, durationText, travellers) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return [];

  const prompt = `For a trip in India from "${origin}" to "${destination}" (road distance: ${distanceKm} km, driving time: ${durationText}) for ${travellers} traveller(s), list the realistic available transportation options.
Return ONLY JSON with key "transports" as an array of objects:
[
  {
    "mode": "flight" | "train" | "car" | "bus",
    "label": "Flight" | "Train" | "Car / Taxi" | "Bus",
    "available": true,
    "duration": "e.g. 1h 15m",
    "estimatedCostInr": 4500,
    "routeDetails": "concise real route/airport/railway info (e.g. Dabolim/Mopa GOI to Mumbai BOM, or Konkan Railway)"
  }
]`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
        }),
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.transports) ? parsed.transports : [];
  } catch {
    return [];
  }
};

// @desc    Explore live route, distance, Google Hotels, and transport options between origin and destination
// @route   GET /api/trips/explore-route?origin=Goa&destination=Mumbai
// @access  Public
export const exploreRoute = async (req, res) => {
  try {
    const origin = (req.query.origin || '').trim();
    const destination = (req.query.destination || '').trim();
    const travelDate = (req.query.travel_date || '').trim();
    const travellers = Number(req.query.travellers || 1);

    if (!origin || !destination) {
      return res.status(400).json({ message: 'Both origin and destination are required' });
    }

    const cacheKey = `${origin.toLowerCase()}__${destination.toLowerCase()}__${travelDate}__${travellers}`;
    const cached = routeCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return res.json(cached.data);
    }

    const [originCoords, destCoords] = await Promise.all([
      geocodePlace(`${origin}, India`),
      geocodePlace(`${destination}, India`),
    ]);

    if (!originCoords || !destCoords) {
      return res.status(404).json({ message: 'Could not locate origin or destination on map' });
    }

    const road = await fetchRoadRoute(originCoords, destCoords);

    const [serpHotels, transports] = await Promise.all([
      fetchHotelsFromSerpApi(destination, travelDate, travellers),
      fetchTransportOptions(origin, destination, road.distanceKm, road.durationText, travellers),
    ]);

    const hotels = serpHotels.length > 0 ? serpHotels : await fetchHotelsFromOverpass(destCoords, destination);

    const payload = {
      origin: originCoords,
      destination: destCoords,
      distanceKm: road.distanceKm,
      roadDuration: road.durationText,
      googleMapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`,
      hotels,
      transports,
    };

    routeCache.set(cacheKey, { ts: Date.now(), data: payload });
    res.json(payload);
  } catch (error) {
    console.error('Error in exploreRoute:', error);
    res.status(500).json({ message: 'Failed to fetch live route and hotel details' });
  }
};
