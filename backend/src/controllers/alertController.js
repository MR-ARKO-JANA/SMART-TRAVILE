import pool from '../config/db.js';

const DEFAULT_ALERTS = [
  { title: 'Monsoon Heavy Rainfall — Goa', message: 'Heavy rainfall expected along coastal Goa. Consider adjusting your beach plans and water activities.', alert_type: 'weather', location: 'Goa, India' },
  { title: 'Flight Advisory — Delhi Airport (DEL)', message: 'Dense fog in Delhi causing morning flight delays. Check your flight status before departing.', alert_type: 'warning', location: 'New Delhi, India' },
  { title: 'Landslide Warning — Leh Manali Highway', message: 'Landslides reported near Rohtang Pass. Highway maintenance underway; expect 3 hour delays.', alert_type: 'danger', location: 'Himachal Pradesh, India' },
  { title: 'Vande Bharat Express Schedule Update', message: 'New high-speed Vande Bharat train added between Mumbai and Goa with reduced travel time.', alert_type: 'info', location: 'Mumbai - Goa Route' },
  { title: 'High Altitude Travel Advisory — Ladakh', message: 'Temperatures dropping below 0°C in Leh. Proper winter gear and acclimatization recommended.', alert_type: 'weather', location: 'Leh Ladakh, India' },
];

// @desc    Get travel alerts (auto-seeds defaults if empty)
// @route   GET /api/alerts
// @access  Public
export const getAlerts = async (req, res) => {
  try {
    let result = await pool.query('SELECT * FROM alerts ORDER BY created_at DESC');
    if (result.rows.length === 0) {
      for (const a of DEFAULT_ALERTS) {
        await pool.query(
          'INSERT INTO alerts (title, message, alert_type, location) VALUES ($1, $2, $3, $4)',
          [a.title, a.message, a.alert_type, a.location]
        );
      }
      result = await pool.query('SELECT * FROM alerts ORDER BY created_at DESC');
    }
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
