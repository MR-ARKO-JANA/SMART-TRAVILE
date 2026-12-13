import pool from '../config/db.js';

// @desc    Get aggregated travel insights for current user
// @route   GET /api/insights
// @access  Private
export const getInsights = async (req, res) => {
  try {
    const [tripsRes, bucketRes] = await Promise.all([
      pool.query('SELECT * FROM trips WHERE user_id = $1 ORDER BY travel_date DESC', [req.user.id]),
      pool.query('SELECT COUNT(*)::int AS count FROM bucket_list WHERE user_id = $1', [req.user.id]),
    ]);

    const trips = tripsRes.rows;
    const totalTrips = trips.length;
    const totalBudget = trips.reduce((sum, t) => sum + Number(t.budget || 0), 0);
    const uniqueDestinations = new Set(trips.map((t) => t.destination).filter(Boolean)).size;

    const modeCounts = {};
    for (const t of trips) {
      const mode = (t.travel_mode || 'other').toLowerCase();
      modeCounts[mode] = (modeCounts[mode] || 0) + 1;
    }

    res.json({
      totalTrips,
      totalBudget,
      uniqueDestinations,
      bucketListCount: bucketRes.rows[0]?.count || 0,
      modeBreakdown: Object.entries(modeCounts).map(([mode, count]) => ({ mode, count })),
      recentTrips: trips.slice(0, 5),
    });
  } catch (error) {
    console.error('Error computing insights:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
