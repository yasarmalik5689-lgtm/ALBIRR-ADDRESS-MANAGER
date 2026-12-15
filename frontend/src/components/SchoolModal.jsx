import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const EMPTY_FORM = {
  affiliation_no: '',
  name: '',
  excel_name: '',
  affiliation_type: 'Pre-Primary',
  district: '',
  state_region: 'Kerala',
  address: '',
  pin_code: '',
  phone_primary: '',
  phone_secondary: '',
  phone_old: '',
  email: '',
  status: 'Active',
};

export default function SchoolModal({ isOpen, school, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (school) {
      setForm({
        affiliation_no: school.affiliation_no || '',
        name: school.name || '',
        excel_name: school.excel_name || '',
        affiliation_type: school.affiliation_type || 'Pre-Primary',
        district: school.district || '',
        state_region: school.state_region || 'Kerala',
        address: school.address || '',
        pin_code: school.pin_code || '',
        phone_primary: school.phone_primary || '',
        phone_secondary: school.phone_secondary || '',
        phone_old: school.phone_old || '',
        email: school.email || '',
        status: school.status || 'Active',
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError('');
  }, [school, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(form, school?.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save school record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {school ? 'Edit School Record' : 'Add New Albirr School'}
            </h2>
            <p className="text-xs text-slate-500">
              Changes are saved directly to the local SQLite database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Affiliation No *
              </label>
              <input
                required
                value={form.affiliation_no}
                onChange={(e) => setForm({ ...form, affiliation_no: e.target.value })}
                placeholder="e.g. ABIPS26-100350"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Affiliation Type *
              </label>
              <select
                value={form.affiliation_type}
                onChange={(e) => setForm({ ...form, affiliation_type: e.target.value })}
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="Pre-Primary">Pre-Primary</option>
                <option value="Primary">Primary</option>
                <option value="Kids Home">Kids Home</option>
                <option value="Teacher Education">Teacher Education</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              School Display Name (for Courier Labels) *
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Murshidul Anam Albirr School, Karivallur"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Official / Excel Name
            </label>
            <input
              value={form.excel_name}
              onChange={(e) => setForm({ ...form, excel_name: e.target.value })}
              placeholder="Optional alternate Excel title"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                District / Zone *
              </label>
              <input
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="e.g. KANNUR"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                State / Country
              </label>
              <input
                value={form.state_region}
                onChange={(e) => setForm({ ...form, state_region: e.target.value })}
                placeholder="Kerala"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                PIN Code
              </label>
              <input
                value={form.pin_code}
                onChange={(e) => setForm({ ...form, pin_code: e.target.value })}
                placeholder="e.g. 670521"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Complete Courier Address
            </label>
            <textarea
              rows={4}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder={'Line 1: Institution / Place\nLine 2: Post Office / Via\nLine 3: District - PIN'}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Primary Phone
              </label>
              <input
                value={form.phone_primary}
                onChange={(e) => setForm({ ...form, phone_primary: e.target.value })}
                placeholder="Primary mobile"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Secondary Phone
              </label>
              <input
                value={form.phone_secondary}
                onChange={(e) => setForm({ ...form, phone_secondary: e.target.value })}
                placeholder="Alternate mobile"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Test">Test</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-950 px-5 py-2 text-sm font-medium text-white hover:bg-blue-900 disabled:opacity-60"
            >
              {saving ? 'Saving...' : school ? 'Update School' : 'Add School'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
