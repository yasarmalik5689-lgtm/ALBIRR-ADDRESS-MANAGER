import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckSquare,
  Globe2,
  MapPin,
  PenLine,
  Search,
} from 'lucide-react';

export default function DashboardPage({
  dashboard,
  onQuickSearch,
  onNavigateDirectory,
  onNavigateSelected,
}) {
  const [searchInput, setSearchInput] = useState('');

  if (!dashboard) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading Albirr directory dashboard...
      </div>
    );
  }

  const { totals, by_type, by_district, by_region, recent_schools } = dashboard;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onQuickSearch(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      {/* Hero + Quick Search */}
      <div className="rounded-2xl bg-gradient-to-br from-blue-950 via-blue-900 to-sky-800 p-6 text-white shadow-lg">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center rounded-full bg-sky-400/20 px-3 py-1 text-xs font-medium tracking-wide text-sky-100">
              SCHOOL DIRECTORY · COURIER MANAGEMENT
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Albirr Schools Courier Hub
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-sky-100/90">
              Search active Albirr institutions, select multiple schools with checkboxes, review or
              correct addresses, and print A4 dispatch lists or cut-and-paste courier labels.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full max-w-md">
            <label className="sr-only">Quick Search Schools</label>
            <div className="flex overflow-hidden rounded-xl bg-white p-1.5 shadow-md">
              <div className="flex flex-1 items-center gap-2 px-2.5 text-slate-500">
                <Search className="h-4 w-4 shrink-0" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search school, district, PIN, or phone..."
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-blue-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-900"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <button
          type="button"
          onClick={() => onNavigateDirectory({ listView: 'schools' })}
          className="flex items-start justify-between rounded-2xl border border-sky-200 bg-white p-5 text-left shadow-sm transition hover:border-sky-400 hover:shadow-md"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Schools
            </p>
            <p className="mt-2 text-3xl font-bold text-blue-950">{totals.active_schools}</p>
            <p className="mt-1 text-xs text-slate-500">
              +{totals.inactive_schools} inactive archived
            </p>
          </div>
          <div className="rounded-xl bg-sky-100 p-3 text-blue-900">
            <Building2 className="h-6 w-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateDirectory({ listView: 'manual' })}
          className="flex items-start justify-between rounded-2xl border border-sky-200 bg-white p-5 text-left shadow-sm transition hover:border-sky-400 hover:shadow-md"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Manual Addresses
            </p>
            <p className="mt-2 text-3xl font-bold text-blue-950">
              {totals.manual_addresses || 0}
            </p>
            <p className="mt-1 text-xs text-sky-700">Saved custom address list →</p>
          </div>
          <div className="rounded-xl bg-blue-950 p-3 text-sky-300">
            <PenLine className="h-6 w-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={onNavigateSelected}
          className="flex items-start justify-between rounded-2xl border border-sky-200 bg-white p-5 text-left shadow-sm transition hover:border-sky-400 hover:shadow-md"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Selected for Courier
            </p>
            <p className="mt-2 text-3xl font-bold text-sky-600">
              {totals.selected_for_courier}
            </p>
            <p className="mt-1 text-xs text-sky-700">Review & print courier batch →</p>
          </div>
          <div className="rounded-xl bg-sky-50 p-3 text-sky-600">
            <CheckSquare className="h-6 w-6" />
          </div>
        </button>

        <div className="flex items-start justify-between rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Districts & Zones
            </p>
            <p className="mt-2 text-3xl font-bold text-blue-950">{totals.districts_covered}</p>
            <p className="mt-1 text-xs text-slate-500">
              Across {totals.regions_covered} states / countries
            </p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3 text-blue-900">
            <Globe2 className="h-6 w-6" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateDirectory({ address_status: 'incomplete' })}
          className="flex items-start justify-between rounded-2xl border border-sky-200 bg-white p-5 text-left shadow-sm transition hover:border-amber-300 hover:shadow-md"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Incomplete Addresses
            </p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {totals.incomplete_addresses}
            </p>
            <p className="mt-1 text-xs text-amber-700">Click to review & fill details →</p>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </button>
      </div>

      {/* Affiliation Type + Region Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-blue-950">By Affiliation Type</h2>
          <p className="text-xs text-slate-500">Click a category to filter directory</p>
          <div className="mt-4 space-y-2.5">
            {by_type.map((item) => {
              const pct = totals.active_schools
                ? Math.round((item.count / totals.active_schools) * 100)
                : 0;
              return (
                <button
                  key={item.affiliation_type}
                  type="button"
                  onClick={() =>
                    onNavigateDirectory({ affiliation_type: item.affiliation_type })
                  }
                  className="block w-full rounded-xl border border-sky-100 p-3 text-left transition hover:border-sky-300 hover:bg-sky-50/60"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{item.affiliation_type}</span>
                    <span className="font-semibold text-blue-900">{item.count}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sky-100">
                    <div
                      className="h-full rounded-full bg-sky-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <h3 className="mt-6 text-sm font-semibold text-blue-950">By State / Country</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {by_region.map((reg) => (
              <button
                key={reg.state_region}
                type="button"
                onClick={() => onNavigateDirectory({ state_region: reg.state_region })}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/70 px-3 py-1 text-xs font-medium text-blue-950 transition hover:border-sky-400 hover:bg-sky-100"
              >
                <span>{reg.state_region}</span>
                <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] font-semibold text-blue-950">
                  {reg.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* District-wise School Count */}
        <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-blue-950">
                District & Zone Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Click any district to open its schools in the Directory
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateDirectory({})}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-blue-950"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {by_district.map((item) => (
              <button
                key={`${item.district}-${item.state_region}`}
                type="button"
                onClick={() => onNavigateDirectory({ district: item.district })}
                className="flex items-center justify-between rounded-xl border border-sky-100 bg-sky-50/50 px-3.5 py-2.5 text-left transition hover:border-sky-400 hover:bg-sky-100/70"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-xs font-semibold text-blue-950">
                    {item.district}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">{item.state_region}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-blue-900 shadow-xs">
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recently Added / Updated Schools */}
      <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-blue-950">Recently Updated Schools</h2>
            <p className="text-xs text-slate-500">Latest additions or address updates</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {recent_schools.map((school) => (
            <div
              key={school.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-sky-100 p-3.5 hover:bg-sky-50/50"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                    {school.affiliation_no}
                  </span>
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-medium text-blue-900">
                    {school.affiliation_type}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                  {school.name}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                  <span className="truncate">
                    {school.district}, {school.state_region}
                    {school.pin_code ? ` · PIN ${school.pin_code}` : ''}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateDirectory({ q: school.affiliation_no })}
                className="shrink-0 rounded-lg border border-sky-200 px-2.5 py-1 text-xs font-medium text-blue-950 hover:bg-sky-50"
              >
                Open
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
