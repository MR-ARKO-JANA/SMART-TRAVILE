import pool from '../config/db.js';

// @desc    Get all trips for user
// @route   GET /api/trips
// @access  Private
export const getTrips = async (req, res) => {
  try {
    const trips = await pool.query('SELECT * FROM trips WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]);
    res.json(trips.rows);
  } catch (error) {
    console.error('Error fetching trips:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single trip by ID for user
// @route   GET /api/trips/:id
// @access  Private
export const getTripById = async (req, res) => {
  try {
    const { id } = req.params;
    const trip = await pool.query('SELECT * FROM trips WHERE id = $1 AND user_id = $2', [id, req.user.id]);

    if (trip.rows.length === 0) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    res.json(trip.rows[0]);
  } catch (error) {
    console.error('Error fetching trip:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create a new trip
// @route   POST /api/trips
// @access  Private
export const createTrip = async (req, res) => {
  try {
    const { origin, destination, travel_date, travel_mode, travellers, budget, notes } = req.body;

    if (!origin || !destination || !travel_date) {
      return res.status(400).json({ message: 'Please provide origin, destination, and travel date' });
    }

    const newTrip = await pool.query(
      `INSERT INTO trips 
      (user_id, origin, destination, travel_date, travel_mode, travellers, budget, notes) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
      RETURNING *`,
      [req.user.id, origin, destination, travel_date, travel_mode, travellers, budget, notes]
    );

    res.status(201).json(newTrip.rows[0]);
  } catch (error) {
    console.error('Error creating trip:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete a trip
// @route   DELETE /api/trips/:id
// @access  Private
export const deleteTrip = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if trip belongs to user
    const trip = await pool.query('SELECT * FROM trips WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    
    if (trip.rows.length === 0) {
      return res.status(404).json({ message: 'Trip not found or unauthorized' });
    }

    await pool.query('DELETE FROM trips WHERE id = $1', [id]);
    res.json({ message: 'Trip removed successfully' });
  } catch (error) {
    console.error('Error deleting trip:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update a trip (e.g. status, notes, budget)
// @route   PUT /api/trips/:id
// @access  Private
export const updateTrip = async (req, res) => {
  try {
    const { id } = req.params;
    const { origin, destination, travel_date, travel_mode, travellers, budget, notes, status } = req.body;

    const updated = await pool.query(
      `UPDATE trips
       SET origin = COALESCE($1, origin),
           destination = COALESCE($2, destination),
           travel_date = COALESCE($3, travel_date),
           travel_mode = COALESCE($4, travel_mode),
           travellers = COALESCE($5, travellers),
           budget = COALESCE($6, budget),
           notes = COALESCE($7, notes),
           status = COALESCE($8, status)
       WHERE id = $9 AND user_id = $10
       RETURNING *`,
      [
        origin ?? null,
        destination ?? null,
        travel_date ?? null,
        travel_mode ?? null,
        travellers ?? null,
        budget ?? null,
        notes ?? null,
        status ?? null,
        id,
        req.user.id,
      ]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ message: 'Trip not found or unauthorized' });
    }

    res.json(updated.rows[0]);
  } catch (error) {
    console.error('Error updating trip:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Generate real AI itinerary & budget suggestion using Gemini API
// @route   POST /api/trips/ai-plan
// @access  Private
export const generateAiPlan = async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ message: 'GEMINI_API_KEY is not configured on the server' });
    }

    const { origin, destination, travel_date, travel_mode, travellers } = req.body;
    if (!destination) {
      return res.status(400).json({ message: 'Destination is required' });
    }

    const prompt = `Create a concise, practical travel plan in India from ${origin || 'India'} to ${destination} on ${travel_date || 'upcoming dates'} for ${travellers || 1} traveller(s) by ${travel_mode || 'train/flight'}. Include top 3 places to visit, best local food, and a realistic estimated budget in INR (number only). Return JSON with keys: "estimated_budget" (number) and "notes" (string summary under 400 chars).`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(502).json({ message: `Gemini API error (${geminiRes.status}): ${errText.slice(0, 200)}` });
    }

    const data = await geminiRes.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    res.json({
      estimated_budget: Number(parsed.estimated_budget) || '',
      notes: parsed.notes || '',
    });
  } catch (error) {
    console.error('Error generating AI plan:', error);
    res.status(500).json({ message: 'Failed to generate AI travel plan' });
  }
};
