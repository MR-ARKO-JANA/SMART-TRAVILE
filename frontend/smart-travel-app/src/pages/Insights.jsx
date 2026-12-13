import React, { useState, useEffect } from 'react';
import { TrendingUp, Users, MapPin, Plane, Car, Train, Bike, Ship, BarChart3, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const modeIcons = { flight: Plane, car: Car, train: Train, bike: Bike, ship: Ship };
const modeColors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500'];

const Insights = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setError('Please sign in to view live travel insights.');
      return;
    }
    const fetchInsights = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await api.get('/insights');
        setData(res.data);
      } catch (err) {
        setError(
          err.response?.status === 401
            ? 'Please sign in to view live travel insights.'
            : err.response?.data?.message || 'Failed to load insights.'
        );
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, []);

  if (loading) {
    return <div className="max-w-[1200px] mx-auto w-full text-center py-20 text-text-muted text-sm">Loading real-time insights...</div>;
  }

  if (error || !data) {
    return (
      <div className="max-w-[1200px] mx-auto w-full bg-white rounded-3xl p-12 shadow-card text-center">
        <BarChart3 className="w-10 h-10 text-primary mx-auto mb-3" />
        <h2 className="text-lg font-bold text-text-main mb-2">Travel Insights</h2>
        <p className="text-sm text-text-muted mb-4">{error || 'No insights available yet.'}</p>
        <Link to="/login" className="px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition inline-block">
          Sign In
        </Link>
      </div>
    );
  }

  const statCards = [
    { label: 'Your Total Trips', value: String(data.totalTrips), icon: Activity, color: 'bg-blue-500' },
    { label: 'Platform Users', value: String(data.platformStats?.activeUsers ?? 0), icon: Users, color: 'bg-green-500' },
    { label: 'Destinations Visited', value: String(data.uniqueDestinations), icon: MapPin, color: 'bg-purple-500' },
    { label: 'Avg. Trip Budget', value: `₹${Number(data.platformStats?.avgBudget ?? 0).toLocaleString()}`, icon: TrendingUp, color: 'bg-orange-500' },
  ];

  const monthlyData = data.monthlyData || [];
  const maxTrips = Math.max(1, ...monthlyData.map((d) => d.trips));
  const popularDestinations = data.popularDestinations || [];
  const totalUserTrips = Math.max(1, data.totalTrips);

  return (
    <div className="max-w-[1200px] mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
          <BarChart3 className="w-6 h-6" /> Travel Insights
        </h1>
        <p className="text-text-muted text-sm mt-1">Live analytics computed directly from PostgreSQL trip records</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-white rounded-3xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-11 h-11 rounded-xl ${stat.color} flex items-center justify-center`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-bold text-green-600">Live</span>
            </div>
            <p className="text-2xl font-bold text-text-main">{stat.value}</p>
            <p className="text-xs text-text-muted font-medium mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Popular Destinations */}
        <div className="bg-white rounded-3xl p-6 shadow-card">
          <h2 className="text-lg font-bold text-text-main mb-4">Top Destinations</h2>
          {popularDestinations.length === 0 ? (
            <p className="text-xs text-text-muted py-6 text-center">Plan trips to see destination analytics.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {popularDestinations.map((dest) => (
                <div key={dest.name}>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-text-main">{dest.name}</span>
                    <span className="text-text-muted">{dest.trips} trip(s)</span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${dest.percentage}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Travel Modes */}
        <div className="bg-white rounded-3xl p-6 shadow-card">
          <h2 className="text-lg font-bold text-text-main mb-4">Your Travel Modes</h2>
          {(data.modeBreakdown || []).length === 0 ? (
            <p className="text-xs text-text-muted py-6 text-center">No trips recorded yet.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {data.modeBreakdown.map((item, idx) => {
                const Icon = modeIcons[item.mode] || Activity;
                const pct = Math.round((item.count / totalUserTrips) * 100);
                const color = modeColors[idx % modeColors.length];
                return (
                  <div key={item.mode} className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl ${color} text-white flex items-center justify-center shrink-0`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="capitalize text-text-main">{item.mode}</span>
                        <span className="text-text-muted">{item.count} ({pct}%)</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Monthly Trips Chart */}
      <div className="bg-white rounded-3xl p-6 shadow-card">
        <h2 className="text-lg font-bold text-text-main mb-4">Monthly Trip Distribution</h2>
        <div className="flex items-end gap-2 h-44 pt-4">
          {monthlyData.map((m) => (
            <div key={m.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <span className="text-[10px] font-bold text-text-muted">{m.trips > 0 ? m.trips : ''}</span>
              <div
                className="w-full max-w-[32px] bg-primary/85 rounded-t-lg transition-all"
                style={{ height: `${Math.max(4, Math.round((m.trips / maxTrips) * 120))}px` }}
              ></div>
              <span className="text-[11px] font-medium text-text-muted">{m.month}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Insights;
