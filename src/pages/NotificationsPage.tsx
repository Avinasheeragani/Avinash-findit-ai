import React, { useState } from 'react';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { useFindIt } from '../context/FindItContext';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    setActivePage,
  } = useFindIt();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible = notifications.filter((n) => (filter === 'unread' ? !n.read : true));

  const formatType = (type: string) =>
    type
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Smart Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real-time alerts from Recovery Coordinator and Ownership Verification Agent ({unreadCount} unread).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                filter === 'unread'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-cyan-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-slate-800"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {visible.map((notif) => (
          <div
            key={notif.id}
            onClick={() => markNotificationRead(notif.id)}
            className={`flex cursor-pointer flex-col gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
              notif.read
                ? 'border-slate-200 bg-white dark:border-slate-800/80 dark:bg-slate-900/45'
                : 'border-cyan-300 bg-cyan-50/70 dark:border-cyan-500/40 dark:bg-blue-950/35'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={notif.read ? 'text-slate-500 dark:text-slate-400' : 'font-semibold text-cyan-700 dark:text-cyan-300'}>
                  {formatType(notif.type)}
                </span>
                <span className="text-slate-400 dark:text-slate-600">·</span>
                <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                  {new Date(notif.timestamp).toLocaleString()}
                </span>
                {!notif.read && (
                  <>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="font-semibold text-cyan-700 dark:text-cyan-400">Unread</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {notif.title}
              </h2>
              <p className="text-sm text-slate-700 dark:text-slate-300">{notif.message}</p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                markNotificationRead(notif.id);
                setActivePage(notif.targetPage);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-semibold text-cyan-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-cyan-300 dark:hover:bg-slate-700"
            >
              Inspect
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        {visible.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900/60">
            <Bell className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
            <p className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
              No Notifications to Display
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              You are completely caught up on all matches and verification updates.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
