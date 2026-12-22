import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckSquare,
  Database,
  LayoutDashboard,
  PenLine,
  Printer,
  Search,
  Truck,
} from 'lucide-react';
import { api } from './api/client';
import ManualAddressModal from './components/ManualAddressModal';
import SchoolModal from './components/SchoolModal';
import CourierPortalPage from './pages/CourierPortalPage';
import DashboardPage from './pages/DashboardPage';
import DataManagementPage from './pages/DataManagementPage';
import DirectoryPage from './pages/DirectoryPage';
import PrintCentrePage from './pages/PrintCentrePage';
import SelectedPage from './pages/SelectedPage';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'directory', label: 'School Directory', icon: Search },
  { id: 'selected', label: 'Selected Schools', icon: CheckSquare },
  { id: 'print', label: 'Print Centre', icon: Printer },
  { id: 'portal', label: 'Courier Portal', icon: Truck },
  { id: 'data', label: 'Data Management', icon: Database },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [selections, setSelections] = useState([]);
  const [directoryInitFilters, setDirectoryInitFilters] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState(null);
  const [editingManual, setEditingManual] = useState(null);

  const loadCoreData = useCallback(async () => {
    try {
      setError('');
      const [dashData, selData] = await Promise.all([
        api.getDashboard(),
        api.getSelections(),
      ]);
      setDashboard(dashData);
      setSelections(selData.items || []);
    } catch (err) {
      setError(err.message || 'Unable to connect to Django API server.');
    }
  }, []);

  useEffect(() => {
    loadCoreData();
  }, [loadCoreData]);

  const selectedIds = useMemo(
    () => new Set(selections.filter((s) => s.school).map((s) => s.school.id)),
    [selections]
  );

  const selectedManualIds = useMemo(
    () =>
      new Set(
        selections
          .filter((s) => s.manual_address_id)
          .map((s) => s.manual_address_id)
      ),
    [selections]
  );

  const navigateDirectory = (filterOverrides = {}) => {
    setDirectoryInitFilters({ ...filterOverrides, _ts: Date.now() });
    setActiveTab('directory');
  };

  const handleAddToSelection = async (schoolIds) => {
    const res = await api.addSelections(schoolIds, []);
    setSelections(res.items || []);
    setDashboard((prev) =>
      prev
        ? {
            ...prev,
            totals: { ...prev.totals, selected_for_courier: res.count },
          }
        : prev
    );
  };

  const handleRemoveFromSelection = async (schoolIds) => {
    const res = await api.removeSelections(schoolIds, []);
    setSelections(res.items || []);
    setDashboard((prev) =>
      prev
        ? {
            ...prev,
            totals: { ...prev.totals, selected_for_courier: res.count },
          }
        : prev
    );
  };

  const handleAddManualToSelection = async (manualAddressIds) => {
    const res = await api.addSelections([], manualAddressIds);
    setSelections(res.items || []);
    setDashboard((prev) =>
      prev
        ? {
            ...prev,
            totals: { ...prev.totals, selected_for_courier: res.count },
          }
        : prev
    );
  };

  const handleRemoveManualFromSelection = async (manualAddressIds) => {
    const res = await api.removeSelections([], manualAddressIds);
    setSelections(res.items || []);
    setDashboard((prev) =>
      prev
        ? {
            ...prev,
            totals: { ...prev.totals, selected_for_courier: res.count },
          }
        : prev
    );
  };

  const handleClearSelection = async () => {
    const res = await api.clearSelections();
    setSelections(res.items || []);
    setDashboard((prev) =>
      prev
        ? {
            ...prev,
            totals: { ...prev.totals, selected_for_courier: 0 },
          }
        : prev
    );
  };

  const handleUpdateSelection = async (selectionId, payload) => {
    const updated = await api.updateSelection(selectionId, payload);
    setSelections((prev) =>
      prev.map((item) => (item.id === selectionId ? updated : item))
    );
    if (payload.save_to_master) {
      setRefreshKey((k) => k + 1);
      await loadCoreData();
    }
  };

  const handleDeleteSelectionItem = async (selectionId) => {
    await api.deleteSelectionItem(selectionId);
    await loadCoreData();
  };

  const handleSaveSchool = async (form, schoolId) => {
    if (schoolId) {
      await api.updateSchool(schoolId, form);
    } else {
      await api.createSchool(form);
    }
    setRefreshKey((k) => k + 1);
    await loadCoreData();
  };

  const handleAddManualAddress = async (payload) => {
    const { addToQueue = true, ...fields } = payload;
    if (addToQueue) {
      await api.addManualSelection(fields);
    } else {
      await api.createManualAddress({
        name: (fields.custom_name || '').trim(),
        address: (fields.custom_address || '').trim(),
        district: (fields.custom_district || '').trim(),
        state_region: (fields.custom_state_region || '').trim() || 'Kerala',
        pin_code: (fields.custom_pin_code || '').trim(),
        phone_primary: (fields.custom_phone_primary || '').trim(),
        phone_secondary: (fields.custom_phone_secondary || '').trim(),
        notes: (fields.notes || '').trim(),
      });
    }
    setRefreshKey((k) => k + 1);
    await loadCoreData();
  };

  const handleSaveManualRecord = async (payload, manualId) => {
    await api.updateManualAddress(manualId, payload);
    setRefreshKey((k) => k + 1);
    await loadCoreData();
  };

  const handleDeleteManualRecord = async (entry) => {
    await api.deleteManualAddress(entry.id);
    setRefreshKey((k) => k + 1);
    await loadCoreData();
  };

  const handleLogBatchToPortal = async (payload) => {
    return api.logBatchShipments(payload);
  };

  return (
    <div className="min-h-screen bg-sky-50/40 text-slate-900">
      {/* Top Navigation Shell */}
      <header className="no-print sticky top-0 z-40 border-b border-sky-200 bg-blue-950 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500 text-blue-950 shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">
                Albirr Address Manager
              </p>
              <p className="text-[11px] font-medium text-sky-200">
                School Directory & Courier System
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const showBadge =
                (tab.id === 'selected' || tab.id === 'print') && selections.length > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-sky-400 text-blue-950 shadow-xs'
                      : 'text-sky-100 hover:bg-blue-900 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  {showBadge && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? 'bg-blue-950 text-white'
                          : 'bg-sky-400 text-blue-950'
                      }`}
                    >
                      {selections.length}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setEditingManual(null);
                setManualModalOpen(true);
              }}
              className="ml-1 inline-flex items-center gap-1.5 rounded-xl border border-sky-400/50 bg-blue-900 px-3 py-2 text-xs font-semibold text-sky-100 transition hover:bg-blue-800 hover:text-white"
            >
              <PenLine className="h-3.5 w-3.5 text-sky-300" />
              <span>Type Address</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div className="no-print mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error} — Ensure the Django backend is running on port 8000.
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardPage
            dashboard={dashboard}
            onQuickSearch={(q) => navigateDirectory({ q })}
            onNavigateDirectory={navigateDirectory}
            onNavigateSelected={() => setActiveTab('selected')}
          />
        )}

        {activeTab === 'directory' && (
          <DirectoryPage
            filtersMeta={dashboard?.filters}
            initialFilters={directoryInitFilters}
            selectedIds={selectedIds}
            selectedManualIds={selectedManualIds}
            totalSelectedCount={selections.length}
            activeSchoolsCount={dashboard?.totals?.active_schools || 0}
            manualAddressesCount={dashboard?.totals?.manual_addresses || 0}
            onAddToSelection={handleAddToSelection}
            onRemoveFromSelection={handleRemoveFromSelection}
            onAddManualToSelection={handleAddManualToSelection}
            onRemoveManualFromSelection={handleRemoveManualFromSelection}
            onClearSelection={handleClearSelection}
            onEditSchool={(school) => {
              setEditingSchool(school);
              setModalOpen(true);
            }}
            onOpenManualModal={() => {
              setEditingManual(null);
              setManualModalOpen(true);
            }}
            onEditManualAddress={(entry) => {
              setEditingManual(entry);
              setManualModalOpen(true);
            }}
            onDeleteManualAddress={handleDeleteManualRecord}
            onGoToSelected={() => setActiveTab('selected')}
            onGoToPrint={() => setActiveTab('print')}
            refreshKey={refreshKey}
          />
        )}

        {activeTab === 'selected' && (
          <SelectedPage
            selections={selections}
            onUpdateSelection={handleUpdateSelection}
            onRemoveItem={handleDeleteSelectionItem}
            onClearAll={handleClearSelection}
            onOpenManualModal={() => {
              setEditingManual(null);
              setManualModalOpen(true);
            }}
            onGoToDirectory={() => setActiveTab('directory')}
            onGoToPrint={() => setActiveTab('print')}
          />
        )}

        {activeTab === 'print' && (
          <PrintCentrePage
            selections={selections}
            onOpenManualModal={() => {
              setEditingManual(null);
              setManualModalOpen(true);
            }}
            onGoToDirectory={() => setActiveTab('directory')}
            onGoToSelected={() => setActiveTab('selected')}
            onLogBatchToPortal={handleLogBatchToPortal}
            onGoToPortal={() => setActiveTab('portal')}
          />
        )}

        {activeTab === 'portal' && (
          <CourierPortalPage
            selections={selections}
            onLogBatchToPortal={handleLogBatchToPortal}
            onManualAddressSaved={async () => {
              setRefreshKey((k) => k + 1);
              await loadCoreData();
            }}
          />
        )}

        {activeTab === 'data' && (
          <DataManagementPage
            dashboard={dashboard}
            onAddSchool={() => {
              setEditingSchool(null);
              setModalOpen(true);
            }}
            onNavigateIncomplete={() =>
              navigateDirectory({ address_status: 'incomplete' })
            }
            onDataChanged={async () => {
              setRefreshKey((k) => k + 1);
              await loadCoreData();
            }}
          />
        )}
      </main>

      <SchoolModal
        isOpen={modalOpen}
        school={editingSchool}
        onClose={() => {
          setModalOpen(false);
          setEditingSchool(null);
        }}
        onSave={handleSaveSchool}
      />

      <ManualAddressModal
        isOpen={manualModalOpen}
        manualRecord={editingManual}
        onClose={() => {
          setManualModalOpen(false);
          setEditingManual(null);
        }}
        onAddManual={handleAddManualAddress}
        onSaveManualRecord={handleSaveManualRecord}
      />
    </div>
  );
}
