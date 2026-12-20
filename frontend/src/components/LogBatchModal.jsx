import { useEffect, useState } from 'react';
import { PackageCheck, X } from 'lucide-react';

export const COURIER_PARTNERS = [
  'India Post / Speed Post',
  'DTDC',
  'Professional Courier',
  'Blue Dart',
  'Delhivery',
  'KSRTC Parcel',
  'Hand Delivery',
  'Other',
];

export const DISPATCH_STATUSES = [
  'Packed',
  'Dispatched',
  'In Transit',
  'Delivered',
  'Returned',
];

export default function LogBatchModal({
  isOpen,
  selections,
  onClose,
  onSubmitBatch,
}) {
  const [partnerChoice, setPartnerChoice] = useState('India Post / Speed Post');
  const [customPartner, setCustomPartner] = useState('');
  const [dispatchStatus, setDispatchStatus] = useState('Packed');
  const [sentDate, setSentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [defaultContents, setDefaultContents] = useState('');
  const [perSchool, setPerSchool] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const init = {};
      selections.forEach((sel) => {
        init[sel.id] = {
          package_contents: '',
          tracking_number: '',
          notes: sel.notes || '',
        };
      });
      setPerSchool(init);
      setDefaultContents('');
      setCustomPartner('');
      setError('');
    }
  }, [isOpen, selections]);

  if (!isOpen) return null;

  const effectivePartner =
    partnerChoice === 'Other'
      ? customPartner.trim() || 'Other'
      : partnerChoice;

  const applyContentsToAll = () => {
    setPerSchool((prev) => {
      const next = { ...prev };
      selections.forEach((sel) => {
        next[sel.id] = {
          ...(next[sel.id] || {}),
          package_contents: defaultContents,
        };
      });
      return next;
    });
  };

  const updateRow = (selId, field, value) => {
    setPerSchool((prev) => ({
      ...prev,
      [selId]: {
        ...(prev[selId] || {}),
        [field]: value,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (partnerChoice === 'Other' && !customPartner.trim()) {
      setError('Please type the courier partner name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const items = selections.map((sel) => {
        const row = perSchool[sel.id] || {};
        return {
          selection_id: sel.id,
          package_contents: (row.package_contents || '').trim() || defaultContents.trim(),
          tracking_number: (row.tracking_number || '').trim(),
          notes: row.notes !== undefined ? row.notes : sel.notes || '',
        };
      });

      await onSubmitBatch({
        courier_partner: effectivePartner,
        dispatch_status: dispatchStatus,
        sent_date: sentDate,
        package_contents: defaultContents.trim(),
        items,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to log batch.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-sky-100 bg-blue-950 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <PackageCheck className="h-5 w-5 text-sky-300" />
            <div>
              <h3 className="text-base font-bold">
                Log {selections.length} Selected School(s) to Courier Portal
              </h3>
              <p className="text-xs text-sky-200">
                Choose Packed or Dispatched and enter per-school parcel contents, tracking no, and
                notes.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-sky-200 hover:bg-blue-900 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Batch Defaults */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-sky-200 bg-sky-50/60 p-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Courier Service
              </label>
              <select
                value={partnerChoice}
                onChange={(e) => setPartnerChoice(e.target.value)}
                className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs font-medium focus:border-sky-600 focus:outline-none"
              >
                {COURIER_PARTNERS.map((p) => (
                  <option key={p} value={p}>
                    {p === 'Other' ? 'Other (Type Manually)' : p}
                  </option>
                ))}
              </select>
              {partnerChoice === 'Other' && (
                <input
                  value={customPartner}
                  onChange={(e) => setCustomPartner(e.target.value)}
                  placeholder="Type courier name (e.g. ST Courier)"
                  className="mt-2 w-full rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Dispatch Status
              </label>
              <select
                value={dispatchStatus}
                onChange={(e) => setDispatchStatus(e.target.value)}
                className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs font-semibold text-blue-950 focus:border-sky-600 focus:outline-none"
              >
                <option value="Packed">Packed</option>
                <option value="Dispatched">Dispatched</option>
                <option value="In Transit">In Transit</option>
                <option value="Delivered">Delivered</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Date
              </label>
              <input
                type="date"
                value={sentDate}
                onChange={(e) => setSentDate(e.target.value)}
                className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Shared / Default Parcel Contents (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  value={defaultContents}
                  onChange={(e) => setDefaultContents(e.target.value)}
                  placeholder="e.g. 2027 Diaries (or leave blank to type individually below)"
                  className="flex-1 rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={applyContentsToAll}
                  className="rounded-lg border border-sky-400 bg-white px-3 py-1.5 text-xs font-semibold text-blue-950 hover:bg-sky-100"
                >
                  Apply to All
                </button>
              </div>
            </div>
          </div>

          {/* Per-school Parcel Details */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-950">
              Individual Parcel Details ({selections.length})
            </p>
            {selections.map((sel, idx) => {
              const row = perSchool[sel.id] || {};
              return (
                <div
                  key={sel.id}
                  className="rounded-xl border border-sky-200 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded bg-sky-100 text-[11px] font-bold text-blue-950">
                        {idx + 1}
                      </span>
                      <p className="text-xs font-bold text-slate-900">
                        {sel.effective_name}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {[sel.effective_affiliation_no, sel.effective_district]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Parcel Contents
                      </label>
                      <input
                        value={row.package_contents || ''}
                        onChange={(e) =>
                          updateRow(sel.id, 'package_contents', e.target.value)
                        }
                        placeholder={defaultContents || 'e.g. 50 Diaries / Books'}
                        className="w-full rounded-lg border border-sky-200 px-2.5 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Tracking No (Optional)
                      </label>
                      <input
                        value={row.tracking_number || ''}
                        onChange={(e) =>
                          updateRow(sel.id, 'tracking_number', e.target.value)
                        }
                        placeholder="Enter tracking no..."
                        className="w-full rounded-lg border border-sky-200 px-2.5 py-1.5 font-mono text-xs focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Notes
                      </label>
                      <input
                        value={row.notes ?? ''}
                        onChange={(e) => updateRow(sel.id, 'notes', e.target.value)}
                        placeholder="Add parcel notes..."
                        className="w-full rounded-lg border border-sky-200 px-2.5 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-sky-100 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-sky-200 bg-white px-4 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-blue-950 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
          >
            {busy ? 'Saving...' : `Log ${selections.length} Parcel(s)`}
          </button>
        </div>
      </form>
    </div>
  );
}
