import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  CheckCircle2,
  FilePlus2,
  Home,
  LayoutDashboard,
  MapPin,
  Menu,
  Moon,
  PackageCheck,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { NavPage, UserRole } from '../types/findit';

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    theme,
    toggleTheme,
    activePage,
    setActivePage,
    currentUser,
    switchRole,
    unreadCount,
    geminiAvailable,
    runAiDetectiveDemo,
    isDemoRunning,
    toasts,
    dismissToast,
  } = useFindIt();

  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: NavItem[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'report-lost', label: 'Report Lost', icon: FilePlus2 },
    { id: 'report-found', label: 'Report Found', icon: PackageCheck },
    { id: 'find-item', label: 'Find My Item', icon: Search },
    { id: 'ai-detective', label: 'AI Detective Center', icon: Bot },
    { id: 'campus-map', label: 'Smart Campus Map', icon: MapPin },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'recovery-tracking', label: 'Recovery Tracking', icon: CheckCircle2 },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'admin-panel', label: 'Admin Panel', icon: ShieldAlert },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activePage)?.label || 'Workspace';

  const handleNavClick = (id: NavPage) => {
    setActivePage(id);
    setMobileOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060B18] dark:text-slate-100 detective-grid-bg transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white/95 dark:border-slate-800/80 dark:bg-[#070D1D]/95 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 px-5 py-4">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="text-left"
          >
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              FindIt AI
            </span>
            <p className="text-[11px] text-cyan-700 dark:text-cyan-400">
              {geminiAvailable ? 'LIVE AI · Gemini Connected' : 'DEMO MODE · Campus Sandbox'}
            </p>
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary Sidebar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-600/20 dark:text-cyan-300 dark:border-cyan-500/30'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-blue-600 dark:text-cyan-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="ml-2 rounded-md bg-cyan-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 dark:border-slate-800/80 p-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <UserCheck className="h-4 w-4 text-cyan-700 dark:text-cyan-400" />
              <span className="truncate">{currentUser.name}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
              Role: {currentUser.role.toUpperCase()} · {currentUser.campusId}
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-200/80 dark:bg-slate-950 p-1">
              {(['student', 'finder', 'admin'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchRole(r)}
                  className={`rounded-md py-1 text-[11px] font-medium capitalize transition-colors ${
                    currentUser.role === r
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#070D1D] p-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                FindIt AI
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-600/20 dark:text-cyan-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="font-mono text-xs text-cyan-700 dark:text-cyan-300 tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 dark:border-slate-800/80 dark:bg-[#060B18]/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                  FindIt AI / <span className="font-medium text-cyan-700 dark:text-cyan-300">{activeNavLabel}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-blue-600" />
                    <span className="hidden sm:inline">Dark</span>
                  </>
                )}
              </button>
              <span className="hidden md:inline-block rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-300 whitespace-nowrap">
                {geminiAvailable ? 'LIVE AI + DEMO' : 'DEMO MODE'}
              </span>
              <button
                type="button"
                onClick={runAiDetectiveDemo}
                disabled={isDemoRunning}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isDemoRunning ? 'Investigating...' : 'Run AI Detective Demo'}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="flex items-start justify-between gap-3 rounded-xl border border-cyan-300 bg-white/95 p-4 shadow-xl dark:border-cyan-500/30 dark:bg-[#0B1328]/95 dark:shadow-2xl backdrop-blur-md"
          >
            <div>
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
