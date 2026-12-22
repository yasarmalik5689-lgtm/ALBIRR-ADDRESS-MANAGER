import { useEffect, useState } from 'react';
import { PenLine, Plus, Save, X } from 'lucide-react';

const INITIAL_FORM = {
  custom_name: '',
  custom_address: '',
  custom_district: '',
  custom_state_region: 'Kerala',
  custom_pin_code: '',
  custom_phone_primary: '',
  custom_phone_secondary: '',
  notes: '',
};

export default function ManualAddressModal({
  isOpen,
  manualRecord = null,
  defaultAddToQueue = true,
  onClose,
  onAddManual,
  onSaveManualRecord,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [addToQueue, setAddToQueue] = useState(defaultAddToQueue);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setAddToQueue(defaultAddToQueue);
    if (manualRecord) {
      setForm({
        custom_name: manualRecord.name || '',
        custom_address: manualRecord.address || '',
        custom_district: manualRecord.district || '',
        custom_state_region: manualRecord.state_region || 'Kerala',
        custom_pin_code: manualRecord.pin_code || '',
        custom_phone_primary: manualRecord.phone_primary || '',
        custom_phone_secondary: manualRecord.phone_secondary || '',
        notes: manualRecord.notes || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [isOpen, manualRecord, defaultAddToQueue]);

  if (!isOpen) return null;

  const isEdit = Boolean(manualRecord?.id);

  const submitForm = async (keepOpen) => {
    if (!form.custom_name.trim() && !form.custom_address.trim()) {
      setError('Please enter at least a recipient name or address.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (isEdit && onSaveManualRecord) {
        await onSaveManualRecord(
          {
            name: form.custom_name.trim(),
            address: form.custom_address.trim(),
            district: form.custom_district.trim(),
            state_region: form.custom_state_region.trim() || 'Kerala',
            pin_code: form.custom_pin_code.trim(),
            phone_primary: form.custom_phone_primary.trim(),
            phone_secondary: form.custom_phone_secondary.trim(),
            notes: form.notes.trim(),
          },
          manualRecord.id
        );
        onClose();
        return;
      }

      await onAddManual({ ...form, addToQueue });
      setForm(INITIAL_FORM);
      if (!keepOpen) {
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Unable to save manual address.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-sky-100 bg-blue-950 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <PenLine className="h-5 w-5 text-sky-300" />
            <div>
              <h2 className="text-base font-semibold">
                {isEdit ? 'Edit Saved Manual Address' : 'Type Manual Courier Address'}
              </h2>
              <p className="text-xs text-sky-200">
                {isEdit
                  ? 'Update details in your separate Manual Addresses list.'
                  : 'Automatically saved to your Manual Addresses list for reuse anytime.'}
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

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Recipient / School / Organization Name *
            </label>
            <input
              required
              autoFocus
              value={form.custom_name}
              onChange={(e) => setForm({ ...form, custom_name: e.target.value })}
              placeholder="e.g. The Principal, Bright Public School or Mr. Abdul Rahman"
              className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Complete Delivery Address *
            </label>
            <textarea
              rows={4}
              value={form.custom_address}
              onChange={(e) => setForm({ ...form, custom_address: e.target.value })}
              placeholder={'House / Building Name, Street\nPost Office, Town / Place\nDistrict, State'}
              className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                District / City
              </label>
              <input
                value={form.custom_district}
                onChange={(e) => setForm({ ...form, custom_district: e.target.value })}
                placeholder="e.g. KOZHIKODE"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                State / Country
              </label>
              <input
                value={form.custom_state_region}
                onChange={(e) => setForm({ ...form, custom_state_region: e.target.value })}
                placeholder="Kerala"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                PIN Code
              </label>
              <input
                value={form.custom_pin_code}
                onChange={(e) => setForm({ ...form, custom_pin_code: e.target.value })}
                placeholder="Auto-detected or typed"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Primary Mobile
              </label>
              <input
                value={form.custom_phone_primary}
                onChange={(e) => setForm({ ...form, custom_phone_primary: e.target.value })}
                placeholder="Mobile number"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Secondary Mobile
              </label>
              <input
                value={form.custom_phone_secondary}
                onChange={(e) => setForm({ ...form, custom_phone_secondary: e.target.value })}
                placeholder="Optional alternate"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Parcel Note
              </label>
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g. Books / 1 Box"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          {!isEdit && (
            <label className="flex items-center gap-2 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs font-medium text-blue-950">
              <input
                type="checkbox"
                checked={addToQueue}
                onChange={(e) => setAddToQueue(e.target.checked)}
                className="h-4 w-4 rounded border-sky-300 text-blue-900"
              />
              Also select this address in the current Courier / Print Queue
            </label>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-sky-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-sky-200 px-4 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
            >
              Cancel
            </button>
            {!isEdit && (
              <button
                type="button"
                disabled={saving}
                onClick={() => submitForm(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-500 bg-sky-50 px-4 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-100 disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                Save &amp; Add Another
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-950 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
            >
              {isEdit && <Save className="h-3.5 w-3.5" />}
              {saving
                ? 'Saving...'
                : isEdit
                ? 'Save Changes'
                : addToQueue
                ? 'Save & Add to Courier List'
                : 'Save to Manual List'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
