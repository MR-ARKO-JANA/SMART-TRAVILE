import pool from '../config/db.js';

const MONITORED_CITIES = [
  { query: 'Goa,IN', label: 'Goa, India' },
  { query: 'New Delhi,IN', label: 'New Delhi, India' },
  { query: 'Leh,IN', label: 'Leh Ladakh, India' },
  { query: 'Mumbai,IN', label: 'Mumbai, India' },
  { query: 'Manali,IN', label: 'Manali, Himachal Pradesh' },
  { query: 'Jaipur,IN', label: 'Jaipur, Rajasthan' },
];

let weatherCache = { fetchedAt: 0, items: [] };
const CACHE_TTL_MS = 10 * 60 * 1000;

const classifyWeatherAlert = (cityLabel, data) => {
  const weather = data.weather?.[0] || {};
  const main = (weather.main || '').toLowerCase();
  const desc = weather.description || 'clear sky';
  const temp = Math.round(data.main?.temp ?? 0);
  const windKmh = Math.round((data.wind?.speed ?? 0) * 3.6);
  const visibilityKm = data.visibility !== undefined ? (data.visibility / 1000).toFixed(1) : null;

  let alert_type = 'info';
  if (main.includes('thunderstorm') || main.includes('squall') || main.includes('tornado') || temp <= 0 || temp >= 43) {
    alert_type = 'danger';
  } else if (main.includes('rain') || main.includes('drizzle') || main.includes('snow')) {
    alert_type = 'weather';
  } else if (main.includes('fog') || main.includes('mist') || main.includes('haze') || windKmh >= 35) {
    alert_type = 'warning';
  }

  return {
    id: `live-${cityLabel.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
    title: `Live Weather: ${cityLabel} (${temp}°C, ${weather.main || 'Clear'})`,
    message: `Current conditions: ${desc}. Temperature ${temp}°C, wind ${windKmh} km/h${visibilityKm ? `, visibility ${visibilityKm} km` : ''}.`,
    alert_type,
    location: cityLabel,
    source: 'OpenWeatherMap Live',
    created_at: new Date().toISOString(),
  };
};

const fetchLiveWeatherAlerts = async (forceRefresh = false) => {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) return [];

  if (!forceRefresh && Date.now() - weatherCache.fetchedAt < CACHE_TTL_MS && weatherCache.items.length > 0) {
    return weatherCache.items;
  }

  const results = await Promise.allSettled(
    MONITORED_CITIES.map(async (city) => {
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city.query)}&units=metric&appid=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`OpenWeather ${res.status}`);
      const data = await res.json();
      return classifyWeatherAlert(city.label, data);
    })
  );

  const items = results
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value);

  if (items.length > 0) {
    weatherCache = { fetchedAt: Date.now(), items };
  }
  return items;
};

// @desc    Get live weather & database travel alerts
// @route   GET /api/alerts
// @access  Public
export const getAlerts = async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === 'true';
    const [liveAlerts, dbResult] = await Promise.all([
      fetchLiveWeatherAlerts(forceRefresh),
      pool.query('SELECT * FROM alerts ORDER BY created_at DESC'),
    ]);

    const dbAlerts = dbResult.rows.map((a) => ({ ...a, source: 'Database' }));
    res.json([...liveAlerts, ...dbAlerts]);
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
