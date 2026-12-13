import React, { useState, useEffect } from 'react';
import { Heart, Trash2, IndianRupee, Sun, Snowflake, Cloud, Leaf, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const seasonIcons = { Summer: Sun, Winter: Snowflake, Autumn: Leaf, Spring: Cloud, 'Year-round': Sun };

const BucketList = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [destinations, setDestinations] = useState([]);
  const [tab, setTab] = useState('saved');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [{ data: allDests }, bucketRes] = await Promise.all([
        api.get('/destinations'),
        user ? api.get('/bucketlist').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ]);
      const savedMap = new Map(bucketRes.data.map((item) => [item.id, item.bucket_id]));
      setDestinations(
        (allDests || []).map((d) => ({
          ...d,
          estimated_budget: Number(d.estimated_budget || 0),
          image_url: d.image_url || 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&q=80',
          saved: savedMap.has(d.id),
          bucket_id: savedMap.get(d.id) || null,
        }))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load destinations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const discover = searchParams.get('discover');
    if (discover) {
      setSearchParams({}, { replace: true });
      setSearching(true);
      api.get(`/destinations/search?q=${encodeURIComponent(discover)}`)
        .then(() => {
          setTab('explore');
          return loadData();
        })
        .catch((err) => setError(err.response?.data?.message || 'Destination not found.'))
        .finally(() => setSearching(false));
    }
  }, [searchParams]);

  const handleDiscover = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setError('');
    try {
      await api.get(`/destinations/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setTab('explore');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Destination not found.');
    } finally {
      setSearching(false);
    }
  };

  const toggleSave = async (id) => {
    const target = destinations.find((d) => d.id === id);
    if (!target) return;
    if (target.saved) return removeFromBucket(id);

    try {
      const { data } = await api.post('/bucketlist', { destination_id: id });
      setDestinations(destinations.map((d) => (d.id === id ? { ...d, saved: true, bucket_id: data.id } : d)));
    } catch (err) {
      setError(err.response?.status === 401 ? 'Please sign in to save destinations.' : 'Failed to save destination.');
    }
  };

  const removeFromBucket = async (id) => {
    const target = destinations.find((d) => d.id === id);
    try {
      if (target?.bucket_id) {
        await api.delete(`/bucketlist/${target.bucket_id}`);
      }
      setDestinations(destinations.map((d) => (d.id === id ? { ...d, saved: false, bucket_id: null } : d)));
    } catch (err) {
      setError(err.response?.status === 401 ? 'Please sign in to update your bucket list.' : 'Failed to remove destination.');
    }
  };

  const savedList = destinations.filter((d) => d.saved);
  const exploreList = destinations.filter((d) => !d.saved);

  return (
    <div className="max-w-[1200px] mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Bucket List</h1>
          <p className="text-text-muted text-sm mt-1">Real destinations stored in PostgreSQL & discovered via Wikipedia</p>
        </div>

        <form onSubmit={handleDiscover} className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Discover any city (e.g. Udaipur)..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
          >
            {searching ? 'Searching...' : 'Discover'}
          </button>
        </form>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm font-semibold flex items-center justify-between">
          <span>{error}</span>
          {error.includes('sign in') && <Link to="/login" className="underline font-bold">Sign In</Link>}
        </div>
      )}

      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab('saved')} className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition ${tab === 'saved' ? 'bg-primary text-white' : 'bg-white text-text-muted shadow-card hover:bg-gray-50'}`}>
          ❤️ Saved ({savedList.length})
        </button>
        <button onClick={() => setTab('explore')} className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition ${tab === 'explore' ? 'bg-primary text-white' : 'bg-white text-text-muted shadow-card hover:bg-gray-50'}`}>
          🌍 Explore ({exploreList.length})
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-12 shadow-card text-center text-text-muted text-sm">Loading destinations...</div>
      ) : tab === 'saved' && savedList.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 shadow-card text-center">
          <p className="text-4xl mb-3">🗺️</p>
          <p className="text-text-muted font-semibold">Your bucket list is empty</p>
          <p className="text-text-muted text-sm mt-1">Explore destinations and add them to your list!</p>
          <button onClick={() => setTab('explore')} className="mt-4 px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition">Explore Destinations</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(tab === 'saved' ? savedList : exploreList).map((dest) => {
            const SeasonIcon = seasonIcons[dest.best_season] || Sun;
            return (
              <div key={dest.id} className="bg-white rounded-3xl shadow-card overflow-hidden group hover:shadow-lg transition-shadow">
                <div className="relative h-[180px] overflow-hidden">
                  <img src={dest.image_url} alt={dest.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <button onClick={() => toggleSave(dest.id)} className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-md transition ${dest.saved ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-400 hover:text-red-500'}`}>
                    <Heart className={`w-4 h-4 ${dest.saved ? 'fill-current' : ''}`} />
                  </button>
                </div>
                <div className="p-5">
                  <h3 className="font-bold text-text-main text-lg mb-1">{dest.name}</h3>
                  <p className="text-xs text-text-muted mb-3 line-clamp-2">{dest.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-text-muted font-medium">
                      <SeasonIcon className="w-3.5 h-3.5" /> {dest.best_season}
                    </div>
                    <div className="flex items-center gap-1 text-sm font-bold text-text-main">
                      <IndianRupee className="w-3.5 h-3.5" />{dest.estimated_budget.toLocaleString()}
                    </div>
                  </div>
                  {tab === 'saved' ? (
                    <button onClick={() => removeFromBucket(dest.id)} className="mt-4 w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1">
                      <Trash2 className="w-3.5 h-3.5" /> Remove from Bucket List
                    </button>
                  ) : (
                    <button onClick={() => toggleSave(dest.id)} className="mt-4 w-full py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1">
                      <Heart className="w-3.5 h-3.5" /> Add to Bucket List
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BucketList;
