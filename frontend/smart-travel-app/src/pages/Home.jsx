import React, { useEffect, useState } from 'react';
import UpcomingTripCard from '../components/UpcomingTripCard';
import TravelMapCard from '../components/TravelMapCard';
import FriendsList from '../components/FriendsList';
import ExploreTripCard from '../components/ExploreTripCard';
import DoneTripList from '../components/DoneTripList';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [travelers, setTravelers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      const [destRes, commRes, tripsRes] = await Promise.all([
        api.get('/destinations').catch(() => ({ data: [] })),
        api.get('/insights/community').catch(() => ({ data: [] })),
        user ? api.get('/trips').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ]);

      setDestinations(Array.isArray(destRes.data) ? destRes.data : []);
      setTravelers(Array.isArray(commRes.data) ? commRes.data : []);
      setTrips(Array.isArray(tripsRes.data) ? tripsRes.data : []);
      setLoading(false);
    };

    loadDashboard();
  }, [user]);

  const upcomingTrip = trips.find((t) => t.status !== 'completed') || null;
  const completedTrips = trips.filter((t) => t.status === 'completed');

  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto w-full">
      {/* Top Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-auto lg:h-[320px]">
        <div className="lg:col-span-6 h-full">
          <UpcomingTripCard trip={upcomingTrip} loading={loading} />
        </div>
        <div className="lg:col-span-3 h-full">
          <TravelMapCard destination={destinations[0] || null} />
        </div>
        <div className="lg:col-span-3 h-full">
          <FriendsList travelers={travelers} />
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-2">
        <div className="lg:col-span-8 flex flex-col">
          <h2 className="text-lg font-bold text-text-main mb-4 px-2">Explore destinations</h2>
          {destinations.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 shadow-card text-center text-sm text-text-muted">
              {loading ? 'Loading destinations...' : 'No destinations available.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1">
              {destinations.slice(0, 3).map((dest) => (
                <ExploreTripCard
                  key={dest.id}
                  image={dest.image_url || 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&q=80'}
                  title={dest.name}
                  price={`₹${Number(dest.estimated_budget || 0).toLocaleString()}`}
                  description={dest.description}
                  season={dest.best_season}
                />
              ))}
            </div>
          )}
        </div>
        <div className="lg:col-span-4">
          <DoneTripList trips={completedTrips} />
        </div>
      </div>
    </div>
  );
};

export default Home;
