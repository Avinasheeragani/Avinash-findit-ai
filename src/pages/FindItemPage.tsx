import React, { useMemo, useState } from 'react';
import { Lock, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { ItemCategory, MatchWeights } from '../types/findit';
import { DEFAULT_MATCH_WEIGHTS } from '../utils/matchingEngine';
import { ItemVisual } from '../components/ItemVisual';

const CATEGORIES: Array<'All' | ItemCategory> = [
  'All',
  'Electronics',
  'Wallets',
  'Identity Cards',
  'Books',
  'Bags',
  'Keys',
  'Clothing',
  'Accessories',
  'Other',
];

export const FindItemPage: React.FC = () => {
  const {
    items,
    matches,
    weights,
    setWeights,
    openVerificationForMatch,
    setActivePage,
  } = useFindIt();

  const [viewMode, setViewMode] = useState<'matches' | 'catalog'>('matches');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ItemCategory>('All');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [showWeights, setShowWeights] = useState(false);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      const lost = items.find((i) => i.id === m.lostItemId);
      const found = items.find((i) => i.id === m.foundItemId);
      if (!lost || !found) return false;
      if (categoryFilter !== 'All' && lost.category !== categoryFilter && found.category !== categoryFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${lost.title} ${lost.description} ${found.title} ${lost.locationName} ${found.locationName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, items, matches, search]);

  const filteredCatalog = useMemo(() => {
    return items.filter((item) => {
      if (item.flagged) return false;
      if (typeFilter !== 'all' && item.reportType !== typeFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.title} ${item.description} ${item.locationName} ${item.color} ${item.brandModel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, items, search, typeFilter]);

  const totalWeight =
    weights.image +
    weights.description +
    weights.category +
    weights.color +
    weights.location +
    weights.datetime +
    weights.brand;

  const updateWeight = (key: keyof MatchWeights, value: number) => {
    setWeights({ ...weights, [key]: value });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Find My Item &amp; Intelligent Match Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Compare lost and found reports using configurable 7-factor confidence scoring. Confidence alone never approves ownership.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode('matches')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'matches'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              AI Match Pairs ({filteredMatches.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('catalog')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'catalog'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All Reports ({filteredCatalog.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowWeights((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-cyan-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Weights
          </button>
        </div>
      </div>

      {/* Configurable Weights Panel */}
      {showWeights && (
        <div className="rounded-xl border border-cyan-200 bg-white p-5 shadow-xs dark:border-cyan-500/25 dark:bg-slate-900/75">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Configurable Matching Engine Weights (Total: {totalWeight}%)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Adjust relative importance; scores normalize automatically across active signals.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWeights(DEFAULT_MATCH_WEIGHTS)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Reset Defaults (30/20/15/10/10/10/5)
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300">{label}</span>
                  <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                    {weights[key]}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={weights[key]}
                  onChange={(e) => updateWeight(key, Number(e.target.value))}
                  className="w-full accent-cyan-600 dark:accent-cyan-400"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by item name, campus location, colour, or keyword..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900/90 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | ItemCategory)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900/90 dark:text-white dark:focus:border-cyan-400"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>
        {viewMode === 'catalog' && (
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            {(['all', 'lost', 'found'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                  typeFilter === t
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results View */}
      {viewMode === 'matches' ? (
        <div className="space-y-5">
          {filteredMatches.map((match) => {
            const lost = items.find((i) => i.id === match.lostItemId);
            const found = items.find((i) => i.id === match.foundItemId);
            if (!lost || !found) return null;
            return (
              <div
                key={match.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-900/65 dark:hover:border-cyan-500/35"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <p className="text-xs text-cyan-700 dark:text-cyan-300">
                      Match Candidate · {lost.category} · ~{match.distanceMeters}m campus separation
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                      {lost.title} ↔ {found.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Match Confidence</p>
                      <p className="font-mono text-2xl font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                        {match.confidenceScore}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openVerificationForMatch(match)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Verify Ownership
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Lost Item Card */}
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/70 lg:col-span-4">
                    <ItemVisual
                      imageUrl={lost.imageUrl}
                      title={lost.title}
                      category={lost.category}
                      color={lost.color}
                      className="h-40 w-full"
                    />
                    <div className="p-3.5">
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                        Lost Report · {lost.date} {lost.time}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{lost.title}</p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{lost.locationName}</p>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-700 dark:text-slate-300">{lost.description}</p>
                    </div>
                  </div>

                  {/* Found Item Card */}
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/70 lg:col-span-4">
                    <ItemVisual
                      imageUrl={found.imageUrl}
                      title={found.title}
                      category={found.category}
                      color={found.color}
                      className="h-40 w-full"
                    />
                    <div className="p-3.5">
                      <p className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
                        Found Item · {found.date} {found.time}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{found.title}</p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {found.locationName}
                        {found.storageLocation ? ` · Desk: ${found.storageLocation}` : ''}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-700 dark:text-slate-300">{found.description}</p>
                    </div>
                  </div>

                  {/* Explainable Breakdown */}
                  <div className="flex flex-col justify-between space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70 lg:col-span-4">
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">Signal Breakdown</p>
                      {[
                        ['Image', match.breakdown.image],
                        ['Description', match.breakdown.description],
                        ['Category', match.breakdown.category],
                        ['Colour', match.breakdown.color],
                        ['Location', match.breakdown.location],
                        ['Date & Time', match.breakdown.datetime],
                        ['Brand/Model', match.breakdown.brand],
                      ].map(([label, score]) => (
                        <div key={String(label)} className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600 dark:text-slate-400">{label}</span>
                            <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">{score}%</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                      <p className="text-emerald-700 dark:text-emerald-300">
                        Matches: {match.matchingTraits.slice(0, 3).join(' · ') || 'Partial overlap'}
                      </p>
                      {match.differences.length > 0 && (
                        <p className="mt-1 text-amber-700 dark:text-amber-300">
                          Differences: {match.differences.join(' · ')}
                        </p>
                      )}
                      <p className="mt-1.5 text-slate-600 dark:text-slate-400">{match.explanation}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredMatches.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900/60">
              <Sparkles className="mx-auto h-7 w-7 text-cyan-700 dark:text-cyan-400" />
              <p className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
                No Matching Pairs Found for This Filter
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Try clearing your search query or adjusting category filters.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCatalog.map((item) => (
            <div
              key={item.id}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-colors hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-900/65 dark:hover:border-cyan-500/40"
            >
              <ItemVisual
                imageUrl={item.imageUrl}
                title={item.title}
                category={item.category}
                color={item.color}
                className="h-44 w-full"
              />
              <div className="p-4">
                <p className="text-xs text-cyan-700 dark:text-cyan-300">
                  {item.reportType === 'lost' ? 'Lost' : 'Found'} · {item.category} · {item.date}
                </p>
                <h3 className="mt-1 truncate font-display text-base font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{item.locationName}</p>
                <p className="mt-2 line-clamp-2 text-xs text-slate-700 dark:text-slate-300">{item.description}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Stage: {item.status}</span>
                  <button
                    type="button"
                    onClick={() => setActivePage('recovery-tracking')}
                    className="font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
                  >
                    Track Case →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
