import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import {
  downloadImportTemplate,
  exportSchoolsToExcel,
} from '../utils/excelExport';

export default function DataManagementPage({
  dashboard,
  onAddSchool,
  onNavigateIncomplete,
  onDataChanged,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewResult, setPreviewResult] = useState(null);
  const [commitResult, setCommitResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (file) => {
    setSelectedFile(file);
    setPreviewResult(null);
    setCommitResult(null);
    setError('');
    if (!file) return;

    setBusy(true);
    try {
      const preview = await api.importFile(file, true);
      setPreviewResult(preview);
    } catch (err) {
      setError(err.message || 'Could not parse the uploaded file.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedFile) return;
    setBusy(true);
    setError('');
    try {
      const result = await api.importFile(selectedFile, false);
      setCommitResult(result);
      setPreviewResult(null);
      await onDataChanged();
    } catch (err) {
      setError(err.message || 'Import failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async (statusFilter) => {
    setExportBusy(true);
    try {
      const schools = await api.getSchools({ status: statusFilter });
      const label =
        statusFilter === 'all'
          ? 'Albirr_Complete_Master_Directory'
          : 'Albirr_Active_Schools_Directory';
      await exportSchoolsToExcel(schools, label);
    } finally {
      setExportBusy(false);
    }
  };

  const totals = dashboard?.totals;

  return (
    <div className="space-y-6">
      {/* Top Action Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-blue-950">Add Single School</h2>
          <p className="mt-1 text-xs text-slate-500">
            Register a new Albirr branch or Teacher Education centre directly in SQLite.
          </p>
          <button
            type="button"
            onClick={onAddSchool}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-950 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900"
          >
            <Plus className="h-4 w-4" />
            Add New School
          </button>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-blue-950">Export Master Directory</h2>
          <p className="mt-1 text-xs text-slate-500">
            Download clean, formatted Excel files ({totals?.active_schools || 0} active schools).
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={exportBusy}
              onClick={() => handleExport('Active')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500 bg-sky-50 px-3 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-100 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-sky-700" />
              Active Excel
            </button>
            <button
              type="button"
              disabled={exportBusy}
              onClick={() => handleExport('all')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 px-3 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              All (Active + Inactive)
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-blue-950">Address Completeness Audit</h2>
          <p className="mt-1 text-xs text-slate-600">
            <strong>{totals?.incomplete_addresses ?? 0}</strong> active schools currently have
            missing or incomplete addresses.
          </p>
          <button
            type="button"
            onClick={onNavigateIncomplete}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Review Missing Addresses
          </button>
        </div>
      </div>

      {/* Excel / CSV Importer */}
      <div className="rounded-2xl border border-sky-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-blue-950">
              Import or Sync from Excel / CSV
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Supports your Albirr Curriculum Schools Excel/CSV exports as well as the standard
              import template. Matching schools are updated by Affiliation No + Type without
              creating duplicates.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadImportTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 px-3.5 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download Import Template (.xlsx)
          </button>
        </div>

        <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 p-8 text-center transition hover:border-sky-500 hover:bg-sky-100/50">
          <Upload className="h-8 w-8 text-blue-900" />
          <p className="mt-2 text-sm font-semibold text-blue-950">
            {selectedFile ? selectedFile.name : 'Click to choose an .xlsx or .csv file'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            First validates rows in preview mode before saving to SQLite
          </p>
          <input
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
          />
        </label>

        {busy && (
          <p className="mt-4 text-sm font-medium text-blue-900">Processing spreadsheet...</p>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {commitResult && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-sky-300 bg-sky-50 p-4 text-sm text-blue-950">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
            <div>
              <p className="font-semibold">Import completed successfully</p>
              <p className="mt-0.5 text-xs">
                Total rows: {commitResult.total_rows} · Created: {commitResult.created} · Updated:{' '}
                {commitResult.updated} · Skipped: {commitResult.skipped}
              </p>
            </div>
          </div>
        )}

        {previewResult && (
          <div className="mt-5 space-y-4 rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-blue-950">
                  Import Preview ({previewResult.total_rows} rows detected)
                </h3>
                <p className="text-xs text-slate-600">
                  New schools: <strong>{previewResult.created}</strong> · Updates to existing:{' '}
                  <strong>{previewResult.updated}</strong> · Skipped:{' '}
                  <strong>{previewResult.skipped}</strong>
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmImport}
                className="rounded-xl bg-blue-950 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
              >
                Confirm &amp; Apply Import
              </button>
            </div>

            {previewResult.preview?.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Affiliation No</th>
                      <th className="px-3 py-2">School Name</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">District</th>
                      <th className="px-3 py-2">Phone</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewResult.preview.map((row, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-mono">{row.affiliation_no}</td>
                        <td className="px-3 py-2 font-medium text-slate-900">{row.name}</td>
                        <td className="px-3 py-2">{row.affiliation_type}</td>
                        <td className="px-3 py-2">{row.district}</td>
                        <td className="px-3 py-2">{row.phone_primary || '—'}</td>
                        <td className="px-3 py-2">{row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
