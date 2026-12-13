import React from 'react';
import { Settings as SettingsIcon, User, Lock, Bell, Shield, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Settings = () => {
  const { user, logout } = useAuth();

  const sections = [
    {
      title: 'Profile & Account',
      desc: 'Update your name, location, bio, and view your travel statistics.',
      to: '/profile',
      icon: User,
      color: 'bg-blue-50 text-primary',
    },
    {
      title: 'Privacy & Data Consent',
      desc: 'Control research data sharing, location permissions, and analytics.',
      to: '/privacy',
      icon: Lock,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      title: 'Travel & Weather Alerts',
      desc: 'View live OpenWeatherMap advisories and regional travel alerts.',
      to: '/alerts',
      icon: Bell,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      title: 'Safety & Emergency SOS',
      desc: 'Access Indian emergency helplines and live GPS location sharing.',
      to: '/safety',
      icon: Shield,
      color: 'bg-red-50 text-red-600',
    },
  ];

  return (
    <div className="max-w-[900px] mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
          <SettingsIcon className="w-6 h-6" /> Settings
        </h1>
        <p className="text-text-muted text-sm mt-1">Manage your account, privacy, alerts, and safety preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {sections.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="bg-white rounded-2xl p-5 shadow-card hover:shadow-md transition flex items-start gap-4"
          >
            <div className={`w-11 h-11 rounded-xl ${item.color} flex items-center justify-center shrink-0`}>
              <item.icon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-text-main text-sm">{item.title}</h2>
              <p className="text-xs text-text-muted mt-1 leading-relaxed">{item.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-card flex items-center justify-between">
        <div>
          <p className="font-bold text-text-main text-sm">Session</p>
          <p className="text-xs text-text-muted mt-0.5">
            {user ? `Signed in as ${user.name} (${user.email})` : 'Currently not signed in'}
          </p>
        </div>
        {user ? (
          <button
            onClick={logout}
            className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        ) : (
          <Link
            to="/login"
            className="px-4 py-2 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
          >
            Sign In
          </Link>
        )}
      </div>
    </div>
  );
};

export default Settings;
