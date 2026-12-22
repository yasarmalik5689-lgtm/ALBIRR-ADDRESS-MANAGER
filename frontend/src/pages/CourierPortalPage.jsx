import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  FileSpreadsheet,
  Package,
  PenLine,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import LogBatchModal, {
  COURIER_PARTNERS,
  DISPATCH_STATUSES,
} from '../components/LogBatchModal';
import { exportShipmentsToExcel } from '../utils/excelExport';

const STATUS_BADGE = {
  Packed: 'bg-slate-100 text-slate-700',
  Dispatched: 'bg-sky-100 text-blue-900',
  'In Transit': 'bg-indigo-100 text-indigo-800',
  Delivered: 'bg-emerald-100 text-emerald-800',
  Returned: 'bg-red-100 text-red-700',
};

const EMPTY_NEW_FORM = {
  school: null,
  recipient_name: '',
  affiliation_no: '',
  address: '',
  district: '',
  state_region: 'Kerala',
  phone: '',
  partner_choice: 'India Post / Speed Post',
  custom_partner: '',
  tracking_number: '',
  dispatch_status: 'Packed',
  sent_date: new Date().toISOString().slice(0, 10),
  package_contents: '',
  notes: '',
};

export default function CourierPortalPage({
  selections,
  onLogBatchToPortal,
  onManualAddressSaved,
}) {
  const [shipments, setShipments] = useState([]);
  const [schoolsList, setSchoolsList] = useState([]);
  const [manualAddressesList, setManualAddressesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [partnerFilter, setPartnerFilter] = useState('all');

  // Per-row inline edits: { [id]: { tracking_number, package_contents, notes } }
  const [rowDrafts, setRowDrafts] = useState({});
  const [savedId, setSavedId] = useState(null);

  const [addOpen, setAddOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [recipientMode, setRecipientMode] = useState('school'); // 'school' | 'saved_manual' | 'manual'
  const [schoolQuery, setSchoolQuery] = useState('');
  const [selectedSchoolId, setSelectedSchoolId] = useState('');
  const [selectedManualId, setSelectedManualId] = useState('');
  const [newForm, setNewForm] = useState(EMPTY_NEW_FORM);
  const [formError, setFormError] = useState('');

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

  useEffect(() => {
    api
      .getSchools({ status: 'Active' })
      .then((list) => setSchoolsList(Array.isArray(list) ? list : []))
      .catch(() => {});
    api
      .getManualAddresses()
      .then((list) => setManualAddressesList(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, []);

  const filteredSchools = useMemo(() => {
    const needle = schoolQuery.trim().toLowerCase();
    if (!needle) return schoolsList;
    return schoolsList.filter((s) =>
      [s.name, s.excel_name, s.affiliation_no, s.district]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    );
  }, [schoolsList, schoolQuery]);

  const partnerFilterOptions = useMemo(() => {
    const set = new Set(COURIER_PARTNERS.filter((p) => p !== 'Other'));
    shipments.forEach((s) => {
      if (s.courier_partner) set.add(s.courier_partner);
    });
    return [...set];
  }, [shipments]);

  const updateRowDraft = (shipment, field, value) => {
    setRowDrafts((prev) => ({
      ...prev,
      [shipment.id]: {
        tracking_number:
          prev[shipment.id]?.tracking_number ?? shipment.tracking_number ?? '',
        package_contents:
          prev[shipment.id]?.package_contents ?? shipment.package_contents ?? '',
        notes: prev[shipment.id]?.notes ?? shipment.notes ?? '',
        [field]: value,
      },
    }));
  };

  const handleSaveRow = async (shipment) => {
    const draft = rowDrafts[shipment.id];
    if (!draft) return;
    const updated = await api.updateShipment(shipment.id, {
      tracking_number: draft.tracking_number,
      package_contents: draft.package_contents,
      notes: draft.notes,
    });
    setShipments((prev) => prev.map((s) => (s.id === shipment.id ? updated : s)));
    setRowDrafts((prev) => {
      const next = { ...prev };
      delete next[shipment.id];
      return next;
    });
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

  const handlePickSchool = (idStr) => {
    setSelectedSchoolId(idStr);
    const school = schoolsList.find((s) => String(s.id) === String(idStr));
    if (!school) {
      setNewForm((prev) => ({
        ...prev,
        school: null,
        recipient_name: '',
        affiliation_no: '',
        district: '',
        state_region: '',
        phone: '',
      }));
      return;
    }
    const phones = [school.phone_primary, school.phone_secondary]
      .filter(Boolean)
      .join(' / ');
    setNewForm((prev) => ({
      ...prev,
      school: school.id,
      recipient_name: school.name,
      affiliation_no: school.affiliation_no,
      district: school.district,
      state_region: school.state_region,
      phone: phones,
    }));
  };

  const handlePickManual = (idStr) => {
    setSelectedManualId(idStr);
    const manual = manualAddressesList.find((m) => String(m.id) === String(idStr));
    if (!manual) {
      setNewForm((prev) => ({
        ...prev,
        school: null,
        recipient_name: '',
        affiliation_no: '',
        address: '',
        district: '',
        state_region: 'Kerala',
        phone: '',
      }));
      return;
    }
    const phones = [manual.phone_primary, manual.phone_secondary]
      .filter(Boolean)
      .join(' / ');
    setNewForm((prev) => ({
      ...prev,
      school: null,
      recipient_name: manual.name,
      affiliation_no: 'MANUAL',
      address: manual.address || '',
      district: manual.district || '',
      state_region: manual.state_region || 'Kerala',
      phone: phones,
    }));
  };

  const openAddModal = () => {
    setFormError('');
    setRecipientMode('school');
    setSchoolQuery('');
    setSelectedSchoolId('');
    setSelectedManualId('');
    setNewForm({
      ...EMPTY_NEW_FORM,
      sent_date: new Date().toISOString().slice(0, 10),
    });
    api
      .getManualAddresses()
      .then((list) => setManualAddressesList(Array.isArray(list) ? list : []))
      .catch(() => {});
    setAddOpen(true);
  };

  const handleCreateSingle = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!newForm.recipient_name.trim()) {
      setFormError(
        recipientMode === 'school'
          ? 'Please select a school from the dropdown.'
          : recipientMode === 'saved_manual'
          ? 'Please select a saved manual address.'
          : 'Please enter the recipient name.'
      );
      return;
    }
    if (newForm.partner_choice === 'Other' && !newForm.custom_partner.trim()) {
      setFormError('Please type the courier partner name.');
      return;
    }

    const courierPartner =
      newForm.partner_choice === 'Other'
        ? newForm.custom_partner.trim()
        : newForm.partner_choice;

    if (recipientMode === 'manual') {
      await api.createManualAddress({
        name: newForm.recipient_name.trim(),
        address: newForm.address.trim(),
        district: newForm.district.trim(),
        state_region: newForm.state_region.trim() || 'Kerala',
        phone_primary: newForm.phone.trim(),
        notes: newForm.notes.trim(),
      });
      if (onManualAddressSaved) {
        onManualAddressSaved();
      }
    }

    await api.createShipment({
      school: recipientMode === 'school' ? newForm.school : null,
      recipient_name: newForm.recipient_name.trim(),
      affiliation_no:
        recipientMode === 'school'
          ? newForm.affiliation_no
          : newForm.affiliation_no || 'MANUAL',
      district: newForm.district.trim(),
      state_region: newForm.state_region.trim(),
      phone: newForm.phone.trim(),
      courier_partner: courierPartner,
      tracking_number: newForm.tracking_number.trim(),
      dispatch_status: newForm.dispatch_status,
      sent_date: newForm.sent_date,
      package_contents: newForm.package_contents.trim(),
      notes: newForm.notes.trim(),
    });
    setAddOpen(false);
    await loadShipments();
  };

  const handleLogBatch = async (payload) => {
    await onLogBatchToPortal(payload);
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
              Log dispatched parcels from your printed batches, select schools or type other
              couriers manually, and edit tracking numbers, parcel contents, and notes inline.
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
              onClick={openAddModal}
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
              placeholder="Search school, tracking number, district, contents, notes..."
              className="w-full rounded-xl border border-sky-200 py-2 pl-9 pr-3 text-xs focus:border-sky-600 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-blue-950 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {DISPATCH_STATUSES.map((st) => (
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
            {partnerFilterOptions.map((p) => (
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
                <th className="px-4 py-3">Parcel Contents &amp; Editable Notes</th>
                <th className="w-24 px-4 py-3 text-right">Action</th>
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
                const draft = rowDrafts[item.id];
                const trackingVal = draft
                  ? draft.tracking_number
                  : item.tracking_number || '';
                const contentsVal = draft
                  ? draft.package_contents
                  : item.package_contents || '';
                const notesVal = draft ? draft.notes : item.notes || '';

                const isDirty =
                  draft &&
                  (trackingVal !== (item.tracking_number || '') ||
                    contentsVal !== (item.package_contents || '') ||
                    notesVal !== (item.notes || ''));

                return (
                  <tr key={item.id} className="align-top hover:bg-sky-50/40">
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
                      <input
                        value={trackingVal}
                        onChange={(e) =>
                          updateRowDraft(item, 'tracking_number', e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveRow(item);
                          }
                        }}
                        placeholder="Enter tracking no..."
                        className="w-36 rounded-lg border border-sky-200 px-2.5 py-1.5 font-mono text-xs focus:border-sky-600 focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={item.dispatch_status}
                        onChange={(e) => handleStatusChange(item, e.target.value)}
                        className={`rounded-full border-0 px-2.5 py-1 text-[11px] font-semibold focus:outline-none ${
                          STATUS_BADGE[item.dispatch_status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {DISPATCH_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="min-w-[230px] px-4 py-3">
                      <div className="space-y-1.5">
                        <input
                          value={contentsVal}
                          onChange={(e) =>
                            updateRowDraft(item, 'package_contents', e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveRow(item);
                            }
                          }}
                          placeholder="Parcel contents (e.g. Diaries)..."
                          className="w-full rounded-lg border border-sky-200 px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-sky-600 focus:outline-none"
                        />
                        <input
                          value={notesVal}
                          onChange={(e) => updateRowDraft(item, 'notes', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveRow(item);
                            }
                          }}
                          placeholder="Add / edit notes..."
                          className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-[11px] text-slate-600 focus:border-sky-600 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {isDirty && (
                          <button
                            type="button"
                            onClick={() => handleSaveRow(item)}
                            className="rounded-lg bg-blue-950 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-900"
                          >
                            Save
                          </button>
                        )}
                        {savedId === item.id && (
                          <Check className="h-4 w-4 text-emerald-600" />
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Delete dispatch log"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Single Dispatch Modal (School Dropdown OR Manual Recipient + Custom Courier) */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreateSingle}
            className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-blue-950">
                  Add Courier Dispatch Entry
                </h3>
                <p className="text-xs text-slate-500">
                  Select an Albirr school from the list or type any recipient &amp; courier
                  manually.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {formError}
              </div>
            )}

            {/* Recipient Mode Switch */}
            {/* Recipient Mode Toggle: School List vs Saved Manual List vs New Manual */}
            <div className="flex flex-wrap rounded-xl border border-sky-200 bg-sky-50/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setRecipientMode('school');
                  setSelectedManualId('');
                  setFormError('');
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                  recipientMode === 'school'
                    ? 'bg-blue-950 text-white shadow-xs'
                    : 'text-blue-950 hover:bg-sky-100'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                School List
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecipientMode('saved_manual');
                  setSelectedSchoolId('');
                  setSelectedManualId('');
                  setNewForm((prev) => ({
                    ...prev,
                    school: null,
                    recipient_name: '',
                    affiliation_no: 'MANUAL',
                    address: '',
                    district: '',
                    state_region: 'Kerala',
                    phone: '',
                  }));
                  setFormError('');
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                  recipientMode === 'saved_manual'
                    ? 'bg-blue-950 text-white shadow-xs'
                    : 'text-blue-950 hover:bg-sky-100'
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                Manual List ({manualAddressesList.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecipientMode('manual');
                  setSelectedSchoolId('');
                  setSelectedManualId('');
                  setNewForm((prev) => ({
                    ...prev,
                    school: null,
                    recipient_name: '',
                    affiliation_no: '',
                    address: '',
                    district: '',
                    state_region: 'Kerala',
                    phone: '',
                  }));
                  setFormError('');
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                  recipientMode === 'manual'
                    ? 'bg-blue-950 text-white shadow-xs'
                    : 'text-blue-950 hover:bg-sky-100'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                New Manual Type
              </button>
            </div>

            {recipientMode === 'school' ? (
              <div className="space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/40 p-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Filter School Dropdown
                  </label>
                  <input
                    value={schoolQuery}
                    onChange={(e) => setSchoolQuery(e.target.value)}
                    placeholder="Type school name, place, or affiliation no to filter..."
                    className="w-full rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Select Albirr School * ({filteredSchools.length} matching)
                  </label>
                  <select
                    value={selectedSchoolId}
                    onChange={(e) => handlePickSchool(e.target.value)}
                    className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs font-medium focus:border-sky-600 focus:outline-none"
                  >
                    <option value="">-- Choose a school from directory --</option>
                    {filteredSchools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.district} · {s.affiliation_no})
                      </option>
                    ))}
                  </select>
                </div>
                {newForm.recipient_name && (
                  <p className="text-[11px] font-medium text-blue-950">
                    Selected: <strong>{newForm.recipient_name}</strong> · {newForm.district} ·{' '}
                    {newForm.phone || 'No phone'}
                  </p>
                )}
              </div>
            ) : recipientMode === 'saved_manual' ? (
              <div className="space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/40 p-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Select Saved Manual Address * ({manualAddressesList.length} saved)
                  </label>
                  <select
                    value={selectedManualId}
                    onChange={(e) => handlePickManual(e.target.value)}
                    className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs font-medium focus:border-sky-600 focus:outline-none"
                  >
                    <option value="">-- Choose from Manual Address List --</option>
                    {manualAddressesList.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} {m.district ? `(${m.district})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {newForm.recipient_name && (
                  <p className="text-[11px] font-medium text-blue-950">
                    Selected: <strong>{newForm.recipient_name}</strong>
                    {newForm.district ? ` · ${newForm.district}` : ''}
                    {newForm.phone ? ` · ${newForm.phone}` : ''}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Recipient / Other Name * (also saves to Manual Addresses list)
                  </label>
                  <input
                    required
                    value={newForm.recipient_name}
                    onChange={(e) =>
                      setNewForm({ ...newForm, recipient_name: e.target.value })
                    }
                    placeholder="Type recipient, vendor, or office name..."
                    className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Delivery Address (saved automatically to Manual Addresses list)
                  </label>
                  <textarea
                    rows={2}
                    value={newForm.address}
                    onChange={(e) => setNewForm({ ...newForm, address: e.target.value })}
                    placeholder="House / Building, Street, Post Office, PIN..."
                    className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      District / City
                    </label>
                    <input
                      value={newForm.district}
                      onChange={(e) => setNewForm({ ...newForm, district: e.target.value })}
                      className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Reference / Code
                    </label>
                    <input
                      value={newForm.affiliation_no}
                      onChange={(e) =>
                        setNewForm({ ...newForm, affiliation_no: e.target.value })
                      }
                      placeholder="Optional"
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
              </div>
            )}

            {/* Courier Partner + Manual Type Option */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Courier Partner
                </label>
                <select
                  value={newForm.partner_choice}
                  onChange={(e) =>
                    setNewForm({ ...newForm, partner_choice: e.target.value })
                  }
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                >
                  {COURIER_PARTNERS.map((p) => (
                    <option key={p} value={p}>
                      {p === 'Other' ? 'Other (Manual Type)' : p}
                    </option>
                  ))}
                </select>
                {newForm.partner_choice === 'Other' && (
                  <input
                    value={newForm.custom_partner}
                    onChange={(e) =>
                      setNewForm({ ...newForm, custom_partner: e.target.value })
                    }
                    placeholder="Type courier name (e.g. ST Courier)"
                    className="mt-2 w-full rounded-lg border border-sky-300 px-3 py-1.5 text-sm focus:border-sky-600 focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tracking Number
                </label>
                <input
                  value={newForm.tracking_number}
                  onChange={(e) =>
                    setNewForm({ ...newForm, tracking_number: e.target.value })
                  }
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
                  onChange={(e) =>
                    setNewForm({ ...newForm, dispatch_status: e.target.value })
                  }
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                >
                  {DISPATCH_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Parcel Contents
                </label>
                <input
                  value={newForm.package_contents}
                  onChange={(e) =>
                    setNewForm({ ...newForm, package_contents: e.target.value })
                  }
                  placeholder="e.g. Books / Diaries"
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Notes
              </label>
              <textarea
                rows={2}
                value={newForm.notes}
                onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
                placeholder="Optional parcel notes, box count, or remarks..."
                className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-sky-100 pt-3">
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

      {/* Batch Log Modal with Packed/Dispatched & Per-School Contents */}
      <LogBatchModal
        isOpen={batchOpen}
        selections={selections}
        onClose={() => setBatchOpen(false)}
        onSubmitBatch={handleLogBatch}
      />
    </div>
  );
}
