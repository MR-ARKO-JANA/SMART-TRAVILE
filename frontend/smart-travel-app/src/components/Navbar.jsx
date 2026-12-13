import React, { useState } from 'react';
import { Search, Bell, LogIn, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/trips?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/trips');
    }
  };

  return (
    <div className="h-[80px] flex items-center justify-between px-8 bg-transparent w-full">
      <form onSubmit={handleSearch} className="flex-1 max-w-[400px]">
        <div className="relative flex items-center w-full h-10 rounded-full bg-white shadow-sm border border-gray-100 px-4">
          <Search className="w-4 h-4 text-gray-400 mr-2" />
          <input
            id="navbar-search"
            name="search"
            aria-label="Search trips and destinations"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search trips, destinations..."
            className="w-full bg-transparent outline-none text-sm text-text-main placeholder:text-gray-400"
          />
        </div>
      </form>

      <div className="flex items-center gap-4">
        <span className="px-3 py-1.5 rounded-full bg-blue-50 text-primary text-xs font-semibold border border-blue-100">
          🇮🇳 INR (₹)
        </span>

        <Link
          to="/alerts"
          title="Travel & Weather Alerts"
          className="relative p-2 text-gray-500 hover:text-primary transition-colors bg-white rounded-full shadow-sm border border-gray-100"
        >
          <Bell className="w-5 h-5" />
        </Link>

        {user ? (
          <div className="flex items-center gap-3">
            <Link to="/profile" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary shadow-sm bg-primary/10 flex items-center justify-center font-bold text-primary">
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className="text-sm font-semibold text-text-main hidden md:inline">{user.name}</span>
            </Link>
            <button
              onClick={logout}
              className="p-2 text-gray-400 hover:text-red-600 transition-colors bg-white rounded-full shadow-sm border border-gray-100"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </Link>
        )}
      </div>
    </div>
  );
};

export default Navbar;
