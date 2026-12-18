import pool from '../config/db.js';

const DEFAULT_DESTINATIONS = [
  { name: 'Taj Mahal', description: 'Iconic marble mausoleum in Agra', best_season: 'Winter', estimated_budget: 12000, image_url: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=600&q=80', latitude: 27.1751, longitude: 78.0421 },
  { name: 'Jaipur', description: 'The Pink City with majestic forts and palaces', best_season: 'Autumn', estimated_budget: 15000, image_url: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=600&q=80', latitude: 26.9124, longitude: 75.7873 },
  { name: 'Kerala Backwaters', description: 'Serene houseboat cruises through lush waterways', best_season: 'Winter', estimated_budget: 25000, image_url: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600&q=80', latitude: 9.9312, longitude: 76.2673 },
  { name: 'Goa', description: 'Sun, sand, and vibrant nightlife', best_season: 'Summer', estimated_budget: 18000, image_url: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600&q=80', latitude: 15.2993, longitude: 74.1240 },
  { name: 'Varanasi', description: 'Spiritual capital of India on the banks of Ganges', best_season: 'Year-round', estimated_budget: 10000, image_url: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=600&q=80', latitude: 25.3176, longitude: 82.9739 },
  { name: 'Ladakh', description: 'High-altitude desert with stunning mountain passes', best_season: 'Summer', estimated_budget: 35000, image_url: 'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?w=600&q=80', latitude: 34.1526, longitude: 77.5771 },
];

const photoCache = new Map();

const fetchWikiSummary = async (placeName) => {
  const res = await fetch(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(placeName)}`,
    { headers: { 'User-Agent': 'SmartTravelInsights/1.0' } }
  );
  if (!res.ok) return null;
  return res.json();
};

const fetchPlaceImage = async (placeName) => {
  const key = placeName.trim().toLowerCase();
  if (photoCache.has(key)) return photoCache.get(key);

  try {
    const wiki = await fetchWikiSummary(placeName);
    const img = wiki?.thumbnail?.source || wiki?.originalimage?.source || null;
    if (img) {
      photoCache.set(key, img);
      return img;
    }
  } catch {
    // Ignore network errors
  }

  const preset = DEFAULT_DESTINATIONS.find((d) => d.name.toLowerCase() === key);
  return preset?.image_url || null;
};

// @desc    Get all destinations from database (auto-backfills missing real images via Wikipedia)
// @route   GET /api/destinations
// @access  Public
export const getDestinations = async (req, res) => {
  try {
    let result = await pool.query('SELECT * FROM destinations ORDER BY id ASC');
    if (result.rows.length === 0) {
      for (const d of DEFAULT_DESTINATIONS) {
        await pool.query(
          `INSERT INTO destinations (name, description, best_season, estimated_budget, image_url, latitude, longitude)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [d.name, d.description, d.best_season, d.estimated_budget, d.image_url, d.latitude, d.longitude]
        );
      }
      result = await pool.query('SELECT * FROM destinations ORDER BY id ASC');
    } else {
      // Backfill any destination missing its own image_url (or having the old Taj Mahal fallback)
      const rowsToFix = result.rows.filter(
        (r) =>
          !r.image_url ||
          (r.image_url.includes('1524492412937-b28074a5d7da') && !r.name.toLowerCase().includes('taj'))
      );
      if (rowsToFix.length > 0) {
        await Promise.all(
          rowsToFix.map(async (row) => {
            const realImg = await fetchPlaceImage(row.name);
            if (realImg) {
              await pool.query('UPDATE destinations SET image_url = $1 WHERE id = $2', [realImg, row.id]);
              row.image_url = realImg;
            }
          })
        );
      }
    }
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching destinations:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get real-time photo URL for any destination name via Wikipedia
// @route   GET /api/destinations/photo?q=Goa
// @access  Public
export const getDestinationPhoto = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.status(400).json({ message: 'Query parameter q is required' });

    const dbMatch = await pool.query(
      'SELECT image_url FROM destinations WHERE LOWER(name) = LOWER($1) AND image_url IS NOT NULL LIMIT 1',
      [q]
    );
    if (dbMatch.rows[0]?.image_url) {
      return res.json({ name: q, image_url: dbMatch.rows[0].image_url });
    }

    const image_url = await fetchPlaceImage(q);
    res.json({ name: q, image_url });
  } catch (error) {
    console.error('Error fetching destination photo:', error);
    res.status(500).json({ message: 'Failed to fetch photo' });
  }
};

// @desc    Search/discover a real destination via Wikipedia REST API and save to DB
// @route   GET /api/destinations/search?q=Udaipur
// @access  Public
export const searchDestination = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.status(400).json({ message: 'Query parameter q is required' });
    }

    const existing = await pool.query(
      'SELECT * FROM destinations WHERE LOWER(name) = LOWER($1) LIMIT 1',
      [q]
    );
    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      if (!row.image_url) {
        const realImg = await fetchPlaceImage(row.name);
        if (realImg) {
          await pool.query('UPDATE destinations SET image_url = $1 WHERE id = $2', [realImg, row.id]);
          row.image_url = realImg;
        }
      }
      return res.json(row);
    }

    const wiki = await fetchWikiSummary(q);
    if (!wiki) {
      return res.status(404).json({ message: `No destination information found for "${q}"` });
    }

    const name = wiki.title || q;
    const description = wiki.extract || `Explore ${name}`;
    const image_url = wiki.thumbnail?.source || wiki.originalimage?.source || null;
    const latitude = wiki.coordinates?.lat ?? null;
    const longitude = wiki.coordinates?.lon ?? null;

    const inserted = await pool.query(
      `INSERT INTO destinations (name, description, best_season, estimated_budget, image_url, latitude, longitude)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [name, description, 'Year-round', 15000, image_url, latitude, longitude]
    );

    res.status(201).json(inserted.rows[0]);
  } catch (error) {
    console.error('Error searching destination:', error);
    res.status(500).json({ message: 'Failed to search destination' });
  }
};
