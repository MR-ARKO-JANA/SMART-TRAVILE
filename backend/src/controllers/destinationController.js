import pool from '../config/db.js';

const DEFAULT_DESTINATIONS = [
  { name: 'Taj Mahal', description: 'Iconic marble mausoleum in Agra', best_season: 'Winter', estimated_budget: 12000, image_url: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=400&q=80', latitude: 27.1751, longitude: 78.0421 },
  { name: 'Jaipur', description: 'The Pink City with majestic forts and palaces', best_season: 'Autumn', estimated_budget: 15000, image_url: 'https://images.unsplash.com/photo-1605649487212-4dcb18a2bd72?w=400&q=80', latitude: 26.9124, longitude: 75.7873 },
  { name: 'Kerala Backwaters', description: 'Serene houseboat cruises through lush waterways', best_season: 'Winter', estimated_budget: 25000, image_url: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=400&q=80', latitude: 9.9312, longitude: 76.2673 },
  { name: 'Goa', description: 'Sun, sand, and vibrant nightlife', best_season: 'Summer', estimated_budget: 18000, image_url: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=400&q=80', latitude: 15.2993, longitude: 74.1240 },
  { name: 'Varanasi', description: 'Spiritual capital of India on the banks of Ganges', best_season: 'Year-round', estimated_budget: 10000, image_url: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=400&q=80', latitude: 25.3176, longitude: 82.9739 },
  { name: 'Ladakh', description: 'High-altitude desert with stunning mountain passes', best_season: 'Summer', estimated_budget: 35000, image_url: 'https://images.unsplash.com/photo-1623547076495-2fc45dfb1e95?w=400&q=80', latitude: 34.1526, longitude: 77.5771 },
];

// @desc    Get all destinations (auto-seeds defaults if empty)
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
    }
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching destinations:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
