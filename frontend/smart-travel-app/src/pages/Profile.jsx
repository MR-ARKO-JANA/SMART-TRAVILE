import React, { useState, useEffect } from 'react';
import { User, Mail, MapPin, Calendar, LogOut, Edit3, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const Profile = () => {
  const { user, logout } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    location: '',
    joinDate: '',
    bio: '',
  });
  const [statsData, setStatsData] = useState(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      api.get('/auth/profile').catch(() => null),
      api.get('/insights').catch(() => null),
    ]).then(([profRes, insRes]) => {
      if (profRes?.data) {
        const d = profRes.data;
        setProfile({
          name: d.name || '',
          email: d.email || '',
          location: d.location || '',
          joinDate: d.created_at
            ? new Date(d.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
            : '',
          bio: d.bio || '',
        });
      }
      if (insRes?.data) {
        setStatsData(insRes.data);
      }
    });
  }, [user]);

  const handleChange = (e) => setProfile({ ...profile, [e.target.name]: e.target.value });

  const handleSave = async () => {
    try {
      setError('');
      await api.put('/auth/profile', {
        name: profile.name,
        location: profile.location,
        bio: profile.bio,
      });
      setIsEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-[600px] mx-auto bg-white rounded-3xl p-12 shadow-card text-center">
        <User className="w-10 h-10 text-primary mx-auto mb-3" />
        <h2 className="text-lg font-bold text-text-main mb-2">Sign in to view your profile</h2>
        <p className="text-sm text-text-muted mb-4">Manage your account details and see your travel statistics.</p>
        <Link to="/login" className="px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition inline-block">
          Sign In
        </Link>
      </div>
    );
  }

  const travelStats = [
    { label: 'Trips Taken', value: String(statsData?.totalTrips ?? 0) },
    { label: 'Destinations Visited', value: String(statsData?.uniqueDestinations ?? 0) },
    { label: 'Bucket List', value: String(statsData?.bucketListCount ?? 0) },
    { label: 'Total Budget', value: `₹${Number(statsData?.totalBudget ?? 0).toLocaleString()}` },
  ];

  return (
    <div className="max-w-[900px] mx-auto w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-main">My Profile</h1>
          <p className="text-text-muted text-sm mt-1">Manage your account information</p>
        </div>
        <button
          onClick={logout}
          className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {saved && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-2xl text-green-700 text-sm font-semibold">
          ✅ Profile updated in database!
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm font-semibold">
          {error}
        </div>
      )}

      <div className="bg-white rounded-3xl p-8 shadow-card mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary font-bold text-2xl flex items-center justify-center">
              {(profile.name || user.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-text-main">{profile.name || user.name}</h2>
              <p className="text-xs text-text-muted flex items-center gap-1 mt-0.5"><Mail className="w-3.5 h-3.5" /> {profile.email || user.email}</p>
              {profile.joinDate && (
                <p className="text-xs text-text-muted flex items-center gap-1 mt-0.5"><Calendar className="w-3.5 h-3.5" /> Joined {profile.joinDate}</p>
              )}
            </div>
          </div>

          {!isEditing ? (
            <button onClick={() => setIsEditing(true)} className="px-4 py-2 bg-blue-50 text-primary rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-100 transition">
              <Edit3 className="w-3.5 h-3.5" /> Edit Profile
            </button>
          ) : (
            <button onClick={handleSave} className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-700 transition">
              <Save className="w-3.5 h-3.5" /> Save Changes
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Full Name</label>
            <input name="name" value={profile.name} onChange={handleChange} disabled={!isEditing}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm disabled:bg-gray-50 outline-none focus:border-primary" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1 flex items-center gap-1"><MapPin className="w-3 h-3" /> Location</label>
            <input name="location" value={profile.location} onChange={handleChange} disabled={!isEditing} placeholder="e.g. Kolkata, India"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm disabled:bg-gray-50 outline-none focus:border-primary" />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-text-muted block mb-1">Bio</label>
            <textarea name="bio" rows="2" value={profile.bio} onChange={handleChange} disabled={!isEditing} placeholder="Tell us about your travel style..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm disabled:bg-gray-50 outline-none focus:border-primary resize-none" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {travelStats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl p-5 shadow-card text-center">
            <p className="text-2xl font-bold text-primary">{s.value}</p>
            <p className="text-xs text-text-muted font-medium mt-1">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Profile;
