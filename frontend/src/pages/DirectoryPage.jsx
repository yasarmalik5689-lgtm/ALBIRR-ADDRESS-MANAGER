import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  Download,
  Edit3,
  FileSpreadsheet,
  Phone,
  Printer,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { exportSchoolsToExcel } from '../utils/excelExport';

export default function DirectoryPage({
  filtersMeta,
  initialFilters,
  selectedIds,
  onAddToSelection,
  onRemoveFromSelection,
  onClearSelection,
  onEditSchool,
  onGoToSelected,
  onGoToPrint,
  refreshKey,
}) {
  const [filters, setFilters] = useState({
    q: '',
    district: 'all',
    state_region: 'all',
    affiliation_type: 'all',
    address_status: 'all',
    status: 'Active',
    ...initialFilters,
  });

  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    if (initialFilters) {
      setFilters((prev) => ({
        q: '',
        district: 'all',
        state_region: 'all',
        affiliation_type: 'all',
        address_status: 'all',
        status: 'Active',
        ...initialFilters,
      }));
    }
  }, [initialFilters]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.getSchools(filters);
        if (active) setSchools(data);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load schools');
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, refreshKey]);

  const filteredIds = schools.map((s) => s.id);
  const selectedInFiltered = filteredIds.filter((id) => selectedIds.has(id));
  const allFilteredSelected =
    schools.length > 0 && selectedInFiltered.length === schools.length;

  const toggleOne = async (schoolId) => {
    if (selectedIds.has(schoolId)) {
      await onRemoveFromSelection([schoolId]);
    } else {
      await onAddToSelection([schoolId]);
    }
  };

  const handleToggleAllFiltered = async () => {
    if (!schools.length) return;
    setBulkBusy(true);
    try {
      if (allFilteredSelected) {
        await onRemoveFromSelection(filteredIds);
      } else {
        await onAddToSelection(filteredIds);
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      q: '',
      district: 'all',
      state_region: 'all',
      affiliation_type: 'all',
      address_status: 'all',
      status: 'Active',
    });
  };

  const hasActiveFilters =
    filters.q ||
    filters.district !== 'all' ||
    filters.state_region !== 'all' ||
    filters.affiliation_type !== 'all' ||
    filters.address_status !== 'all' ||
    filters.status !== 'Active';

  return (
    <div className="space-y-4 pb-20">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              placeholder="Search school name, affiliation no, place, PIN, or phone..."
              className="w-full rounded-xl border border-sky-200 py-2.5 pl-9 pr-8 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
            {filters.q && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, q: '' })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <select
              value={filters.district}
              onChange={(e) => setFilters({ ...filters, district: e.target.value })}
              className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-blue-950 focus:border-sky-600 focus:outline-none"
            >
              <option value="all">All Districts / Zones</option>
              {(filtersMeta?.districts || []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={filters.state_region}
              onChange={(e) => setFilters({ ...filters, state_region: e.target.value })}
              className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-blue-950 focus:border-sky-600 focus:outline-none"
            >
              <option value="all">All States / Countries</option>
              {(filtersMeta?.states || []).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={filters.affiliation_type}
              onChange={(e) =>
                setFilters({ ...filters, affiliation_type: e.target.value })
              }
              className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-blue-950 focus:border-sky-600 focus:outline-none"
            >
              <option value="all">All Types</option>
              {(filtersMeta?.affiliation_types || []).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={filters.address_status}
              onChange={(e) =>
                setFilters({ ...filters, address_status: e.target.value })
              }
              className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-blue-950 focus:border-sky-600 focus:outline-none"
            >
              <option value="all">All Addresses</option>
              <option value="complete">Complete Address</option>
              <option value="incomplete">Incomplete / Missing</option>
            </select>

            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-blue-950 focus:border-sky-600 focus:outline-none"
            >
              <option value="Active">Active Only</option>
              <option value="Inactive">Inactive Only</option>
              <option value="all">Active + Inactive</option>
            </select>
          </div>
        </div>

        {/* Action Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-sky-100 pt-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="font-semibold text-blue-950">
              {loading ? 'Searching...' : `${schools.length} schools shown`}
            </span>
            <button
              type="button"
              disabled={bulkBusy || schools.length === 0}
              onClick={handleToggleAllFiltered}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/70 px-2.5 py-1 font-medium text-blue-950 transition hover:bg-sky-100 disabled:opacity-50"
            >
              {allFilteredSelected ? (
                <>
                  <CheckSquare className="h-3.5 w-3.5 text-blue-900" />
                  Deselect all {schools.length} shown
                </>
              ) : (
                <>
                  <Square className="h-3.5 w-3.5 text-sky-700" />
                  Select all {schools.length} shown
                </>
              )}
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-sky-700 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={schools.length === 0}
            onClick={() => exportSchoolsToExcel(schools, 'Albirr_Filtered_Directory')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 px-3 py-1.5 text-xs font-medium text-blue-950 hover:bg-sky-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Shown ({schools.length}) to Excel
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Schools Table */}
      <div className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-sky-100 text-left text-sm">
            <thead className="bg-sky-50/80 text-xs font-semibold uppercase tracking-wider text-blue-950">
              <tr>
                <th className="w-12 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={handleToggleAllFiltered}
                    aria-label="Select all filtered schools"
                    className="h-4 w-4 rounded border-sky-300 text-blue-900 focus:ring-sky-500"
                  />
                </th>
                <th className="px-4 py-3">School &amp; Affiliation</th>
                <th className="px-4 py-3">District / Region</th>
                <th className="px-4 py-3">Courier Address</th>
                <th className="px-4 py-3">Contact Numbers</th>
                <th className="w-20 px-4 py-3 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!loading && schools.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
                    No schools match your current search or filter criteria.
                  </td>
                </tr>
              )}

              {schools.map((school) => {
                const isSelected = selectedIds.has(school.id);
                return (
                  <tr
                    key={school.id}
                    onClick={() => toggleOne(school.id)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-sky-50 hover:bg-sky-100/70' : 'hover:bg-sky-50/40'
                    }`}
                  >
                    <td
                      className="px-4 py-3.5 align-top"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleOne(school.id)}
                        aria-label={`Select ${school.name}`}
                        className="mt-1 h-4 w-4 rounded border-sky-300 text-blue-900 focus:ring-sky-500"
                      />
                    </td>

                    <td className="max-w-xs px-4 py-3.5 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                          {school.affiliation_no}
                        </span>
                        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-medium text-blue-900">
                          {school.affiliation_type}
                        </span>
                        {school.status !== 'Active' && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                            {school.status}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-semibold text-slate-900">{school.name}</p>
                      {school.excel_name && school.excel_name !== school.name && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Excel: {school.excel_name}
                        </p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-top">
                      <p className="font-medium text-slate-800">{school.district}</p>
                      <p className="text-xs text-slate-500">{school.state_region}</p>
                      {school.pin_code && (
                        <span className="mt-1 inline-block rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-900">
                          PIN {school.pin_code}
                        </span>
                      )}
                    </td>

                    <td className="max-w-sm px-4 py-3.5 align-top">
                      {school.is_address_complete ? (
                        <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">
                          {school.address}
                        </p>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Address missing — click Edit
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs text-slate-700">
                      {school.phone_primary ? (
                        <div className="space-y-0.5">
                          <p className="flex items-center gap-1 font-medium text-slate-900">
                            <Phone className="h-3 w-3 text-sky-600" />
                            {school.phone_primary}
                          </p>
                          {school.phone_secondary && (
                            <p className="pl-4 text-slate-500">{school.phone_secondary}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">
                          {school.phone_old ? `Old: ${school.phone_old}` : 'No phone'}
                        </span>
                      )}
                    </td>

                    <td
                      className="px-4 py-3.5 text-right align-top"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onEditSchool(school)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 px-2.5 py-1.5 text-xs font-medium text-blue-950 hover:bg-sky-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sticky Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 flex w-[94%] max-w-4xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/30 bg-blue-950 px-5 py-3.5 text-white shadow-2xl">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-400 text-sm font-bold text-blue-950">
              {selectedIds.size}
            </span>
            <div>
              <p className="text-sm font-semibold">
                {selectedIds.size} {selectedIds.size === 1 ? 'school' : 'schools'} selected for
                courier
              </p>
              <p className="text-xs text-sky-200">
                Review addresses, print A4 lists/labels, or export to Excel
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex items-center gap-1 rounded-xl border border-blue-800 px-3 py-2 text-xs font-medium text-sky-100 hover:bg-blue-900"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
            <button
              type="button"
              onClick={onGoToSelected}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Review Selected
            </button>
            <button
              type="button"
              onClick={onGoToPrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-300"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Addresses
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
