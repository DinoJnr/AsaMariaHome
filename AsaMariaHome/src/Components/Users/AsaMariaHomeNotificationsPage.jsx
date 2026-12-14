import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  Wallet,
  Building,
  Tag,
  ShieldAlert,
  ArrowRight,
  Inbox,
  Check,
  Ticket,
  CalendarDays
} from 'lucide-react';

const initialNotifications = [
  {
    id: '1',
    title: 'Booking Confirmed',
    message: 'Your short-let reservation at Lekki Phase 1 Luxury Villa has been confirmed for Oct 12–15.',
    category: 'bookings',
    time: '10m ago',
    read: false,
    link: '/my-bookings',
    icon: CalendarDays,
    color: 'bg-emerald-50 text-emerald-600 border-emerald-200'
  },
  {
    id: '2',
    title: 'Escrow Deposit Received',
    message: '₦450,000 has been credited to your escrow wallet from Client #4092.',
    category: 'wallet',
    time: '1h ago',
    read: false,
    link: '/wallet',
    icon: Wallet,
    color: 'bg-brand-50 text-brand-600 border-brand-200'
  },
  {
    id: '3',
    title: 'Land Price Reduction Alert',
    message: 'A 600sqm residential plot in Victoria Island dropped in price by 5%.',
    category: 'listings',
    time: '5h ago',
    read: false,
    link: '/listings/buy-land',
    icon: Tag,
    color: 'bg-amber-50 text-amber-600 border-amber-200'
  },
  {
    id: '4',
    title: 'Digital Gate Pass Issued',
    message: 'Your gate access digital QR code for Royal Gardens Estate is active.',
    category: 'passes',
    time: '1d ago',
    read: true,
    link: '/my-passes',
    icon: Ticket,
    color: 'bg-brand-50 text-brand-600 border-brand-200'
  },
  {
    id: '5',
    title: 'Security Alert',
    message: 'New login detected from Chrome on macOS in Lagos, Nigeria.',
    category: 'system',
    time: '2d ago',
    read: true,
    link: '/profile',
    icon: ShieldAlert,
    color: 'bg-slate-100 text-slate-600 border-slate-200'
  }
];

export function AsaMariaHomeNotificationsPage() {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);

  // Filter notification stream by tab
  const filteredNotifications = notifications.filter((item) => {
    if (activeTab === 'unread') return !item.read;
    if (activeTab === 'wallet') return item.category === 'wallet';
    if (activeTab === 'bookings') return item.category === 'bookings' || item.category === 'passes';
    if (activeTab === 'system') return item.category === 'system' || item.category === 'listings';
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Actions
  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const toggleReadStatus = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const handleDelete = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(filteredNotifications.map((n) => n.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBatchDelete = () => {
    setNotifications((prev) => prev.filter((n) => !selectedIds.includes(n.id)));
    setSelectedIds([]);
  };

  const tabs = [
    { id: 'all', label: 'All', count: notifications.length },
    { id: 'unread', label: 'Unread', count: unreadCount },
    { id: 'wallet', label: 'Escrow & Wallet' },
    { id: 'bookings', label: 'Bookings & Passes' },
    { id: 'system', label: 'Listings & Alerts' }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-sans">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-surface-900">Notifications</h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 text-xs font-mono font-bold bg-brand-600 text-white rounded-full">
                {unreadCount} new
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time updates regarding escrow transactions, bookings, and account activity.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="self-start md:self-auto flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded-xl transition-colors"
          >
            <CheckCheck className="w-4 h-4 text-brand-600" />
            Mark all as read
          </button>
        )}
      </div>

      {/* Filter Navigation & Batch Operations */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedIds([]);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-surface-100 border border-surface-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] rounded-md font-mono ${
                    activeTab === tab.id
                      ? 'bg-white/20 text-white'
                      : 'bg-surface-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Delete Selected Trigger */}
        {selectedIds.length > 0 && (
          <button
            onClick={handleBatchDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Selected ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Main Notifications Stream */}
      <div className="bg-white border border-surface-200 rounded-2xl shadow-sm overflow-hidden">
        {filteredNotifications.length > 0 && (
          <div className="p-3.5 bg-surface-50 border-b border-surface-200 flex items-center justify-between text-xs text-slate-500 font-medium">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={
                  selectedIds.length === filteredNotifications.length &&
                  filteredNotifications.length > 0
                }
                onChange={handleSelectAll}
                className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>Select all shown</span>
            </label>
            <span className="font-mono text-[11px]">
              Showing {filteredNotifications.length} notification(s)
            </span>
          </div>
        )}

        {filteredNotifications.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-surface-100 flex items-center justify-center text-slate-400 mb-3">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-surface-900">No notifications here</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              {activeTab === 'unread'
                ? "You're all caught up! No unread notifications."
                : 'There are no notifications matching your active filter.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-surface-100">
            {filteredNotifications.map((n) => {
              const CategoryIcon = n.icon || Bell;
              const isSelected = selectedIds.includes(n.id);

              return (
                <div
                  key={n.id}
                  className={`p-4 transition-all flex items-start gap-3.5 group ${
                    !n.read ? 'bg-brand-50/20' : 'hover:bg-surface-50/80'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleSelect(n.id)}
                    className="mt-1 w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />

                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${n.color}`}
                  >
                    <CategoryIcon className="w-5 h-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <h4
                          className={`text-sm font-bold ${
                            !n.read ? 'text-surface-900' : 'text-slate-700'
                          }`}
                        >
                          {n.title}
                        </h4>
                        {!n.read && (
                          <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0"></span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 shrink-0">
                        {n.time}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed mb-2.5">
                      {n.message}
                    </p>

                    {n.link && (
                      <Link
                        to={n.link}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                      >
                        <span>View details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => toggleReadStatus(n.id)}
                      title={n.read ? 'Mark as unread' : 'Mark as read'}
                      className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-white rounded-lg border border-transparent hover:border-surface-200 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(n.id)}
                      title="Delete notification"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}