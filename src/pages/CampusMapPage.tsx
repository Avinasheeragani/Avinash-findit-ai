import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin, Search } from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { ItemCategory } from '../types/findit';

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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const CampusMapPage: React.FC = () => {
  const { theme, items, locations, setActivePage } = useFindIt();
  const isDark = theme === 'dark';
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [locationQuery, setLocationQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ItemCategory>('All');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (item.flagged) return false;
      if (typeFilter !== 'all' && item.reportType !== typeFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (locationQuery.trim()) {
        const q = locationQuery.toLowerCase();
        if (!`${item.locationName} ${item.title}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, items, locationQuery, typeFilter]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [37.4274, -122.1704],
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!group || !map) return;

    group.clearLayers();

    const titleColor = isDark ? '#F8FAFC' : '#0F172A';
    const subColor = isDark ? '#94A3B8' : '#475569';
    const bodyColor = isDark ? '#CBD5E1' : '#334155';
    const zoneAccent = isDark ? '#38BDF8' : '#0284C7';
    const lostAccent = isDark ? '#FBBF24' : '#D97706';
    const foundAccent = isDark ? '#22D3EE' : '#0E7490';

    // Campus Building Markers (Electric Blue)
    locations.forEach((loc) => {
      if (
        locationQuery.trim() &&
        !loc.name.toLowerCase().includes(locationQuery.toLowerCase()) &&
        !loc.buildingType.toLowerCase().includes(locationQuery.toLowerCase())
      ) {
        return;
      }

      const buildingMarker = L.circleMarker([loc.lat, loc.lng], {
        radius: 10,
        color: '#60A5FA',
        weight: 2,
        fillColor: '#1E3A8A',
        fillOpacity: 0.85,
      });

      buildingMarker.bindPopup(
        `<div style="min-width:190px;font-family:sans-serif;">
          <div style="font-size:11px;color:${zoneAccent};font-weight:600;">${escapeHtml(loc.buildingType)} · Campus Demo Zone</div>
          <div style="font-size:14px;font-weight:700;color:${titleColor};margin-top:2px;">${escapeHtml(loc.name)}</div>
          <div style="font-size:12px;color:${bodyColor};margin-top:4px;">Drop-off: ${escapeHtml(loc.deskInfo)}</div>
        </div>`
      );
      buildingMarker.addTo(group);
    });

    // Lost (Amber) and Found (Cyan) Item Markers with slight deterministic jitter
    filteredItems.forEach((item, idx) => {
      const loc = locations.find((l) => l.id === item.locationId) || locations[0];
      if (!loc) return;

      const angle = (idx * 1.45) % (Math.PI * 2);
      const radiusOffset = 0.00022 + (idx % 3) * 0.0001;
      const lat = loc.lat + Math.sin(angle) * radiusOffset;
      const lng = loc.lng + Math.cos(angle) * radiusOffset;

      const isLost = item.reportType === 'lost';
      const marker = L.circleMarker([lat, lng], {
        radius: 7,
        color: isLost ? '#F59E0B' : '#22D3EE',
        weight: 2,
        fillColor: isLost ? '#EA580C' : '#0891B2',
        fillOpacity: 0.92,
      });

      marker.bindPopup(
        `<div style="min-width:200px;font-family:sans-serif;">
          <div style="font-size:11px;font-weight:700;color:${isLost ? lostAccent : foundAccent};">
            ${isLost ? 'LOST ITEM' : 'FOUND ITEM'} · ${escapeHtml(item.category)}
          </div>
          <div style="font-size:14px;font-weight:700;color:${titleColor};margin-top:3px;">${escapeHtml(item.title)}</div>
          <div style="font-size:12px;color:${subColor};margin-top:3px;">${escapeHtml(item.locationName)} · ${escapeHtml(item.date)}</div>
          <div style="font-size:12px;color:${bodyColor};margin-top:4px;">Stage: ${escapeHtml(item.status)}</div>
        </div>`
      );
      marker.addTo(group);
    });
  }, [filteredItems, isDark, locationQuery, locations]);

  const focusLocation = (lat: number, lng: number) => {
    mapInstanceRef.current?.setView([lat, lng], 17, { animate: true });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Smart Campus Map
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Interactive OpenStreetMap overlay of fictional Northbridge University campus zones, lost items, and found item desks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActivePage('find-item')}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-cyan-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-slate-800"
        >
          Compare Matches →
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            placeholder="Search campus building or item..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | ItemCategory)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:border-cyan-400"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>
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
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700 dark:text-slate-300">
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-blue-400 bg-blue-900" />
          Campus Buildings &amp; Security Desks
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-amber-400 bg-orange-600" />
          Lost Item Reports ({filteredItems.filter((i) => i.reportType === 'lost').length})
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-cyan-400 bg-cyan-600" />
          Found Item Reports ({filteredItems.filter((i) => i.reportType === 'found').length})
        </span>
      </div>

      {/* Map + Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <div ref={mapContainerRef} className="h-[480px] w-full" />
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/65 lg:col-span-4">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Fictional Campus Zones (Click to Focus)
          </h2>
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {locations.map((loc) => {
              const count = filteredItems.filter((i) => i.locationId === loc.id).length;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => focusLocation(loc.lat, loc.lng)}
                  className="flex w-full items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-cyan-500/40"
                >
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                      <MapPin className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-400" />
                      {loc.shortName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {loc.buildingType} · {loc.deskInfo}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-cyan-700 dark:text-cyan-300 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
