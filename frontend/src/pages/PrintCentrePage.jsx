import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  FileSpreadsheet,
  LayoutGrid,
  List,
  Palette,
  PenLine,
  Printer,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { exportSelectedToExcel } from '../utils/excelExport';

const DEFAULT_SENDER = {
  name: 'ALBIRR SCHOOLS HEAD OFFICE',
  address: 'Calicut, Kerala',
  pin: '',
  phone: '',
};

const DEFAULT_STYLE = {
  fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, sans-serif',
  titleSize: 18,
  addressSize: 14,
  senderSize: 12,
  boxHeight: 220,
  accentColor: '#0f2942',
  textColor: '#0f172a',
  toBgColor: '#e2e8f0',
  borderStyle: 'solid',
  borderWidth: 2,
};

const FONT_OPTIONS = [
  {
    label: 'Clean Sans (Modern)',
    value: 'Inter, ui-sans-serif, system-ui, -apple-system, sans-serif',
  },
  {
    label: 'Arial / Helvetica (Classic Courier)',
    value: 'Arial, Helvetica, sans-serif',
  },
  {
    label: 'Times New Roman (Formal Serif)',
    value: '"Times New Roman", Georgia, serif',
  },
  {
    label: 'Trebuchet MS (Bold Display)',
    value: '"Trebuchet MS", Verdana, sans-serif',
  },
  {
    label: 'Courier New (Label Monospace)',
    value: '"Courier New", Consolas, monospace',
  },
];

const ACCENT_SWATCHES = [
  { label: 'Navy', value: '#0f2942' },
  { label: 'Black', value: '#000000' },
  { label: 'Royal Blue', value: '#1d4ed8' },
  { label: 'Slate', value: '#334155' },
  { label: 'Maroon', value: '#881337' },
  { label: 'Forest', value: '#064e3b' },
];

const TEXT_SWATCHES = [
  { label: 'Pure Black', value: '#000000' },
  { label: 'Deep Slate', value: '#0f172a' },
  { label: 'Navy', value: '#0f2942' },
  { label: 'Charcoal', value: '#334155' },
];

const BG_SWATCHES = [
  { label: 'Classic Grey', value: '#e2e8f0' },
  { label: 'Light Blue', value: '#e0f2fe' },
  { label: 'Soft Cream', value: '#fef3c7' },
  { label: 'Pure White', value: '#ffffff' },
];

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

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return { ...fallback, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return fallback;
}

export default function PrintCentrePage({
  selections,
  onOpenManualModal,
  onGoToDirectory,
  onGoToSelected,
  onLogBatchToPortal,
  onGoToPortal,
}) {
  const [mode, setMode] = useState('side_by_side'); // 'side_by_side' | 'labels' | 'list'
  const [splitCols, setSplitCols] = useState('1'); // '1' | '2'
  const [stackedDensity, setStackedDensity] = useState('8'); // '8' | '10'
  const [showSender, setShowSender] = useState(true);
  const [showMetaBadge, setShowMetaBadge] = useState(true);
  const [showSalutation, setShowSalutation] = useState(true);
  const [showCustomizer, setShowCustomizer] = useState(true);
  const [dispatchTitle, setDispatchTitle] = useState('Albirr Schools Courier Dispatch');

  const [sender, setSender] = useState(() =>
    loadJson('albirr_sender_profile', DEFAULT_SENDER)
  );
  const [styleCfg, setStyleCfg] = useState(() =>
    loadJson('albirr_print_settings_v1', DEFAULT_STYLE)
  );

  // Quick Log Dispatch modal state
  const [logOpen, setLogOpen] = useState(false);
  const [logPartner, setLogPartner] = useState('India Post / Speed Post');
  const [logContents, setLogContents] = useState('');
  const [logTracking, setLogTracking] = useState('');
  const [logDate, setLogDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [logBusy, setLogBusy] = useState(false);
  const [logSuccess, setLogSuccess] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('albirr_sender_profile', JSON.stringify(sender));
    } catch {
      // ignore
    }
  }, [sender]);

  useEffect(() => {
    try {
      localStorage.setItem('albirr_print_settings_v1', JSON.stringify(styleCfg));
    } catch {
      // ignore
    }
  }, [styleCfg]);

  const applyPreset = (preset) => {
    if (preset === 'standard') {
      setStyleCfg((prev) => ({
        ...prev,
        titleSize: 15,
        addressSize: 12,
        senderSize: 11,
        boxHeight: 190,
      }));
    } else if (preset === 'large') {
      setStyleCfg((prev) => ({
        ...prev,
        titleSize: 18,
        addressSize: 14,
        senderSize: 12,
        boxHeight: 225,
      }));
    } else if (preset === 'xl') {
      setStyleCfg((prev) => ({
        ...prev,
        titleSize: 22,
        addressSize: 17,
        senderSize: 14,
        boxHeight: 270,
      }));
    }
  };

  const handleLogDispatch = async (e) => {
    e.preventDefault();
    setLogBusy(true);
    setLogSuccess('');
    try {
      const res = await onLogBatchToPortal({
        courier_partner: logPartner,
        package_contents: logContents,
        tracking_number: logTracking,
        sent_date: logDate,
        dispatch_status: 'Dispatched',
      });
      setLogSuccess(`Logged ${res.created} parcel(s) into Courier Portal.`);
      setLogOpen(false);
      setLogTracking('');
    } finally {
      setLogBusy(false);
    }
  };

  if (!selections.length) {
    return (
      <div className="rounded-2xl border border-dashed border-sky-300 bg-white p-12 text-center">
        <h2 className="text-lg font-semibold text-blue-950">Nothing queued for printing</h2>
        <p className="mt-1 text-sm text-slate-500">
          Select schools from the Directory or type any manual courier address to print right away.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToDirectory}
            className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
          >
            Go to School Directory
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
    <div className="space-y-5">
      {/* Controls (Hidden when printing) */}
      <div className="no-print space-y-4 rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('side_by_side')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                mode === 'side_by_side'
                  ? 'bg-blue-950 text-white shadow-xs'
                  : 'border border-sky-200 bg-sky-50/70 text-blue-950 hover:bg-sky-100'
              }`}
            >
              <Columns2 className="h-4 w-4" />
              Split Box (FROM | TO)
            </button>
            <button
              type="button"
              onClick={() => setMode('labels')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                mode === 'labels'
                  ? 'bg-blue-950 text-white shadow-xs'
                  : 'border border-sky-200 bg-sky-50/70 text-blue-950 hover:bg-sky-100'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              Stacked Labels
            </button>
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                mode === 'list'
                  ? 'bg-blue-950 text-white shadow-xs'
                  : 'border border-sky-200 bg-sky-50/70 text-blue-950 hover:bg-sky-100'
              }`}
            >
              <List className="h-4 w-4" />
              A4 Address List
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCustomizer((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                showCustomizer
                  ? 'border-sky-600 bg-sky-100 text-blue-950'
                  : 'border-sky-200 bg-white text-blue-950 hover:bg-sky-50'
              }`}
            >
              <Palette className="h-3.5 w-3.5 text-sky-700" />
              Font &amp; Color Style
            </button>
            <button
              type="button"
              onClick={onOpenManualModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500 bg-sky-50 px-3 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-100"
            >
              <PenLine className="h-3.5 w-3.5 text-sky-700" />
              Type Address
            </button>
            <button
              type="button"
              onClick={onGoToSelected}
              className="rounded-xl border border-sky-200 px-3 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
            >
              Edit ({selections.length})
            </button>
            <button
              type="button"
              onClick={() => exportSelectedToExcel(selections)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 px-3 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-50"
            >
              <FileSpreadsheet className="h-4 w-4 text-sky-700" />
              Excel
            </button>
            <button
              type="button"
              onClick={() => setLogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-900 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-950 hover:bg-blue-100"
            >
              <Truck className="h-4 w-4 text-blue-900" />
              Log to Courier Portal
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-950 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {logSuccess && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-300 bg-sky-50 px-4 py-2.5 text-xs text-blue-950">
            <span className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-sky-700" />
              {logSuccess}
            </span>
            <button
              type="button"
              onClick={onGoToPortal}
              className="font-bold text-blue-900 underline hover:text-blue-950"
            >
              Open Courier Portal →
            </button>
          </div>
        )}

        {/* Font, Size & Color Customizer Panel */}
        {showCustomizer && (
          <div className="space-y-4 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-950">
                  Address Font, Size &amp; Color Customizer
                </h3>
                <p className="text-[11px] text-slate-500">
                  Preview updates live below and applies directly to Print / Save PDF
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset('standard')}
                  className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-medium text-blue-950 hover:bg-sky-100"
                >
                  Standard Size
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('large')}
                  className="rounded-lg border border-sky-400 bg-sky-100 px-2.5 py-1 text-[11px] font-semibold text-blue-950 hover:bg-sky-200"
                >
                  Large (Parcel Ready)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('xl')}
                  className="rounded-lg border border-blue-900 bg-blue-950 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-900"
                >
                  Extra Large
                </button>
                <button
                  type="button"
                  onClick={() => setStyleCfg(DEFAULT_STYLE)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Font Style
                </label>
                <select
                  value={styleCfg.fontFamily}
                  onChange={(e) =>
                    setStyleCfg({ ...styleCfg, fontFamily: e.target.value })
                  }
                  className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                >
                  {FONT_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-700">
                  <span>School / Recipient Size</span>
                  <span className="font-mono text-blue-950">{styleCfg.titleSize}px</span>
                </label>
                <input
                  type="range"
                  min={13}
                  max={28}
                  value={styleCfg.titleSize}
                  onChange={(e) =>
                    setStyleCfg({ ...styleCfg, titleSize: Number(e.target.value) })
                  }
                  className="w-full accent-blue-950"
                />
              </div>

              <div>
                <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-700">
                  <span>Address &amp; Phone Size</span>
                  <span className="font-mono text-blue-950">{styleCfg.addressSize}px</span>
                </label>
                <input
                  type="range"
                  min={11}
                  max={22}
                  value={styleCfg.addressSize}
                  onChange={(e) =>
                    setStyleCfg({ ...styleCfg, addressSize: Number(e.target.value) })
                  }
                  className="w-full accent-blue-950"
                />
              </div>

              <div>
                <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-700">
                  <span>FROM (Sender) Size</span>
                  <span className="font-mono text-blue-950">{styleCfg.senderSize}px</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={18}
                  value={styleCfg.senderSize}
                  onChange={(e) =>
                    setStyleCfg({ ...styleCfg, senderSize: Number(e.target.value) })
                  }
                  className="w-full accent-blue-950"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-sky-200/70 pt-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Heading / Border Accent Color */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                  Heading &amp; Border Color
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {ACCENT_SWATCHES.map((sw) => (
                    <button
                      key={sw.value}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        setStyleCfg({ ...styleCfg, accentColor: sw.value })
                      }
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        styleCfg.accentColor === sw.value
                          ? 'scale-110 border-sky-500 ring-2 ring-sky-300'
                          : 'border-white shadow-xs'
                      }`}
                      style={{ backgroundColor: sw.value }}
                    />
                  ))}
                  <input
                    type="color"
                    title="Custom heading/border color"
                    value={styleCfg.accentColor}
                    onChange={(e) =>
                      setStyleCfg({ ...styleCfg, accentColor: e.target.value })
                    }
                    className="h-6 w-7 cursor-pointer rounded border border-sky-200 bg-white p-0.5"
                  />
                </div>
              </div>

              {/* Address Text Color */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                  Address Text Color
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {TEXT_SWATCHES.map((sw) => (
                    <button
                      key={sw.value}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        setStyleCfg({ ...styleCfg, textColor: sw.value })
                      }
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        styleCfg.textColor === sw.value
                          ? 'scale-110 border-sky-500 ring-2 ring-sky-300'
                          : 'border-white shadow-xs'
                      }`}
                      style={{ backgroundColor: sw.value }}
                    />
                  ))}
                  <input
                    type="color"
                    title="Custom text color"
                    value={styleCfg.textColor}
                    onChange={(e) =>
                      setStyleCfg({ ...styleCfg, textColor: e.target.value })
                    }
                    className="h-6 w-7 cursor-pointer rounded border border-sky-200 bg-white p-0.5"
                  />
                </div>
              </div>

              {/* TO Panel Background Shade */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                  TO Panel Background
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {BG_SWATCHES.map((sw) => (
                    <button
                      key={sw.value}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        setStyleCfg({ ...styleCfg, toBgColor: sw.value })
                      }
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        styleCfg.toBgColor === sw.value
                          ? 'scale-110 border-sky-600 ring-2 ring-sky-300'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: sw.value }}
                    />
                  ))}
                  <input
                    type="color"
                    title="Custom background color"
                    value={styleCfg.toBgColor}
                    onChange={(e) =>
                      setStyleCfg({ ...styleCfg, toBgColor: e.target.value })
                    }
                    className="h-6 w-7 cursor-pointer rounded border border-sky-200 bg-white p-0.5"
                  />
                </div>
              </div>

              {/* Box Height & Border Style */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Border
                  </label>
                  <select
                    value={styleCfg.borderStyle}
                    onChange={(e) =>
                      setStyleCfg({ ...styleCfg, borderStyle: e.target.value })
                    }
                    className="w-full rounded-lg border border-sky-200 bg-white px-2 py-1 text-xs focus:outline-none"
                  >
                    <option value="solid">Solid</option>
                    <option value="dashed">Dashed (Cut)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-700">
                    <span>Box Ht</span>
                    <span className="font-mono">{styleCfg.boxHeight}</span>
                  </label>
                  <input
                    type="range"
                    min={165}
                    max={340}
                    step={5}
                    value={styleCfg.boxHeight}
                    onChange={(e) =>
                      setStyleCfg({ ...styleCfg, boxHeight: Number(e.target.value) })
                    }
                    className="w-full accent-blue-950"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Layout Options */}
        <div className="grid grid-cols-1 gap-4 border-t border-sky-100 pt-3 md:grid-cols-3">
          {mode === 'list' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Dispatch Sheet Title
              </label>
              <input
                value={dispatchTitle}
                onChange={(e) => setDispatchTitle(e.target.value)}
                className="w-full rounded-lg border border-sky-200 px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
              />
            </div>
          )}

          {mode === 'side_by_side' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Split Box Columns on A4
              </label>
              <select
                value={splitCols}
                onChange={(e) => setSplitCols(e.target.value)}
                className="w-full rounded-lg border border-sky-200 px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
              >
                <option value="1">1 Wide Box per Row (Photo Style · Large Fonts)</option>
                <option value="2">2 Compact Boxes per Row</option>
              </select>
            </div>
          )}

          {mode === 'labels' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Labels per A4 Page
              </label>
              <select
                value={stackedDensity}
                onChange={(e) => setStackedDensity(e.target.value)}
                className="w-full rounded-lg border border-sky-200 px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
              >
                <option value="8">2 × 4 Grid (8 labels / A4 page)</option>
                <option value="10">2 × 5 Grid (10 labels / A4 page)</option>
              </select>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-5 md:col-span-2">
            {mode !== 'side_by_side' && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={showSender}
                  onChange={(e) => setShowSender(e.target.checked)}
                  className="h-4 w-4 rounded border-sky-300 text-blue-900"
                />
                Show FROM address first
              </label>
            )}
            {mode !== 'list' && (
              <>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={showSalutation}
                    onChange={(e) => setShowSalutation(e.target.checked)}
                    className="h-4 w-4 rounded border-sky-300 text-blue-900"
                  />
                  Include &ldquo;The Principal / Head,&rdquo;
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={showMetaBadge}
                    onChange={(e) => setShowMetaBadge(e.target.checked)}
                    className="h-4 w-4 rounded border-sky-300 text-blue-900"
                  />
                  Show Affiliation No &amp; Serial #
                </label>
              </>
            )}
          </div>
        </div>

        {/* Sender (FROM) Profile Editor */}
        {(showSender || mode === 'side_by_side') && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-950">
              FROM Address Details (Saved Automatically)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Sender / Office Name
                </label>
                <input
                  value={sender.name}
                  onChange={(e) => setSender({ ...sender, name: e.target.value })}
                  placeholder="ALBIRR SCHOOLS HEAD OFFICE"
                  className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Sender PIN Code
                </label>
                <input
                  value={sender.pin}
                  onChange={(e) => setSender({ ...sender, pin: e.target.value })}
                  placeholder="e.g. 673001"
                  className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Sender Mobile / Ph
                </label>
                <input
                  value={sender.phone}
                  onChange={(e) => setSender({ ...sender, phone: e.target.value })}
                  placeholder="e.g. 9876543210"
                  className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-2.5">
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Sender Address Lines
              </label>
              <textarea
                rows={2}
                value={sender.address}
                onChange={(e) => setSender({ ...sender, address: e.target.value })}
                placeholder="Street / Building, Post Office, District, State"
                className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Log Dispatch Quick Modal */}
      {logOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleLogDispatch}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div>
              <h3 className="text-base font-bold text-blue-950">
                Log {selections.length} Parcel(s) to Courier Portal
              </h3>
              <p className="text-xs text-slate-500">
                Save sent date, courier service, and tracking info for future lookup.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Courier Service / Partner
              </label>
              <select
                value={logPartner}
                onChange={(e) => setLogPartner(e.target.value)}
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
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Package Contents
                </label>
                <input
                  value={logContents}
                  onChange={(e) => setLogContents(e.target.value)}
                  placeholder="e.g. 2027 Diaries"
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            {selections.length === 1 && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tracking / Consignment No (Optional)
                </label>
                <input
                  value={logTracking}
                  onChange={(e) => setLogTracking(e.target.value)}
                  placeholder="Can also be entered later in Courier Portal"
                  className="w-full rounded-lg border border-sky-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLogOpen(false)}
                className="rounded-lg border border-sky-200 px-4 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={logBusy}
                className="rounded-lg bg-blue-950 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
              >
                {logBusy ? 'Saving...' : 'Save to Courier Portal'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable A4 Sheet */}
      <div
        className="print-container mx-auto max-w-[210mm] rounded-2xl border border-sky-200 bg-white p-6 shadow-md"
        style={{ fontFamily: styleCfg.fontFamily }}
      >
        {mode === 'side_by_side' && (
          <div className={`grid gap-4 ${splitCols === '2' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {selections.map((item, idx) => {
              const hasPinInAddress =
                item.effective_pin_code &&
                (item.effective_address || '').includes(item.effective_pin_code);

              return (
                <div
                  key={item.id}
                  className="print-label-card grid grid-cols-2 overflow-hidden bg-white"
                  style={{
                    minHeight: `${styleCfg.boxHeight}px`,
                    borderWidth: `${styleCfg.borderWidth}px`,
                    borderStyle: styleCfg.borderStyle,
                    borderColor: styleCfg.accentColor,
                  }}
                >
                  {/* LEFT HALF: FROM */}
                  <div
                    className="flex flex-col justify-between bg-white p-4"
                    style={{
                      borderRightWidth: `${styleCfg.borderWidth}px`,
                      borderRightStyle: styleCfg.borderStyle,
                      borderRightColor: styleCfg.accentColor,
                    }}
                  >
                    <div>
                      <p
                        className="font-extrabold uppercase tracking-wider"
                        style={{
                          color: styleCfg.accentColor,
                          fontSize: `${Math.max(11, styleCfg.senderSize)}px`,
                        }}
                      >
                        FROM
                      </p>
                      <div className="mt-2.5 space-y-1">
                        <p
                          className="font-bold leading-snug"
                          style={{
                            color: styleCfg.textColor,
                            fontSize: `${styleCfg.senderSize + 1}px`,
                          }}
                        >
                          {sender.name || 'ALBIRR SCHOOLS HEAD OFFICE'}
                        </p>
                        <p
                          className="whitespace-pre-line leading-relaxed"
                          style={{
                            color: styleCfg.textColor,
                            fontSize: `${styleCfg.senderSize}px`,
                          }}
                        >
                          {sender.address || ''}
                        </p>
                        {sender.pin && (
                          <p
                            className="pt-0.5 font-semibold"
                            style={{
                              color: styleCfg.accentColor,
                              fontSize: `${styleCfg.senderSize}px`,
                            }}
                          >
                            PIN: {sender.pin}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                      {sender.phone ? (
                        <p
                          className="font-semibold"
                          style={{
                            color: styleCfg.textColor,
                            fontSize: `${styleCfg.senderSize}px`,
                          }}
                        >
                          Mob: {sender.phone}
                        </p>
                      ) : (
                        <span />
                      )}
                      {showMetaBadge && (
                        <span className="font-mono text-[10px] text-slate-500">
                          #{idx + 1} · {item.effective_affiliation_no}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* RIGHT HALF: TO */}
                  <div
                    className="print-shaded flex flex-col justify-between p-4"
                    style={{ backgroundColor: styleCfg.toBgColor }}
                  >
                    <div>
                      <p
                        className="font-extrabold uppercase tracking-wider"
                        style={{
                          color: styleCfg.accentColor,
                          fontSize: `${Math.max(12, styleCfg.senderSize + 1)}px`,
                        }}
                      >
                        TO
                      </p>
                      <div className="mt-2.5 space-y-1">
                        {showSalutation && (
                          <p
                            className="font-medium"
                            style={{
                              color: styleCfg.textColor,
                              fontSize: `${Math.max(11, styleCfg.addressSize - 1)}px`,
                            }}
                          >
                            The Principal / Head,
                          </p>
                        )}
                        <h3
                          className="font-bold leading-snug"
                          style={{
                            color: styleCfg.textColor,
                            fontSize: `${styleCfg.titleSize}px`,
                          }}
                        >
                          {item.effective_name}
                        </h3>
                        <p
                          className="whitespace-pre-line leading-relaxed"
                          style={{
                            color: styleCfg.textColor,
                            fontSize: `${styleCfg.addressSize}px`,
                          }}
                        >
                          {item.effective_address || '(Address pending)'}
                        </p>
                        {(item.effective_district || item.effective_state_region) && (
                          <p
                            className="font-semibold"
                            style={{
                              color: styleCfg.textColor,
                              fontSize: `${styleCfg.addressSize}px`,
                            }}
                          >
                            {[item.effective_district, item.effective_state_region]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className="mt-3 space-y-1 border-t pt-2"
                      style={{ borderColor: `${styleCfg.accentColor}40` }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className="font-bold"
                          style={{
                            color: styleCfg.textColor,
                            fontSize: `${styleCfg.addressSize}px`,
                          }}
                        >
                          Mob:{' '}
                          {[item.effective_phone_primary, item.effective_phone_secondary]
                            .filter(Boolean)
                            .join(' / ') || 'N/A'}
                        </p>
                        {item.effective_pin_code && !hasPinInAddress && (
                          <span
                            className="font-extrabold"
                            style={{
                              color: styleCfg.accentColor,
                              fontSize: `${styleCfg.addressSize}px`,
                            }}
                          >
                            PIN: {item.effective_pin_code}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-xs font-semibold text-slate-700">
                          Note: {item.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === 'labels' && (
          <div className="grid grid-cols-2 gap-3.5">
            {selections.map((item, idx) => {
              const hasPinInAddress =
                item.effective_pin_code &&
                (item.effective_address || '').includes(item.effective_pin_code);

              return (
                <div
                  key={item.id}
                  className={`print-label-card flex flex-col justify-between overflow-hidden rounded-lg bg-white ${
                    stackedDensity === '10' ? 'min-h-[54mm]' : 'min-h-[66mm]'
                  }`}
                  style={{
                    borderWidth: `${styleCfg.borderWidth}px`,
                    borderStyle: styleCfg.borderStyle,
                    borderColor: styleCfg.accentColor,
                  }}
                >
                  {/* 1. FIRST: FROM ADDRESS */}
                  {showSender && (
                    <div
                      className="print-shaded border-b px-3.5 py-2"
                      style={{
                        backgroundColor: styleCfg.toBgColor,
                        borderBottomColor: `${styleCfg.accentColor}55`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-extrabold uppercase tracking-wider"
                          style={{
                            color: styleCfg.accentColor,
                            fontSize: `${Math.max(10, styleCfg.senderSize - 1)}px`,
                          }}
                        >
                          FROM:
                        </span>
                        {showMetaBadge && (
                          <span className="font-mono text-[10px] font-semibold text-slate-600">
                            #{idx + 1} · {item.effective_affiliation_no}
                          </span>
                        )}
                      </div>
                      <p
                        className="mt-0.5 font-bold leading-tight"
                        style={{
                          color: styleCfg.textColor,
                          fontSize: `${styleCfg.senderSize}px`,
                        }}
                      >
                        {sender.name || 'ALBIRR SCHOOLS HEAD OFFICE'}
                      </p>
                      <p
                        className="whitespace-pre-line leading-tight"
                        style={{
                          color: styleCfg.textColor,
                          fontSize: `${Math.max(10, styleCfg.senderSize - 1)}px`,
                        }}
                      >
                        {sender.address}
                        {sender.pin ? `${sender.address ? ', ' : ''}PIN: ${sender.pin}` : ''}
                        {sender.phone ? ` · Mob: ${sender.phone}` : ''}
                      </p>
                    </div>
                  )}

                  {/* 2. THEN: TO ADDRESS */}
                  <div className="flex flex-1 flex-col justify-between px-3.5 py-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="print-shaded inline-block rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                          style={{ backgroundColor: styleCfg.accentColor }}
                        >
                          TO,
                        </span>
                        {!showSender && showMetaBadge && (
                          <span className="font-mono text-[10px] font-semibold text-slate-600">
                            #{idx + 1} · {item.effective_affiliation_no}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 pl-1.5">
                        {showSalutation && (
                          <p
                            className="font-medium"
                            style={{
                              color: styleCfg.textColor,
                              fontSize: `${Math.max(11, styleCfg.addressSize - 1)}px`,
                            }}
                          >
                            The Principal / Head,
                          </p>
                        )}
                        <h3
                          className="font-bold leading-snug"
                          style={{
                            color: styleCfg.textColor,
                            fontSize: `${styleCfg.titleSize}px`,
                          }}
                        >
                          {item.effective_name}
                        </h3>

                        <p
                          className="mt-1 whitespace-pre-line leading-relaxed"
                          style={{
                            color: styleCfg.textColor,
                            fontSize: `${styleCfg.addressSize}px`,
                          }}
                        >
                          {item.effective_address || '(Address pending)'}
                        </p>

                        {(item.effective_district || item.effective_state_region) && (
                          <p
                            className="mt-1 font-semibold"
                            style={{
                              color: styleCfg.textColor,
                              fontSize: `${styleCfg.addressSize}px`,
                            }}
                          >
                            {[item.effective_district, item.effective_state_region]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 pl-1.5">
                      <p
                        className="font-bold"
                        style={{
                          color: styleCfg.textColor,
                          fontSize: `${styleCfg.addressSize}px`,
                        }}
                      >
                        Mob:{' '}
                        {[item.effective_phone_primary, item.effective_phone_secondary]
                          .filter(Boolean)
                          .join(' / ') || 'N/A'}
                      </p>
                      {item.effective_pin_code && !hasPinInAddress && (
                        <span
                          className="font-extrabold"
                          style={{
                            color: styleCfg.accentColor,
                            fontSize: `${styleCfg.addressSize}px`,
                          }}
                        >
                          PIN: {item.effective_pin_code}
                        </span>
                      )}
                    </div>

                    {item.notes && (
                      <p className="mt-1 pl-1.5 text-xs font-medium text-slate-600">
                        Note: {item.notes}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === 'list' && (
          <div>
            <div
              className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b-2 pb-3"
              style={{ borderColor: styleCfg.accentColor }}
            >
              <div>
                <h1
                  className="text-lg font-bold uppercase tracking-wide"
                  style={{ color: styleCfg.accentColor }}
                >
                  {dispatchTitle}
                </h1>
                <p className="text-xs text-slate-600">
                  Albirr Schools Directory · Total Recipients: {selections.length}
                </p>
                {showSender && (
                  <p
                    className="mt-1"
                    style={{
                      color: styleCfg.textColor,
                      fontSize: `${styleCfg.senderSize}px`,
                    }}
                  >
                    <span className="font-bold" style={{ color: styleCfg.accentColor }}>
                      FROM:
                    </span>{' '}
                    {[
                      sender.name,
                      sender.address?.replace(/\n/g, ', '),
                      sender.pin ? `PIN: ${sender.pin}` : '',
                      sender.phone ? `Mob: ${sender.phone}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
              <p className="text-xs font-medium text-slate-600">
                Date: {new Date().toLocaleDateString('en-IN')}
              </p>
            </div>

            <table className="w-full border-collapse text-left">
              <thead>
                <tr
                  className="print-shaded text-[11px] font-bold uppercase"
                  style={{
                    backgroundColor: styleCfg.toBgColor,
                    color: styleCfg.accentColor,
                  }}
                >
                  <th className="border border-slate-300 px-2 py-2 text-center">#</th>
                  <th className="border border-slate-300 px-2.5 py-2">To: Recipient &amp; Code</th>
                  <th className="border border-slate-300 px-2.5 py-2">Indian Courier Address</th>
                  <th className="border border-slate-300 px-2.5 py-2">District / PIN</th>
                  <th className="border border-slate-300 px-2.5 py-2">Phone Numbers</th>
                  <th className="w-16 border border-slate-300 px-2 py-2 text-center">Packed</th>
                </tr>
              </thead>
              <tbody>
                {selections.map((item, idx) => (
                  <tr key={item.id} className="print-row align-top">
                    <td
                      className="border border-slate-300 px-2 py-2 text-center font-semibold"
                      style={{
                        color: styleCfg.textColor,
                        fontSize: `${styleCfg.addressSize}px`,
                      }}
                    >
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2">
                      <p
                        className="font-bold"
                        style={{
                          color: styleCfg.textColor,
                          fontSize: `${styleCfg.addressSize}px`,
                        }}
                      >
                        {item.effective_name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                        {item.effective_affiliation_no} · {item.effective_affiliation_type}
                      </p>
                    </td>
                    <td
                      className="border border-slate-300 px-2.5 py-2 whitespace-pre-line"
                      style={{
                        color: styleCfg.textColor,
                        fontSize: `${styleCfg.addressSize}px`,
                      }}
                    >
                      {item.effective_address || '—'}
                      {item.notes ? `\n[Note: ${item.notes}]` : ''}
                    </td>
                    <td
                      className="border border-slate-300 px-2.5 py-2"
                      style={{
                        color: styleCfg.textColor,
                        fontSize: `${Math.max(11, styleCfg.addressSize - 1)}px`,
                      }}
                    >
                      <p className="font-semibold">{item.effective_district || '—'}</p>
                      <p className="text-xs text-slate-600">{item.effective_state_region}</p>
                      {item.effective_pin_code && (
                        <p
                          className="mt-0.5 font-mono font-bold"
                          style={{ color: styleCfg.accentColor }}
                        >
                          PIN: {item.effective_pin_code}
                        </p>
                      )}
                    </td>
                    <td
                      className="border border-slate-300 px-2.5 py-2 font-mono"
                      style={{
                        color: styleCfg.textColor,
                        fontSize: `${Math.max(11, styleCfg.addressSize - 1)}px`,
                      }}
                    >
                      {item.effective_phone_primary && <p>{item.effective_phone_primary}</p>}
                      {item.effective_phone_secondary && (
                        <p className="text-slate-600">{item.effective_phone_secondary}</p>
                      )}
                    </td>
                    <td className="border border-slate-300 px-2 py-2 text-center">
                      <span className="inline-block h-4 w-4 rounded border border-slate-400" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
