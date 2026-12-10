import React, { useState } from 'react';
import { Bot, LogOut, Moon, RotateCcw, Shield, Sun, UserCheck, UserPlus } from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { MatchWeights, UserRole } from '../types/findit';
import { DEFAULT_MATCH_WEIGHTS } from '../utils/matchingEngine';

export const SettingsPage: React.FC = () => {
  const {
    theme,
    setTheme,
    currentUser,
    authToken,
    adminClaimed,
    adminEmailHint,
    switchRole,
    loginUser,
    registerUser,
    claimAdminAccount,
    logoutUser,
    weights,
    setWeights,
    geminiAvailable,
    resetDemoData,
    pushToast,
  } = useFindIt();

  const [loginEmail, setLoginEmail] = useState(adminEmailHint);
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('student');
  const [regDept, setRegDept] = useState('');
  const [adminSetupPass, setAdminSetupPass] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.includes('@') || !loginPassword) {
      pushToast('Credentials Required', 'Enter both email and password.', 'warning');
      return;
    }
    await loginUser(loginEmail, loginPassword);
    setLoginPassword('');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regName.trim().length < 2 || !regEmail.includes('@') || regPassword.length < 6) {
      pushToast('Invalid Registration', 'Enter full name, valid email, and password (6+ chars).', 'warning');
      return;
    }
    const ok = await registerUser(regName, regEmail, regRole, regDept, regPassword);
    if (ok) {
      setRegName('');
      setRegEmail('');
      setRegPassword('');
      setRegDept('');
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminSetupPass.length < 6) {
      pushToast('Password Too Short', 'Use at least 6 characters.', 'warning');
      return;
    }
    const ok = await claimAdminAccount(adminSetupPass, 'Dr. Elena Vance', adminEmailHint);
    if (ok) setAdminSetupPass('');
  };

  const updateWeight = (key: keyof MatchWeights, value: number) => {
    setWeights({ ...weights, [key]: value });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Settings, Appearance &amp; Authentication
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Switch between Light and Dark mode, authenticate with JWT sessions, register campus accounts, or configure matching weights.
        </p>
      </div>

      {/* Appearance & Theme Switcher */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Appearance &amp; Theme Mode
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Choose between the high-contrast Light Daylight interface or the Dark Command Center interface.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Sun className="h-4 w-4 text-amber-500" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                theme === 'dark'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Moon className="h-4 w-4 text-cyan-400" />
              Dark Mode
            </button>
          </div>
        </div>
      </div>

      {/* Role & Account Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-cyan-700 dark:text-cyan-300">
              <UserCheck className="h-5 w-5" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Active Session &amp; Sign In
              </h2>
            </div>
            {authToken && (
              <button
                type="button"
                onClick={logoutUser}
                className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            Signed in as <strong className="text-slate-900 dark:text-white">{currentUser.name}</strong> ({currentUser.email}) · Role:{' '}
            <strong className="text-cyan-700 dark:text-cyan-300 uppercase">{currentUser.role}</strong>
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {(['student', 'finder'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => switchRole(role)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                  currentUser.role === role
                    ? 'border-blue-600 bg-blue-600 text-white dark:border-cyan-400'
                    : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Demo {role === 'student' ? 'Student / User' : 'Finder'}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Sign In with Email &amp; Password
            </label>
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
            />
            <div className="flex gap-2">
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Password"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
              />
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Sign In
              </button>
            </div>
          </form>

          {!adminClaimed && (
            <form onSubmit={handleClaimAdmin} className="mt-4 space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-500/25 dark:bg-amber-950/15">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                <Shield className="h-3.5 w-3.5" />
                First-Run Admin Setup ({adminEmailHint})
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminSetupPass}
                  onChange={(e) => setAdminSetupPass(e.target.value)}
                  placeholder="Set admin password (6+ chars)"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  Claim Admin
                </button>
              </div>
            </form>
          )}
        </div>

        <form
          onSubmit={handleRegister}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/65"
        >
          <div className="flex items-center gap-2.5 text-cyan-700 dark:text-cyan-300">
            <UserPlus className="h-5 w-5" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Register New Account
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder="Full Name"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
            />
            <input
              type="email"
              required
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="Campus Email"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
            />
          </div>
          <input
            type="password"
            required
            minLength={6}
            value={regPassword}
            onChange={(e) => setRegPassword(e.target.value)}
            placeholder="Password (minimum 6 characters)"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={regRole}
              onChange={(e) => setRegRole(e.target.value as UserRole)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-cyan-400"
            >
              <option value="student">Student / User</option>
              <option value="finder">Finder</option>
            </select>
            <input
              type="text"
              value={regDept}
              onChange={(e) => setRegDept(e.target.value)}
              placeholder="Department (e.g. Data Science)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg border border-cyan-300 bg-cyan-50 py-2 text-xs font-semibold text-cyan-900 hover:bg-cyan-100 dark:border-cyan-500/40 dark:bg-cyan-950/30 dark:text-cyan-200 dark:hover:bg-cyan-900/40"
          >
            Create &amp; Sign In
          </button>
        </form>
      </div>

      {/* Matching Engine Weights */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Matching Engine Signal Weights
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Default weights: Image 30% · Description 20% · Category 15% · Colour 10% · Location 10% · Date/Time 10% · Brand 5%.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWeights(DEFAULT_MATCH_WEIGHTS)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Reset Defaults
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ['image', 'Image Similarity'],
              ['description', 'Description Similarity'],
              ['category', 'Category Match'],
              ['color', 'Colour Similarity'],
              ['location', 'Location Proximity'],
              ['datetime', 'Date & Time'],
              ['brand', 'Brand & Model'],
            ] as Array<[keyof MatchWeights, string]>
          ).map(([key, label]) => (
            <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">{label}</span>
                <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                  {weights[key]}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={weights[key]}
                onChange={(e) => updateWeight(key, Number(e.target.value))}
                className="mt-2 w-full accent-cyan-600 dark:accent-cyan-400"
              />
            </div>
          ))}
        </div>
      </div>

      {/* System Mode & Refresh Data */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
        <div className="flex items-start gap-3">
          <Bot className="mt-0.5 h-5 w-5 text-cyan-700 dark:text-cyan-400" />
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              AI Execution Environment: {geminiAvailable ? 'LIVE AI + Fallback' : 'DEMO Pipeline'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Backend REST API, Socket.IO real-time events, and Multer image storage are connected.
            </p>
          </div>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sync with Server
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setConfirmReset(false);
              }}
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Confirm Sync
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
