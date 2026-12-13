import React, { useState, useEffect } from 'react';
import { AlertTriangle, Info, CloudRain, Bell, CheckCircle, X, RefreshCw } from 'lucide-react';
import api from '../services/api';

const alertTypeConfig = {
  warning: { icon: AlertTriangle, bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', badge: 'bg-yellow-100 text-yellow-700' },
  danger: { icon: AlertTriangle, bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', badge: 'bg-red-100 text-red-700' },
  info: { icon: Info, bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-700' },
  weather: { icon: CloudRain, bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', badge: 'bg-purple-100 text-purple-700' },
};

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAlerts = async (refresh = false) => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get(refresh ? '/alerts?refresh=true' : '/alerts');
      setAlerts(Array.isArray(data) ? data.map((a) => ({ ...a, read: false })) : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load live alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts(false);
  }, []);

  const markAsRead = (id) => setAlerts(alerts.map((a) => (a.id === id ? { ...a, read: true } : a)));
  const dismiss = (id) => setAlerts(alerts.filter((a) => a.id !== id));
  const markAllRead = () => setAlerts(alerts.map((a) => ({ ...a, read: true })));

  const unreadCount = alerts.filter((a) => !a.read).length;
  const filtered =
    filter === 'all'
      ? alerts
      : filter === 'unread'
      ? alerts.filter((a) => !a.read)
      : alerts.filter((a) => a.alert_type === filter);

  return (
    <div className="max-w-[900px] mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
            <Bell className="w-6 h-6" /> Live Travel & Weather Alerts
          </h1>
          <p className="text-text-muted text-sm mt-1">{unreadCount} unread alert(s) • Real-time OpenWeatherMap & DB advisories</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchAlerts(true)}
            disabled={loading}
            className="px-4 py-2 bg-white text-text-main border border-gray-200 rounded-xl text-xs font-semibold hover:bg-gray-50 transition flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Live
          </button>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="px-4 py-2 bg-white text-primary border border-blue-200 rounded-xl text-xs font-semibold hover:bg-blue-50 transition flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Mark all read
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm font-semibold">{error}</div>
      )}

      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'unread', 'weather', 'warning', 'danger', 'info'].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize transition ${filter === f ? 'bg-primary text-white' : 'bg-white text-text-muted shadow-card hover:bg-gray-50'}`}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-12 shadow-card text-center text-text-muted text-sm">Fetching live weather & travel alerts...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 shadow-card text-center">
          <p className="text-4xl mb-3">✅</p>
          <p className="text-text-muted font-semibold">No alerts match this filter</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((alert) => {
            const cfg = alertTypeConfig[alert.alert_type] || alertTypeConfig.info;
            const Icon = cfg.icon;
            return (
              <div key={alert.id} className={`rounded-2xl p-5 border ${cfg.bg} ${cfg.border} ${!alert.read ? 'shadow-md' : 'opacity-80'} transition-all`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl ${cfg.badge} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className={`font-bold text-sm ${cfg.text}`}>{alert.title}</h3>
                        {!alert.read && <span className="w-2 h-2 bg-primary rounded-full"></span>}
                        {alert.source && <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/80 text-text-muted font-semibold">{alert.source}</span>}
                      </div>
                      <p className="text-xs text-text-main mt-1 leading-relaxed">{alert.message}</p>
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-text-muted font-medium">
                        <span>📍 {alert.location}</span>
                        <span>🕒 {new Date(alert.created_at).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {!alert.read && (
                      <button onClick={() => markAsRead(alert.id)} className="p-1.5 text-gray-400 hover:text-primary rounded-lg transition" title="Mark as read">
                        <CheckCircle className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => dismiss(alert.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg transition" title="Dismiss">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Alerts;
