import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  FileSpreadsheet,
  Package,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { exportShipmentsToExcel } from '../utils/excelExport';

const STATUS_OPTIONS = ['Packed', 'Dispatched', 'In Transit', 'Delivered', 'Returned'];
const COURIER_PARTNERS = [
  'India Post / Speed Post',
  'DTDC',
  'Professional Courier',
  'Blue Dart',
  'Delhivery',
  'KSRTC Parcel',
  'Hand Delivery',
  'Other',
];

const STATUS_BADGE = {
  Packed: 'bg-slate-100 text-slate-700',
  Dispatched: 'bg-sky-100 text-blue-900',
  'In Transit': 'bg-indigo-100 text-indigo-800',
  Delivered: 'bg-emerald-100 text-emerald-800',
  Returned: 'bg-red-100 text-red-700',
};

export default function CourierPortalPage({
  selections,
  onLogBatchToPortal,
}) {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [partnerFilter, setPartnerFilter] = useState('all');

  const [trackingDrafts, setTrackingDrafts] = useState({});
  const [savedId, setSavedId] = useState(null);

  const [addOpen, setAddOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);

  const [newForm, setNewForm] = useState({
    recipient_name: '',
    affiliation_no: '',
    district: '',
    phone: '',
    courier_partner: 'India Post / Speed Post',
    tracking_number: '',
    dispatch_status: 'Dispatched',
    sent_date: new Date().toISOString().slice(0, 10),
    package_contents: '',
    notes: '',
  });

  const [batchForm, setBatchForm] = useState({
    courier_partner: 'India Post / Speed Post',
    dispatch_status: 'Dispatched',
    sent_date: new Date().toISOString().slice(0, 10),
    package_contents: '',
    tracking_number: '',
  });

  const loadShipments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getShipments({
        q,
        dispatch_status: statusFilter,
        courier_partner: partnerFilter,
      });
      setShipments(data);
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, partnerFilter]);

  useEffect(() => {
    const t = setTimeout(loadShipments, 150);
    return () => clearTimeout(t);
  }, [loadShipments]);

  const handleSaveTracking = async (shipment) => {
    const value = trackingDrafts[shipment.id] ?? shipment.tracking_number ?? '';
    const updated = await api.updateShipment(shipment.id, { tracking_number: value });
    setShipments((prev) => prev.map((s) => (s.id === shipment.id ? updated : s)));
    setSavedId(shipment.id);
    setTimeout(() => setSavedId((curr) => (curr === shipment.id ? null : curr)), 1400);
  };

  const handleStatusChange = async (shipment, nextStatus) => {
    const updated = await api.updateShipment(shipment.id, { dispatch_status: nextStatus });
    setShipments((prev) => prev.map((s) => (s.id === shipment.id ? updated : s)));
  };

  const handleDelete = async (id) => {
    await api.deleteShipment(id);
    setShipments((prev) => prev.filter((s) => s.id !== id));
  };

  const handleCreateSingle = async (e) => {
    e.preventDefault();
    if (!newForm.recipient_name.trim()) return;
    await api.createShipment(newForm);
    setAddOpen(false);
    setNewForm({
      recipient_name: '',
      affiliation_no: '',
      district: '',
      phone: '',
      courier_partner: 'India Post / Speed Post',
      tracking_number: '',
      dispatch_status: 'Dispatched',
      sent_date: new Date().toISOString().slice(0, 10),
      package_contents: '',
      notes: '',
    });
    await loadShipments();
  };

  const handleLogBatch = async (e) => {
    e.preventDefault();
    await onLogBatchToPortal(batchForm);
    setBatchOpen(false);
    setBatchForm({
      courier_partner: 'India Post / Speed Post',
      dispatch_status: 'Dispatched',
      sent_date: new Date().toISOString().slice(0, 10),
      package_contents: '',
      tracking_number: '',
    });
    await loadShipments();
  };

  const totalCount = shipments.length;
  const packedCount = shipments.filter((s) => s.dispatch_status === 'Packed').length;
  const activeTransitCount = shipments.filter(
    (s) => s.dispatch_status === 'Dispatched' || s.dispatch_status === 'In Transit'
  ).length;
  const deliveredCount = shipments.filter((s) => s.dispatch_status === 'Delivered').length;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-950 via-blue-900 to-sky-800 p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-400/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-100">
              <Truck className="h-3.5 w-3.5" />
              Albirr Courier Portal · Dispatch &amp; Tracking Log
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              Courier Send Details &amp; Tracking
            </h1>
            <p className="mt-1 text-xs text-sky-100/90">
              Log dispatched parcels from your printed batches, record courier tracking numbers,
              and track delivery status.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selections.length > 0 && (
              <button
                type="button"
                onClick={() => setBatchOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-blue-950 shadow-xs hover:bg-sky-300"
              >
                <Package className="h-4 w-4" />
                Log Selected Batch ({selections.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/50 bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Plus className="h-4 w-4" />
              Add Dispatch Entry
            </button>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Logged Parcels</p>
          <p className="mt-1 text-2xl font-bold text-blue-950">{totalCount}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Packed</p>
          <p className="mt-1 text-2xl font-bold text-slate-700">{packedCount}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-500">
            Dispatched / Transit
          </p>
          <p className="mt-1 text-2xl font-bold text-sky-700">{activeTransitCount}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Delivered</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{deliveredCount}</p>
        </div>
      </div>

      {/* Filter & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search school, tracking number, district, contents..."
              className="w-full rounded-xl border border-sky-200 py-2 pl-9 pr-3 text-xs focus:border-sky-600 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-blue-950 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={partnerFilter}
            onChange={(e) => setPartnerFilter(e.target.value)}
            className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-blue-950 focus:outline-none"
          >
            <option value="all">All Courier Partners</option>
            {COURIER_PARTNERS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={!shipments.length}
          onClick={() => exportShipmentsToExcel(shipments)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-100 disabled:opacity-50"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-sky-700" />
          Export Courier Log (.xlsx)
        </button>
      </div>

      {/* Shipments Table */}
      <div className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-sky-100 text-left text-xs">
            <thead className="bg-sky-50/80 font-semibold uppercase tracking-wider text-blue-950">
              <tr>
                <th className="px-4 py-3">Sent Date</th>
                <th className="px-4 py-3">Recipient / School</th>
                <th className="px-4 py-3">Courier Service</th>
                <th className="px-4 py-3">Tracking / Consignment No</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Contents &amp; Notes</th>
                <th className="w-16 px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!loading && shipments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                    No courier dispatches logged yet. Click{' '}
                    <strong>Add Dispatch Entry</strong> or log a batch from{' '}
                    <strong>Print Centre</strong>.
                  </td>
                </tr>
              )}

              {shipments.map((item) => {
                const draftTracking =
                  trackingDrafts[item.id] !== undefined
                    ? trackingDrafts[item.id]
                    : item.tracking_number || '';
                const isDirty = draftTracking !== (item.tracking_number || '');

                return (
                  <tr key={item.id} className="hover:bg-sky-50/40">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-600">
                      {item.sent_date || '—'}
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.recipient_name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {[item.affiliation_no, item.district].filter(Boolean).join(' · ')}
                        {item.phone ? ` · ${item.phone}` : ''}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-blue-950">
                      {item.courier_partner}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          value={draftTracking}
                          onChange={(e) =>
                            setTrackingDrafts({
                              ...trackingDrafts,
                              [item.id]: e.target.value,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveTracking(item);
                            }
                          }}
                          placeholder="Enter tracking no..."
                          className="w-40 rounded-lg border border-sky-200 px-2.5 py-1 font-mono text-xs focus:border-sky-600 focus:outline-none"
                        />
                        {isDirty && (
                          <button
                            type="button"
                            onClick={() => handleSaveTracking(item)}
                            className="rounded-lg bg-blue-950 px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-900"
                          >
                            Save
                          </button>
                        )}
                        {savedId === item.id && (
                          <Check className="h-4 w-4 text-emerald-600" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={item.dispatch_status}
                        onChange={(e) => handleStatusChange(item, e.target.value)}
                        className={`rounded-full border-0 px-2.5 py-1 text-[11px] font-semibold focus:outline-none ${
                          STATUS_BADGE[item.dispatch_status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-slate-600">
                      <p>{item.package_contents || '—'}</p>
                      {item.notes && (
                        <p className="text-[11px] text-slate-400">{item.notes}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete dispatch log"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Single Dispatch Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreateSingle}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <h3 className="text-base font-bold text-blue-950">Add Courier Dispatch Entry</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Recipient / School Name *
              </label>
              <input
                required
                value={newForm.recipient_name}
                onChange={(e) => setNewForm({ ...newForm, recipient_name: e.target.value })}
                placeholder="e.g. Murshidul Anam Albirr School, Karivallur"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  District
                </label>
                <input
                  value={newForm.district}
                  onChange={(e) => setNewForm({ ...newForm, district: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Affiliation No
                </label>
                <input
                  value={newForm.affiliation_no}
                  onChange={(e) => setNewForm({ ...newForm, affiliation_no: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Phone
                </label>
                <input
                  value={newForm.phone}
                  onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Courier Partner
                </label>
                <select
                  value={newForm.courier_partner}
                  onChange={(e) => setNewForm({ ...newForm, courier_partner: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                >
                  {COURIER_PARTNERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tracking Number
                </label>
                <input
                  value={newForm.tracking_number}
                  onChange={(e) => setNewForm({ ...newForm, tracking_number: e.target.value })}
                  placeholder="e.g. EK123456789IN"
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 font-mono text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Sent Date
                </label>
                <input
                  type="date"
                  value={newForm.sent_date}
                  onChange={(e) => setNewForm({ ...newForm, sent_date: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Status
                </label>
                <select
                  value={newForm.dispatch_status}
                  onChange={(e) => setNewForm({ ...newForm, dispatch_status: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Contents
                </label>
                <input
                  value={newForm.package_contents}
                  onChange={(e) =>
                    setNewForm({ ...newForm, package_contents: e.target.value })
                  }
                  placeholder="e.g. Books"
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg border border-sky-200 px-4 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-950 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900"
              >
                Save Dispatch
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Batch Log Modal */}
      {batchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleLogBatch}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div>
              <h3 className="text-base font-bold text-blue-950">
                Log {selections.length} Selected Address(es)
              </h3>
              <p className="text-xs text-slate-500">
                Creates individual dispatch log rows where you can enter tracking numbers.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Courier Partner
              </label>
              <select
                value={batchForm.courier_partner}
                onChange={(e) =>
                  setBatchForm({ ...batchForm, courier_partner: e.target.value })
                }
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              >
                {COURIER_PARTNERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Sent Date
                </label>
                <input
                  type="date"
                  value={batchForm.sent_date}
                  onChange={(e) => setBatchForm({ ...batchForm, sent_date: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Status
                </label>
                <select
                  value={batchForm.dispatch_status}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, dispatch_status: e.target.value })
                  }
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Package Contents
              </label>
              <input
                value={batchForm.package_contents}
                onChange={(e) =>
                  setBatchForm({ ...batchForm, package_contents: e.target.value })
                }
                placeholder="e.g. 2027 Diary / Textbooks"
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBatchOpen(false)}
                className="rounded-lg border border-sky-200 px-4 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-950 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900"
              >
                Log {selections.length} Parcels
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
