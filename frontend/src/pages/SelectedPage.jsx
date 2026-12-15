import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  FileSpreadsheet,
  PenLine,
  Phone,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { exportSelectedToExcel } from '../utils/excelExport';

export default function SelectedPage({
  selections,
  onUpdateSelection,
  onRemoveItem,
  onClearAll,
  onOpenManualModal,
  onGoToDirectory,
  onGoToPrint,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [saveToMaster, setSaveToMaster] = useState(true);
  const [saving, setSaving] = useState(false);

  const startEdit = (item) => {
    setEditingId(item.id);
    setSaveToMaster(!item.is_manual);
    setDraft({
      custom_name: item.effective_name,
      custom_address: item.effective_address,
      custom_district: item.effective_district,
      custom_state_region: item.effective_state_region,
      custom_pin_code: item.effective_pin_code,
      custom_phone_primary: item.effective_phone_primary,
      custom_phone_secondary: item.effective_phone_secondary,
      notes: item.notes || '',
    });
  };

  const handleSaveEdit = async (item) => {
    setSaving(true);
    try {
      await onUpdateSelection(item.id, {
        ...draft,
        save_to_master: item.is_manual ? false : saveToMaster,
      });
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  if (!selections.length) {
    return (
      <div className="rounded-2xl border border-dashed border-sky-300 bg-white p-12 text-center">
        <h2 className="text-lg font-semibold text-blue-950">No addresses queued yet</h2>
        <p className="mt-1 text-sm text-slate-500">
          Select schools from the Directory using checkboxes or type a custom manual address.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToDirectory}
            className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
          >
            Browse School Directory
          </button>
          <button
            type="button"
            onClick={onOpenManualModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500 bg-sky-50 px-5 py-2.5 text-sm font-semibold text-blue-950 hover:bg-sky-100"
          >
            <PenLine className="h-4 w-4 text-sky-700" />
            Type Manual Address
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-lg font-bold text-blue-950">
            Selected Courier Addresses ({selections.length})
          </h1>
          <p className="text-xs text-slate-500">
            Verify address details, type additional manual addresses, or edit any item before
            printing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenManualModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-100"
          >
            <PenLine className="h-3.5 w-3.5 text-sky-700" />
            Type Manual Address
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 px-3.5 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </button>
          <button
            type="button"
            onClick={() => exportSelectedToExcel(selections)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 px-3.5 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-sky-700" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={onGoToPrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-950 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900"
          >
            <Printer className="h-3.5 w-3.5" />
            Open Print Centre
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {selections.map((item, idx) => {
          const isEditing = editingId === item.id;
          const missingAddr = !(item.effective_address || '').trim();

          return (
            <div
              key={item.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                missingAddr ? 'border-amber-300 bg-amber-50/20' : 'border-sky-200'
              }`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-xs font-bold text-blue-950">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                        {item.effective_affiliation_no}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                          item.is_manual
                            ? 'bg-blue-950 text-sky-100'
                            : 'bg-sky-100 text-blue-900'
                        }`}
                      >
                        {item.effective_affiliation_type}
                      </span>
                      {(item.effective_district || item.effective_state_region) && (
                        <span className="text-xs font-medium text-slate-500">
                          {[item.effective_district, item.effective_state_region]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">
                      {item.effective_name}
                    </h3>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 px-3 py-1.5 text-xs font-medium text-blue-950 hover:bg-sky-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Address
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>

              {!isEditing ? (
                <div className="mt-3 grid grid-cols-1 gap-4 pl-10 md:grid-cols-3">
                  <div className="md:col-span-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Courier Delivery Address
                    </p>
                    {missingAddr ? (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                        <AlertCircle className="h-3.5 w-3.5" />
                        No address recorded — click Edit Address to add before printing
                      </p>
                    ) : (
                      <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                        {item.effective_address}
                        {item.effective_pin_code &&
                        !item.effective_address.includes(item.effective_pin_code)
                          ? `\nPIN: ${item.effective_pin_code}`
                          : ''}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Contact Numbers
                    </p>
                    <div className="mt-1 space-y-1 text-sm text-slate-800">
                      {item.effective_phone_primary && (
                        <p className="flex items-center gap-1.5 font-medium">
                          <Phone className="h-3.5 w-3.5 text-sky-600" />
                          {item.effective_phone_primary}
                        </p>
                      )}
                      {item.effective_phone_secondary && (
                        <p className="pl-5 text-xs text-slate-500">
                          {item.effective_phone_secondary}
                        </p>
                      )}
                      {!item.effective_phone_primary && !item.effective_phone_secondary && (
                        <p className="text-xs text-slate-400">No phone listed</p>
                      )}
                      {item.notes && (
                        <p className="mt-2 rounded bg-sky-50 px-2 py-1 text-xs text-blue-900">
                          Note: {item.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3 border-t border-sky-100 pl-10 pt-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Recipient / School Name
                      </label>
                      <input
                        value={draft.custom_name}
                        onChange={(e) => setDraft({ ...draft, custom_name: e.target.value })}
                        className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        PIN Code
                      </label>
                      <input
                        value={draft.custom_pin_code}
                        onChange={(e) =>
                          setDraft({ ...draft, custom_pin_code: e.target.value })
                        }
                        className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        District / City
                      </label>
                      <input
                        value={draft.custom_district}
                        onChange={(e) =>
                          setDraft({ ...draft, custom_district: e.target.value })
                        }
                        className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        State / Country
                      </label>
                      <input
                        value={draft.custom_state_region}
                        onChange={(e) =>
                          setDraft({ ...draft, custom_state_region: e.target.value })
                        }
                        className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Courier Address
                    </label>
                    <textarea
                      rows={3}
                      value={draft.custom_address}
                      onChange={(e) => setDraft({ ...draft, custom_address: e.target.value })}
                      className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Primary Phone
                      </label>
                      <input
                        value={draft.custom_phone_primary}
                        onChange={(e) =>
                          setDraft({ ...draft, custom_phone_primary: e.target.value })
                        }
                        className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Secondary Phone
                      </label>
                      <input
                        value={draft.custom_phone_secondary}
                        onChange={(e) =>
                          setDraft({ ...draft, custom_phone_secondary: e.target.value })
                        }
                        className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Parcel / Dispatch Note
                      </label>
                      <input
                        value={draft.notes}
                        onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                        placeholder="e.g. 2 boxes / Diary bundle"
                        className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    {!item.is_manual ? (
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={saveToMaster}
                          onChange={(e) => setSaveToMaster(e.target.checked)}
                          className="h-4 w-4 rounded border-sky-300 text-blue-900"
                        />
                        Also save corrections permanently to master school directory
                      </label>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Manual one-time courier address
                      </span>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 px-3 py-1.5 text-xs font-medium text-blue-950 hover:bg-sky-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveEdit(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-950 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
