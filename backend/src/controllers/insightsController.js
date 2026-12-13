import pool from '../config/db.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// @desc    Get real aggregated travel insights from PostgreSQL
// @route   GET /api/insights
// @access  Private
export const getInsights = async (req, res) => {
  try {
    const [tripsRes, bucketRes, allTripsRes, usersCountRes] = await Promise.all([
      pool.query('SELECT * FROM trips WHERE user_id = $1 ORDER BY travel_date DESC', [req.user.id]),
      pool.query('SELECT COUNT(*)::int AS count FROM bucket_list WHERE user_id = $1', [req.user.id]),
      pool.query('SELECT destination, travel_mode, budget, travel_date FROM trips'),
      pool.query('SELECT COUNT(*)::int AS count FROM users'),
    ]);

    const userTrips = tripsRes.rows;
    const allTrips = allTripsRes.rows;

    const totalTrips = userTrips.length;
    const totalBudget = userTrips.reduce((sum, t) => sum + Number(t.budget || 0), 0);
    const uniqueDestinations = new Set(userTrips.map((t) => t.destination).filter(Boolean)).size;

    const modeCounts = {};
    for (const t of userTrips) {
      const mode = (t.travel_mode || 'other').toLowerCase();
      modeCounts[mode] = (modeCounts[mode] || 0) + 1;
    }

    // Platform-wide real destination popularity
    const destCounts = {};
    for (const t of allTrips) {
      if (!t.destination) continue;
      destCounts[t.destination] = (destCounts[t.destination] || 0) + 1;
    }
    const maxDestCount = Math.max(1, ...Object.values(destCounts));
    const popularDestinations = Object.entries(destCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, trips]) => ({
        name,
        trips,
        percentage: Math.round((trips / maxDestCount) * 100),
      }));

    // Real monthly distribution from DB trips
    const monthCounts = Array(12).fill(0);
    for (const t of allTrips) {
      if (t.travel_date) {
        const m = new Date(t.travel_date).getMonth();
        if (!Number.isNaN(m)) monthCounts[m] += 1;
      }
    }
    const monthlyData = MONTHS.map((month, idx) => ({ month, trips: monthCounts[idx] }));

    const allTotalBudget = allTrips.reduce((sum, t) => sum + Number(t.budget || 0), 0);

    res.json({
      totalTrips,
      totalBudget,
      uniqueDestinations,
      bucketListCount: bucketRes.rows[0]?.count || 0,
      platformStats: {
        totalTrips: allTrips.length,
        activeUsers: usersCountRes.rows[0]?.count || 0,
        uniqueRoutes: Object.keys(destCounts).length,
        avgBudget: allTrips.length > 0 ? Math.round(allTotalBudget / allTrips.length) : 0,
      },
      popularDestinations,
      monthlyData,
      modeBreakdown: Object.entries(modeCounts).map(([mode, count]) => ({ mode, count })),
      recentTrips: userTrips.slice(0, 5),
    });
  } catch (error) {
    console.error('Error computing insights:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get real registered travelers from community
// @route   GET /api/insights/community
// @access  Public
export const getCommunityTravelers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, location, created_at FROM users ORDER BY created_at DESC LIMIT 8'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching community travelers:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
