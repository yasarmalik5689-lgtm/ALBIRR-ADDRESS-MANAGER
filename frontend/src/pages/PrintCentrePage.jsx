import { useEffect, useState } from 'react';
import {
  Columns2,
  FileSpreadsheet,
  LayoutGrid,
  List,
  PenLine,
  Printer,
} from 'lucide-react';
import { exportSelectedToExcel } from '../utils/excelExport';

const DEFAULT_SENDER = {
  name: 'ALBIRR SCHOOLS HEAD OFFICE',
  address: 'Calicut, Kerala',
  pin: '',
  phone: '',
};

function loadSavedSender() {
  try {
    const raw = localStorage.getItem('albirr_sender_profile');
    if (raw) return { ...DEFAULT_SENDER, ...JSON.parse(raw) };
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SENDER;
}

export default function PrintCentrePage({
  selections,
  onOpenManualModal,
  onGoToDirectory,
  onGoToSelected,
}) {
  const [mode, setMode] = useState('side_by_side'); // 'side_by_side' | 'labels' | 'list'
  const [labelDensity, setLabelDensity] = useState('8'); // '8' (2x4) | '10' (2x5) for stacked
  const [splitCols, setSplitCols] = useState('1'); // '1' (full width like photo) | '2' (compact 2-col)
  const [toShade, setToShade] = useState('grey'); // 'grey' (photo style) | 'light_blue'
  const [fontSize, setFontSize] = useState('standard'); // 'compact' | 'standard' | 'large'
  const [showSender, setShowSender] = useState(true);
  const [showMetaBadge, setShowMetaBadge] = useState(true);
  const [showSalutation, setShowSalutation] = useState(true);
  const [dispatchTitle, setDispatchTitle] = useState('Albirr Schools Courier Dispatch');
  const [sender, setSender] = useState(loadSavedSender);

  useEffect(() => {
    try {
      localStorage.setItem('albirr_sender_profile', JSON.stringify(sender));
    } catch {
      // ignore storage errors
    }
  }, [sender]);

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

  const labelFontClass =
    fontSize === 'compact'
      ? 'text-[11px] leading-snug'
      : fontSize === 'large'
      ? 'text-sm leading-relaxed'
      : 'text-xs leading-normal';

  const labelHeightClass =
    labelDensity === '10' ? 'min-h-[52mm]' : 'min-h-[64mm]';

  const toShadeClass =
    toShade === 'light_blue' ? 'bg-sky-100/90' : 'bg-slate-200/85';

  return (
    <div className="space-y-5">
      {/* Controls (Hidden when printing) */}
      <div className="no-print space-y-4 rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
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
              Split Box (FROM | TO Style)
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
              Stacked Labels (FROM / TO)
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
              onClick={onOpenManualModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-100"
            >
              <PenLine className="h-3.5 w-3.5 text-sky-700" />
              Type Manual Address
            </button>
            <button
              type="button"
              onClick={onGoToSelected}
              className="rounded-xl border border-sky-200 px-3.5 py-2 text-xs font-medium text-blue-950 hover:bg-sky-50"
            >
              Edit ({selections.length})
            </button>
            <button
              type="button"
              onClick={() => exportSelectedToExcel(selections)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 px-3.5 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-50"
            >
              <FileSpreadsheet className="h-4 w-4 text-sky-700" />
              Excel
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

        {/* Layout Settings */}
        <div className="grid grid-cols-1 gap-4 border-t border-sky-100 pt-4 md:grid-cols-3">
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
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Split Box Layout on A4
                </label>
                <select
                  value={splitCols}
                  onChange={(e) => setSplitCols(e.target.value)}
                  className="w-full rounded-lg border border-sky-200 px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                >
                  <option value="1">1 Wide Box per Row (Photo Style · 4–5 / page)</option>
                  <option value="2">2 Compact Split Boxes per Row (8 / page)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  TO Panel Shading
                </label>
                <select
                  value={toShade}
                  onChange={(e) => setToShade(e.target.value)}
                  className="w-full rounded-lg border border-sky-200 px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                >
                  <option value="grey">Classic Grey (Matches Photo)</option>
                  <option value="light_blue">Light Blue Tint</option>
                </select>
              </div>
            </>
          )}

          {mode === 'labels' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Labels per A4 Page
              </label>
              <select
                value={labelDensity}
                onChange={(e) => setLabelDensity(e.target.value)}
                className="w-full rounded-lg border border-sky-200 px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
              >
                <option value="8">2 × 4 Grid (8 labels / A4 page)</option>
                <option value="10">2 × 5 Grid (10 compact labels / A4 page)</option>
              </select>
            </div>
          )}

          {mode !== 'list' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Label Text Size
                </label>
                <select
                  value={fontSize}
                  onChange={(e) => setFontSize(e.target.value)}
                  className="w-full rounded-lg border border-sky-200 px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
                >
                  <option value="compact">Compact</option>
                  <option value="standard">Standard (Recommended)</option>
                  <option value="large">Large</option>
                </select>
              </div>

              <div className="flex flex-col justify-end gap-1.5 md:col-span-3">
                <div className="flex flex-wrap gap-5">
                  {mode === 'labels' && (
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
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={showSalutation}
                      onChange={(e) => setShowSalutation(e.target.checked)}
                      className="h-4 w-4 rounded border-sky-300 text-blue-900"
                    />
                    Include &ldquo;The Principal / Head,&rdquo; in TO block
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
                </div>
              </div>
            </>
          )}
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

      {/* Printable A4 Sheet */}
      <div className="print-container mx-auto max-w-[210mm] rounded-2xl border border-sky-200 bg-white p-6 shadow-md">
        {mode === 'side_by_side' && (
          <div className={`grid gap-3.5 ${splitCols === '2' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {selections.map((item, idx) => {
              const hasPinInAddress =
                item.effective_pin_code &&
                (item.effective_address || '').includes(item.effective_pin_code);

              return (
                <div
                  key={item.id}
                  className={`print-label-card grid grid-cols-2 overflow-hidden border-2 border-slate-800 bg-white ${
                    splitCols === '2' ? 'min-h-[50mm]' : 'min-h-[54mm]'
                  }`}
                >
                  {/* LEFT HALF: FROM (White background, matching photo) */}
                  <div className="flex flex-col justify-between border-r-2 border-slate-800 bg-white p-3.5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        FROM
                      </p>
                      <div className="mt-2.5 space-y-0.5">
                        <p className="text-xs font-bold text-slate-950">
                          {sender.name || 'ALBIRR SCHOOLS HEAD OFFICE'}
                        </p>
                        <p
                          className={`whitespace-pre-line text-slate-800 ${labelFontClass}`}
                        >
                          {sender.address || ''}
                        </p>
                        {sender.pin && (
                          <p className="pt-0.5 font-mono text-xs font-semibold text-slate-900">
                            PIN: {sender.pin}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                      {sender.phone ? (
                        <p className="text-xs font-semibold text-slate-900">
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

                  {/* RIGHT HALF: TO (Shaded background, matching photo) */}
                  <div
                    className={`print-shaded flex flex-col justify-between p-3.5 ${toShadeClass}`}
                  >
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-950">
                        TO
                      </p>
                      <div className="mt-2.5 space-y-0.5">
                        {showSalutation && (
                          <p className="text-[11px] font-medium text-slate-800">
                            The Principal / Head,
                          </p>
                        )}
                        <h3 className="text-sm font-bold leading-snug text-slate-950">
                          {item.effective_name}
                        </h3>
                        <p
                          className={`whitespace-pre-line text-slate-900 ${labelFontClass}`}
                        >
                          {item.effective_address || '(Address pending)'}
                        </p>
                        {(item.effective_district || item.effective_state_region) && (
                          <p className="text-xs font-semibold text-slate-900">
                            {[item.effective_district, item.effective_state_region]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 space-y-1 border-t border-slate-400/50 pt-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-950">
                          Mob:{' '}
                          {[item.effective_phone_primary, item.effective_phone_secondary]
                            .filter(Boolean)
                            .join(' / ') || 'N/A'}
                        </p>
                        {item.effective_pin_code && !hasPinInAddress && (
                          <span className="font-mono text-xs font-extrabold text-slate-950">
                            PIN: {item.effective_pin_code}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-[10px] font-semibold text-slate-800">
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
                  className={`print-label-card flex flex-col justify-between overflow-hidden rounded-lg border-2 border-dashed border-blue-900/60 bg-white ${labelHeightClass}`}
                >
                  {/* 1. FIRST: FROM ADDRESS */}
                  {showSender && (
                    <div className="print-shaded border-b border-blue-900/30 bg-sky-50/80 px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-950">
                          FROM:
                        </span>
                        {showMetaBadge && (
                          <span className="font-mono text-[10px] font-semibold text-slate-600">
                            #{idx + 1} · {item.effective_affiliation_no}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-bold leading-tight text-slate-900">
                        {sender.name || 'ALBIRR SCHOOLS HEAD OFFICE'}
                      </p>
                      <p className="whitespace-pre-line text-[10px] leading-tight text-slate-700">
                        {sender.address}
                        {sender.pin ? `${sender.address ? ', ' : ''}PIN: ${sender.pin}` : ''}
                      </p>
                      {sender.phone && (
                        <p className="mt-0.5 text-[10px] font-semibold text-slate-800">
                          Mob: {sender.phone}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 2. THEN: TO ADDRESS */}
                  <div className="flex flex-1 flex-col justify-between px-3.5 py-2.5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="print-shaded inline-block rounded bg-blue-950 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                          TO,
                        </span>
                        {!showSender && showMetaBadge && (
                          <span className="font-mono text-[10px] font-semibold text-slate-600">
                            #{idx + 1} · {item.effective_affiliation_no}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 pl-2">
                        {showSalutation && (
                          <p className="text-[11px] font-medium text-slate-700">
                            The Principal / Head,
                          </p>
                        )}
                        <h3 className="text-sm font-bold leading-snug text-slate-950">
                          {item.effective_name}
                        </h3>

                        <p
                          className={`mt-1 whitespace-pre-line text-slate-800 ${labelFontClass}`}
                        >
                          {item.effective_address || '(Address pending)'}
                        </p>

                        {(item.effective_district || item.effective_state_region) && (
                          <p className="mt-1 text-xs font-semibold text-slate-900">
                            {[item.effective_district, item.effective_state_region]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-1.5 pl-2">
                      <p className="text-xs font-bold text-slate-900">
                        Mob:{' '}
                        {[item.effective_phone_primary, item.effective_phone_secondary]
                          .filter(Boolean)
                          .join(' / ') || 'N/A'}
                      </p>
                      {item.effective_pin_code && (
                        <span className="print-shaded rounded border border-blue-950/30 bg-sky-50 px-1.5 py-0.5 font-mono text-xs font-extrabold text-blue-950">
                          PIN: {item.effective_pin_code}
                        </span>
                      )}
                      {!item.effective_pin_code && !hasPinInAddress && (
                        <span className="text-[10px] text-slate-400">PIN: —</span>
                      )}
                    </div>

                    {item.notes && (
                      <p className="mt-1 pl-2 text-[10px] font-medium text-blue-900">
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
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b-2 border-blue-950 pb-3">
              <div>
                <h1 className="text-lg font-bold uppercase tracking-wide text-blue-950">
                  {dispatchTitle}
                </h1>
                <p className="text-xs text-slate-600">
                  Albirr Schools Directory · Total Recipients: {selections.length}
                </p>
                {showSender && (
                  <p className="mt-1 text-[11px] text-slate-700">
                    <span className="font-bold text-blue-950">FROM:</span>{' '}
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

            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="print-shaded bg-sky-50 text-[11px] font-bold uppercase text-blue-950">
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
                    <td className="border border-slate-300 px-2 py-2 text-center font-semibold">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2">
                      <p className="font-bold text-slate-900">{item.effective_name}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-600">
                        {item.effective_affiliation_no} · {item.effective_affiliation_type}
                      </p>
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 whitespace-pre-line text-slate-800">
                      {item.effective_address || '—'}
                      {item.notes ? `\n[Note: ${item.notes}]` : ''}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2">
                      <p className="font-semibold text-slate-800">
                        {item.effective_district || '—'}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {item.effective_state_region}
                      </p>
                      {item.effective_pin_code && (
                        <p className="mt-0.5 font-mono text-[11px] font-semibold text-blue-950">
                          PIN: {item.effective_pin_code}
                        </p>
                      )}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 font-mono text-[11px]">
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
