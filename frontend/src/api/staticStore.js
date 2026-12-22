import ExcelJS from 'exceljs';
import seedSchools from '../data/schoolsSeed.json';

const SCHOOLS_KEY = 'albirr_static_schools_v1';
const MANUAL_ADDRESSES_KEY = 'albirr_static_manual_addresses_v1';
const SELECTIONS_KEY = 'albirr_static_selections_v1';
const SHIPMENTS_KEY = 'albirr_static_shipments_v1';

function extractPinCode(address = '') {
  const match = String(address).match(/(?<!\d)([1-8]\d{2})\s?(\d{3})(?!\d)/);
  return match ? `${match[1]}${match[2]}` : '';
}

function isAddressComplete(address = '') {
  return String(address).trim().length >= 6;
}

function loadSchools() {
  try {
    const raw = localStorage.getItem(SCHOOLS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to seed
  }
  const cloned = seedSchools.map((s) => ({ ...s }));
  saveSchools(cloned);
  return cloned;
}

function saveSchools(schools) {
  try {
    localStorage.setItem(SCHOOLS_KEY, JSON.stringify(schools));
  } catch {
    // ignore quota errors
  }
}

function loadRawSelections() {
  try {
    const raw = localStorage.getItem(SELECTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveRawSelections(selections) {
  try {
    localStorage.setItem(SELECTIONS_KEY, JSON.stringify(selections));
  } catch {
    // ignore
  }
}

function loadShipments() {
  try {
    const raw = localStorage.getItem(SHIPMENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveShipments(shipments) {
  try {
    localStorage.setItem(SHIPMENTS_KEY, JSON.stringify(shipments));
  } catch {
    // ignore
  }
}

function loadManualAddresses() {
  try {
    const raw = localStorage.getItem(MANUAL_ADDRESSES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveManualAddresses(items) {
  try {
    localStorage.setItem(MANUAL_ADDRESSES_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function upsertManualAddressRecord(payload) {
  const list = loadManualAddresses();
  const cleanName = (payload.custom_name || payload.name || '').trim() || 'Recipient';
  const cleanAddress = (payload.custom_address || payload.address || '').trim();
  const cleanDistrict = (payload.custom_district || payload.district || '').trim().toUpperCase();
  const cleanState = (payload.custom_state_region || payload.state_region || '').trim() || 'Kerala';
  const cleanPin =
    (payload.custom_pin_code || payload.pin_code || '').trim() ||
    (cleanAddress ? extractPinCode(cleanAddress) : '');
  const cleanP1 = (payload.custom_phone_primary || payload.phone_primary || '').trim();
  const cleanP2 = (payload.custom_phone_secondary || payload.phone_secondary || '').trim();
  const cleanNotes = (payload.notes || '').trim();
  const now = new Date().toISOString();

  const existingIdx = list.findIndex(
    (m) =>
      m.name.trim().toLowerCase() === cleanName.toLowerCase() &&
      (m.address || '').trim().toLowerCase() === cleanAddress.toLowerCase()
  );

  if (existingIdx !== -1) {
    const prev = list[existingIdx];
    const updated = {
      ...prev,
      district: cleanDistrict || prev.district,
      state_region: cleanState || prev.state_region,
      pin_code: cleanPin || prev.pin_code,
      phone_primary: cleanP1 || prev.phone_primary,
      phone_secondary: cleanP2 || prev.phone_secondary,
      notes: cleanNotes || prev.notes,
      updated_at: now,
    };
    list[existingIdx] = updated;
    saveManualAddresses(list);
    return updated;
  }

  const nextId = list.reduce((m, item) => Math.max(m, item.id), 0) + 1;
  const created = {
    id: nextId,
    name: cleanName,
    address: cleanAddress,
    district: cleanDistrict,
    state_region: cleanState,
    pin_code: cleanPin,
    phone_primary: cleanP1,
    phone_secondary: cleanP2,
    notes: cleanNotes,
    created_at: now,
    updated_at: now,
  };
  list.unshift(created);
  saveManualAddresses(list);
  return created;
}

function hydrateSelections(rawSelections, schools, manualAddresses = loadManualAddresses()) {
  const byId = new Map(schools.map((s) => [s.id, s]));
  const byManualId = new Map(manualAddresses.map((m) => [m.id, m]));
  return rawSelections
    .map((sel) => {
      const school = sel.school_id ? byId.get(sel.school_id) || null : null;
      if (sel.school_id && !school) return null;
      const manual = sel.manual_address_id ? byManualId.get(sel.manual_address_id) || null : null;
      const isManual = Boolean(sel.is_manual || !school);
      const fallback = school || manual;
      return {
        ...sel,
        manual_address_id: sel.manual_address_id || null,
        is_manual: isManual,
        school,
        effective_name: (sel.custom_name || '').trim() || fallback?.name || '',
        effective_address: (sel.custom_address || '').trim() || fallback?.address || '',
        effective_district: (sel.custom_district || '').trim() || fallback?.district || '',
        effective_state_region:
          (sel.custom_state_region || '').trim() || fallback?.state_region || '',
        effective_pin_code: (sel.custom_pin_code || '').trim() || fallback?.pin_code || '',
        effective_phone_primary:
          (sel.custom_phone_primary || '').trim() || fallback?.phone_primary || '',
        effective_phone_secondary:
          (sel.custom_phone_secondary || '').trim() || fallback?.phone_secondary || '',
        effective_affiliation_no: isManual ? 'MANUAL' : school?.affiliation_no || '',
        effective_affiliation_type: isManual
          ? 'Manual Entry'
          : school?.affiliation_type || '',
      };
    })
    .filter(Boolean);
}

function parseCsvLine(line) {
  const cells = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

async function parseSpreadsheetFile(file) {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
    let headerIdx = 0;
    for (let i = 0; i < Math.min(15, lines.length); i += 1) {
      if (
        (lines[i].includes('School Name') ||
          lines[i].includes('Affiliation') ||
          lines[i].includes('District')) &&
        lines[i].includes(',')
      ) {
        headerIdx = i;
        break;
      }
    }
    const headers = parseCsvLine(lines[headerIdx] || '');
    return lines.slice(headerIdx + 1).map((line) => {
      const vals = parseCsvLine(line);
      const row = {};
      headers.forEach((h, idx) => {
        if (h) row[h] = vals[idx] || '';
      });
      return row;
    });
  }

  if (lower.endsWith('.xlsx')) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const allRows = [];
    ws.eachRow((row) => {
      allRows.push(row.values.slice(1).map((v) => (v == null ? '' : String(v).trim())));
    });
    if (!allRows.length) return [];
    let headerIdx = 0;
    for (let i = 0; i < Math.min(15, allRows.length); i += 1) {
      const joined = allRows[i].join(' ');
      if (
        joined.includes('School Name') ||
        joined.includes('Affiliation') ||
        joined.includes('District')
      ) {
        headerIdx = i;
        break;
      }
    }
    const headers = allRows[headerIdx];
    return allRows
      .slice(headerIdx + 1)
      .filter((r) => r.some((c) => c !== ''))
      .map((r) => {
        const obj = {};
        headers.forEach((h, idx) => {
          if (h) obj[h] = r[idx] || '';
        });
        return obj;
      });
  }

  throw new Error('Unsupported file format. Please upload a .csv or .xlsx file.');
}

function pickField(row, ...names) {
  const map = {};
  Object.entries(row).forEach(([k, v]) => {
    map[k.trim().toLowerCase()] = String(v ?? '').trim();
  });
  for (const n of names) {
    const val = map[n.toLowerCase()];
    if (val) return val;
  }
  return '';
}

export const staticApi = {
  async getDashboard() {
    const schools = loadSchools();
    const selections = hydrateSelections(loadRawSelections(), schools);
    const selectedIds = new Set(
      selections.filter((s) => s.school).map((s) => s.school.id)
    );

    const active = schools.filter((s) => s.status === 'Active');
    const inactiveCount = schools.filter((s) => s.status === 'Inactive').length;
    const testCount = schools.filter((s) => s.status === 'Test').length;
    const incompleteCount = active.filter((s) => !isAddressComplete(s.address)).length;

    const typeMap = new Map();
    const distMap = new Map();
    const regMap = new Map();

    active.forEach((s) => {
      typeMap.set(s.affiliation_type, (typeMap.get(s.affiliation_type) || 0) + 1);
      const dk = `${s.district}|||${s.state_region}`;
      distMap.set(dk, (distMap.get(dk) || 0) + 1);
      regMap.set(s.state_region, (regMap.get(s.state_region) || 0) + 1);
    });

    const by_type = [...typeMap.entries()]
      .map(([affiliation_type, count]) => ({ affiliation_type, count }))
      .sort((a, b) => b.count - a.count || a.affiliation_type.localeCompare(b.affiliation_type));

    const by_district = [...distMap.entries()]
      .map(([key, count]) => {
        const [district, state_region] = key.split('|||');
        return { district, state_region, count };
      })
      .sort((a, b) => b.count - a.count || a.district.localeCompare(b.district));

    const by_region = [...regMap.entries()]
      .map(([state_region, count]) => ({ state_region, count }))
      .sort((a, b) => b.count - a.count || a.state_region.localeCompare(b.state_region));

    const manualAddresses = loadManualAddresses();
    const nonTest = schools.filter((s) => s.status !== 'Test');
    const filters = {
      districts: [...new Set(nonTest.map((s) => s.district).filter(Boolean))].sort(),
      states: [...new Set(nonTest.map((s) => s.state_region).filter(Boolean))].sort(),
      affiliation_types: [
        ...new Set(nonTest.map((s) => s.affiliation_type).filter(Boolean)),
      ].sort(),
      manual_districts: [
        ...new Set(manualAddresses.map((m) => m.district).filter(Boolean)),
      ].sort(),
    };

    const recent_schools = [...active]
      .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '') || b.id - a.id)
      .slice(0, 8)
      .map((s) => ({
        ...s,
        is_address_complete: isAddressComplete(s.address),
        is_selected: selectedIds.has(s.id),
      }));

    return {
      totals: {
        active_schools: active.length,
        inactive_schools: inactiveCount,
        test_schools: testCount,
        incomplete_addresses: incompleteCount,
        selected_for_courier: selections.length,
        manual_addresses: manualAddresses.length,
        districts_covered: new Set(active.map((s) => s.district)).size,
        regions_covered: new Set(active.map((s) => s.state_region)).size,
      },
      by_type,
      by_district,
      by_region,
      recent_schools,
      filters,
    };
  },

  async getSchools(params = {}) {
    const schools = loadSchools();
    const selections = loadRawSelections();
    const selectedIds = new Set(selections.map((s) => s.school_id).filter(Boolean));

    const statusFilter = String(params.status || 'Active').trim().toLowerCase();
    const q = String(params.q || '').trim().toLowerCase();
    const district = String(params.district || '').trim().toLowerCase();
    const stateRegion = String(params.state_region || '').trim().toLowerCase();
    const affiliationType = String(params.affiliation_type || '').trim().toLowerCase();
    const addressStatus = String(params.address_status || '').trim().toLowerCase();

    return schools
      .filter((s) => {
        if (statusFilter && statusFilter !== 'all' && s.status.toLowerCase() !== statusFilter) {
          return false;
        }
        if (district && district !== 'all' && s.district.toLowerCase() !== district) {
          return false;
        }
        if (
          stateRegion &&
          stateRegion !== 'all' &&
          s.state_region.toLowerCase() !== stateRegion
        ) {
          return false;
        }
        if (
          affiliationType &&
          affiliationType !== 'all' &&
          s.affiliation_type.toLowerCase() !== affiliationType
        ) {
          return false;
        }
        if (addressStatus === 'incomplete' && isAddressComplete(s.address)) return false;
        if (addressStatus === 'complete' && !isAddressComplete(s.address)) return false;
        if (q) {
          const hay = [
            s.name,
            s.excel_name,
            s.affiliation_no,
            s.district,
            s.state_region,
            s.address,
            s.pin_code,
            s.phone_primary,
            s.phone_secondary,
            s.phone_old,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.district.localeCompare(b.district) || a.name.localeCompare(b.name))
      .map((s) => ({
        ...s,
        is_address_complete: isAddressComplete(s.address),
        is_selected: selectedIds.has(s.id),
      }));
  },

  async getMatchingSchoolIds(params = {}) {
    const list = await staticApi.getSchools(params);
    return { ids: list.map((s) => s.id), count: list.length };
  },

  async createSchool(payload) {
    const schools = loadSchools();
    const nextId = schools.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    const now = new Date().toISOString();
    const newSchool = {
      id: nextId,
      affiliation_no: payload.affiliation_no,
      name: payload.name,
      excel_name: payload.excel_name || payload.name,
      affiliation_type: payload.affiliation_type || 'Pre-Primary',
      district: (payload.district || '').toUpperCase(),
      state_region: payload.state_region || 'Kerala',
      place: payload.place || '',
      post_office: payload.post_office || '',
      pin_code: payload.pin_code || extractPinCode(payload.address),
      address: payload.address || '',
      phone_primary: payload.phone_primary || '',
      phone_secondary: payload.phone_secondary || '',
      phone_old: payload.phone_old || '',
      email: payload.email || '',
      status: payload.status || 'Active',
      diary_section: '',
      verification_note: 'Added locally',
      created_at: now,
      updated_at: now,
    };
    schools.push(newSchool);
    saveSchools(schools);
    return { ...newSchool, is_address_complete: isAddressComplete(newSchool.address) };
  },

  async updateSchool(id, payload) {
    const schools = loadSchools();
    const idx = schools.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('School not found');
    const updated = {
      ...schools[idx],
      ...payload,
      district: (payload.district ?? schools[idx].district).toUpperCase(),
      pin_code:
        payload.pin_code ||
        extractPinCode(payload.address ?? schools[idx].address) ||
        schools[idx].pin_code,
      updated_at: new Date().toISOString(),
    };
    schools[idx] = updated;
    saveSchools(schools);
    return { ...updated, is_address_complete: isAddressComplete(updated.address) };
  },

  async deleteSchool(id) {
    const schools = loadSchools().filter((s) => s.id !== id);
    saveSchools(schools);
    const selections = loadRawSelections().filter((s) => s.school_id !== id);
    saveRawSelections(selections);
    return null;
  },

  async getManualAddresses(params = {}) {
    const list = loadManualAddresses();
    const rawSelections = loadRawSelections();
    const selectedManualIds = new Set(
      rawSelections.map((s) => s.manual_address_id).filter(Boolean)
    );
    const q = String(params.q || '').trim().toLowerCase();
    const district = String(params.district || '').trim().toLowerCase();

    return list
      .filter((m) => {
        if (district && district !== 'all' && (m.district || '').toLowerCase() !== district) {
          return false;
        }
        if (q) {
          const hay = [
            m.name,
            m.address,
            m.district,
            m.state_region,
            m.pin_code,
            m.phone_primary,
            m.phone_secondary,
            m.notes,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '') || b.id - a.id)
      .map((m) => ({
        ...m,
        is_address_complete: isAddressComplete(m.address),
        is_selected: selectedManualIds.has(m.id),
      }));
  },

  async createManualAddress(payload) {
    const created = upsertManualAddressRecord(payload);
    return {
      ...created,
      is_address_complete: isAddressComplete(created.address),
      is_selected: false,
    };
  },

  async updateManualAddress(id, payload) {
    const list = loadManualAddresses();
    const idx = list.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('Manual address not found');
    const addr = payload.address ?? list[idx].address;
    const updated = {
      ...list[idx],
      ...payload,
      district: (payload.district ?? list[idx].district).toUpperCase(),
      state_region: (payload.state_region ?? list[idx].state_region) || 'Kerala',
      pin_code:
        (payload.pin_code ?? '').trim() ||
        extractPinCode(addr) ||
        list[idx].pin_code,
      updated_at: new Date().toISOString(),
    };
    list[idx] = updated;
    saveManualAddresses(list);
    return {
      ...updated,
      is_address_complete: isAddressComplete(updated.address),
    };
  },

  async deleteManualAddress(id) {
    const list = loadManualAddresses();
    const target = list.find((m) => m.id === id);
    saveManualAddresses(list.filter((m) => m.id !== id));

    const raw = loadRawSelections().map((sel) => {
      if (sel.manual_address_id !== id) return sel;
      return {
        ...sel,
        manual_address_id: null,
        custom_name: sel.custom_name || target?.name || '',
        custom_address: sel.custom_address || target?.address || '',
        custom_district: sel.custom_district || target?.district || '',
        custom_state_region: sel.custom_state_region || target?.state_region || '',
        custom_pin_code: sel.custom_pin_code || target?.pin_code || '',
        custom_phone_primary: sel.custom_phone_primary || target?.phone_primary || '',
        custom_phone_secondary: sel.custom_phone_secondary || target?.phone_secondary || '',
      };
    });
    saveRawSelections(raw);
    return null;
  },

  async getSelections() {
    const schools = loadSchools();
    const items = hydrateSelections(loadRawSelections(), schools);
    return { items, count: items.length };
  },

  async addSelections(schoolIds = [], manualAddressIds = []) {
    const schools = loadSchools();
    const manualAddresses = loadManualAddresses();
    const raw = loadRawSelections();
    const existingSchools = new Set(raw.map((s) => s.school_id).filter(Boolean));
    const existingManuals = new Set(raw.map((s) => s.manual_address_id).filter(Boolean));
    let nextId = raw.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    let maxOrder = raw.reduce((m, s) => Math.max(m, s.sort_order || 0), 0);
    let added = 0;

    (schoolIds || []).forEach((sid) => {
      if (!existingSchools.has(sid)) {
        raw.push({
          id: nextId++,
          school_id: sid,
          manual_address_id: null,
          is_manual: false,
          custom_name: '',
          custom_address: '',
          custom_district: '',
          custom_state_region: '',
          custom_pin_code: '',
          custom_phone_primary: '',
          custom_phone_secondary: '',
          notes: '',
          sort_order: ++maxOrder,
          added_at: new Date().toISOString(),
        });
        existingSchools.add(sid);
        added += 1;
      }
    });

    const manualById = new Map(manualAddresses.map((m) => [m.id, m]));
    (manualAddressIds || []).forEach((mid) => {
      const mObj = manualById.get(mid);
      if (mObj && !existingManuals.has(mid)) {
        raw.push({
          id: nextId++,
          school_id: null,
          manual_address_id: mid,
          is_manual: true,
          custom_name: '',
          custom_address: '',
          custom_district: '',
          custom_state_region: '',
          custom_pin_code: '',
          custom_phone_primary: '',
          custom_phone_secondary: '',
          notes: mObj.notes || '',
          sort_order: ++maxOrder,
          added_at: new Date().toISOString(),
        });
        existingManuals.add(mid);
        added += 1;
      }
    });

    saveRawSelections(raw);
    const items = hydrateSelections(raw, schools, manualAddresses);
    return { items, count: items.length, added };
  },

  async addManualSelection(payload) {
    const schools = loadSchools();
    const savedManual = upsertManualAddressRecord(payload);
    const raw = loadRawSelections();
    const existingIdx = raw.findIndex((s) => s.manual_address_id === savedManual.id);
    if (existingIdx !== -1) {
      if (payload.notes) {
        raw[existingIdx].notes = payload.notes.trim();
        saveRawSelections(raw);
      }
      return hydrateSelections([raw[existingIdx]], schools)[0];
    }

    const nextId = raw.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    const maxOrder = raw.reduce((m, s) => Math.max(m, s.sort_order || 0), 0);
    const entry = {
      id: nextId,
      school_id: null,
      manual_address_id: savedManual.id,
      is_manual: true,
      custom_name: savedManual.name,
      custom_address: savedManual.address,
      custom_district: savedManual.district,
      custom_state_region: savedManual.state_region,
      custom_pin_code: savedManual.pin_code,
      custom_phone_primary: savedManual.phone_primary,
      custom_phone_secondary: savedManual.phone_secondary,
      notes: (payload.notes || '').trim(),
      sort_order: maxOrder + 1,
      added_at: new Date().toISOString(),
    };
    raw.push(entry);
    saveRawSelections(raw);
    return hydrateSelections([entry], schools)[0];
  },

  async removeSelections(schoolIds = [], manualAddressIds = []) {
    const schools = loadSchools();
    const schoolSet = new Set(schoolIds || []);
    const manualSet = new Set(manualAddressIds || []);
    const raw = loadRawSelections();
    const filtered = raw.filter(
      (s) => !schoolSet.has(s.school_id) && !manualSet.has(s.manual_address_id)
    );
    saveRawSelections(filtered);
    const items = hydrateSelections(filtered, schools);
    return { items, count: items.length, removed: raw.length - filtered.length };
  },

  async clearSelections() {
    saveRawSelections([]);
    return { items: [], count: 0 };
  },

  async updateSelection(id, payload) {
    const schools = loadSchools();
    const raw = loadRawSelections();
    const idx = raw.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Selection item not found');

    const updated = { ...raw[idx], ...payload };
    delete updated.save_to_master;

    if (payload.save_to_master && updated.school_id) {
      const sIdx = schools.findIndex((s) => s.id === updated.school_id);
      if (sIdx !== -1) {
        const master = { ...schools[sIdx] };
        if (updated.custom_name?.trim()) master.name = updated.custom_name.trim();
        if (updated.custom_address?.trim()) master.address = updated.custom_address.trim();
        if (updated.custom_district?.trim())
          master.district = updated.custom_district.trim().toUpperCase();
        if (updated.custom_state_region?.trim())
          master.state_region = updated.custom_state_region.trim();
        if (updated.custom_pin_code?.trim()) master.pin_code = updated.custom_pin_code.trim();
        if (updated.custom_phone_primary?.trim())
          master.phone_primary = updated.custom_phone_primary.trim();
        if (updated.custom_phone_secondary?.trim())
          master.phone_secondary = updated.custom_phone_secondary.trim();
        master.updated_at = new Date().toISOString();
        schools[sIdx] = master;
        saveSchools(schools);
        updated.custom_name = '';
        updated.custom_address = '';
        updated.custom_district = '';
        updated.custom_state_region = '';
        updated.custom_pin_code = '';
        updated.custom_phone_primary = '';
        updated.custom_phone_secondary = '';
      }
    } else if (payload.save_to_master && updated.is_manual) {
      const manuals = loadManualAddresses();
      const mIdx = updated.manual_address_id
        ? manuals.findIndex((m) => m.id === updated.manual_address_id)
        : -1;
      if (mIdx !== -1) {
        const master = { ...manuals[mIdx] };
        if (updated.custom_name?.trim()) master.name = updated.custom_name.trim();
        if (updated.custom_address?.trim()) master.address = updated.custom_address.trim();
        if (updated.custom_district?.trim())
          master.district = updated.custom_district.trim().toUpperCase();
        if (updated.custom_state_region?.trim())
          master.state_region = updated.custom_state_region.trim();
        if (updated.custom_pin_code?.trim()) master.pin_code = updated.custom_pin_code.trim();
        if (updated.custom_phone_primary?.trim())
          master.phone_primary = updated.custom_phone_primary.trim();
        if (updated.custom_phone_secondary?.trim())
          master.phone_secondary = updated.custom_phone_secondary.trim();
        master.notes = (updated.notes || '').trim();
        master.updated_at = new Date().toISOString();
        manuals[mIdx] = master;
        saveManualAddresses(manuals);
      } else {
        const saved = upsertManualAddressRecord({
          name: updated.custom_name,
          address: updated.custom_address,
          district: updated.custom_district,
          state_region: updated.custom_state_region,
          pin_code: updated.custom_pin_code,
          phone_primary: updated.custom_phone_primary,
          phone_secondary: updated.custom_phone_secondary,
          notes: updated.notes,
        });
        updated.manual_address_id = saved.id;
      }
      updated.custom_name = '';
      updated.custom_address = '';
      updated.custom_district = '';
      updated.custom_state_region = '';
      updated.custom_pin_code = '';
      updated.custom_phone_primary = '';
      updated.custom_phone_secondary = '';
    }

    raw[idx] = updated;
    saveRawSelections(raw);
    return hydrateSelections([updated], schools)[0];
  },

  async deleteSelectionItem(id) {
    const raw = loadRawSelections().filter((s) => s.id !== id);
    saveRawSelections(raw);
    return null;
  },

  async importFile(file, dryRun = false) {
    const rows = await parseSpreadsheetFile(file);
    const schools = loadSchools();
    let created = 0;
    let updated = 0;
    let skipped = 0;
    const preview = [];
    let nextId = schools.reduce((m, s) => Math.max(m, s.id), 0) + 1;

    rows.forEach((raw, idx) => {
      const excelName = pickField(raw, 'School Name (Excel)', 'excel_name', 'School Name', 'name');
      const diaryName = pickField(raw, 'School Name (2027 Diary PDF)', 'diary_name', 'name');
      const name = diaryName || excelName;
      if (!name) {
        skipped += 1;
        return;
      }

      const affNo =
        pickField(raw, 'Affiliation No', 'affiliation_no', 'School ID') ||
        `IMPORT-${idx + 1}`;
      const affType =
        pickField(raw, 'Affiliation Type', 'Category / Section', 'School Type', 'affiliation_type') ||
        'Pre-Primary';
      const address = pickField(raw, 'Address', 'Full Address', 'address').replace(/\\r\\n/g, '\n');
      const pinCode = pickField(raw, 'PIN Code', 'Pin Code', 'pin_code') || extractPinCode(address);
      const district = pickField(raw, 'District', 'District / Zone', 'district').toUpperCase();
      const stateRegion = pickField(raw, 'State', 'State / Region', 'state_region') || 'Kerala';
      const phonePrimary = pickField(raw, 'New Phone 1 (Primary)', 'phone_primary', 'Primary Phone');
      const phoneSecondary = pickField(raw, 'New Phone 2 (Secondary)', 'phone_secondary', 'Secondary Phone');
      const status = pickField(raw, 'Status', 'status') || 'Active';

      const existingIdx = schools.findIndex(
        (s) => s.affiliation_no === affNo && s.affiliation_type === affType
      );

      const record = {
        affiliation_no: affNo,
        name,
        excel_name: excelName || name,
        affiliation_type: affType,
        district,
        state_region: stateRegion,
        pin_code: pinCode,
        address,
        phone_primary: phonePrimary,
        phone_secondary: phoneSecondary,
        status,
        updated_at: new Date().toISOString(),
      };

      if (preview.length < 15) preview.push(record);

      if (existingIdx !== -1) {
        updated += 1;
        if (!dryRun) schools[existingIdx] = { ...schools[existingIdx], ...record };
      } else {
        created += 1;
        if (!dryRun) {
          schools.push({
            id: nextId++,
            place: '',
            post_office: '',
            phone_old: '',
            email: '',
            diary_section: '',
            verification_note: 'Imported',
            created_at: new Date().toISOString(),
            ...record,
          });
        }
      }
    });

    if (!dryRun) saveSchools(schools);
    return {
      total_rows: rows.length,
      created,
      updated,
      skipped,
      errors: [],
      preview,
      dry_run: dryRun,
    };
  },

  async getShipments(params = {}) {
    const shipments = loadShipments();
    const q = String(params.q || '').trim().toLowerCase();
    const statusFilter = String(params.dispatch_status || '').trim().toLowerCase();
    const partnerFilter = String(params.courier_partner || '').trim().toLowerCase();

    return shipments
      .filter((item) => {
        if (
          statusFilter &&
          statusFilter !== 'all' &&
          (item.dispatch_status || '').toLowerCase() !== statusFilter
        ) {
          return false;
        }
        if (
          partnerFilter &&
          partnerFilter !== 'all' &&
          (item.courier_partner || '').toLowerCase() !== partnerFilter
        ) {
          return false;
        }
        if (q) {
          const hay = [
            item.recipient_name,
            item.tracking_number,
            item.affiliation_no,
            item.district,
            item.courier_partner,
            item.package_contents,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.sent_date || '').localeCompare(a.sent_date || '') || b.id - a.id);
  },

  async createShipment(payload) {
    const shipments = loadShipments();
    const nextId = shipments.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    const now = new Date().toISOString();
    const entry = {
      id: nextId,
      school: payload.school || null,
      recipient_name: payload.recipient_name || '',
      affiliation_no: payload.affiliation_no || '',
      district: payload.district || '',
      state_region: payload.state_region || '',
      phone: payload.phone || '',
      courier_partner: payload.courier_partner || 'India Post',
      tracking_number: payload.tracking_number || '',
      dispatch_status: payload.dispatch_status || 'Dispatched',
      sent_date: payload.sent_date || now.slice(0, 10),
      package_contents: payload.package_contents || '',
      notes: payload.notes || '',
      created_at: now,
      updated_at: now,
    };
    shipments.unshift(entry);
    saveShipments(shipments);
    return entry;
  },

  async updateShipment(id, payload) {
    const shipments = loadShipments();
    const idx = shipments.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Shipment not found');
    shipments[idx] = {
      ...shipments[idx],
      ...payload,
      updated_at: new Date().toISOString(),
    };
    saveShipments(shipments);
    return shipments[idx];
  },

  async deleteShipment(id) {
    const filtered = loadShipments().filter((s) => s.id !== id);
    saveShipments(filtered);
    return null;
  },

  async logBatchShipments(payload) {
    const schools = loadSchools();
    const selections = hydrateSelections(loadRawSelections(), schools);
    if (!selections.length) {
      throw new Error('No selected addresses to log.');
    }
    const shipments = loadShipments();
    let nextId = shipments.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    const now = new Date().toISOString();
    const sentDate = payload.sent_date || now.slice(0, 10);
    const defaultPartner = payload.courier_partner || 'India Post / Speed Post';
    const defaultStatus = payload.dispatch_status || 'Dispatched';
    const defaultContents = (payload.package_contents || '').trim();
    const defaultTracking = (payload.tracking_number || '').trim();

    const overrides = new Map();
    if (Array.isArray(payload.items)) {
      payload.items.forEach((ov) => {
        if (ov && ov.selection_id != null) {
          overrides.set(ov.selection_id, ov);
        }
      });
    }

    const created = selections.map((sel) => {
      const ov = overrides.get(sel.id) || {};
      return {
        id: nextId++,
        school: sel.school ? sel.school.id : null,
        recipient_name: sel.effective_name || 'Recipient',
        affiliation_no: sel.effective_affiliation_no || '',
        district: sel.effective_district || '',
        state_region: sel.effective_state_region || '',
        phone: [sel.effective_phone_primary, sel.effective_phone_secondary]
          .filter(Boolean)
          .join(' / '),
        courier_partner: (ov.courier_partner || defaultPartner).trim(),
        tracking_number:
          ov.tracking_number !== undefined
            ? String(ov.tracking_number).trim()
            : selections.length === 1
            ? defaultTracking
            : '',
        dispatch_status: (ov.dispatch_status || defaultStatus).trim(),
        sent_date: sentDate,
        package_contents:
          ov.package_contents !== undefined
            ? String(ov.package_contents).trim()
            : defaultContents,
        notes: ov.notes !== undefined ? String(ov.notes).trim() : sel.notes || '',
        created_at: now,
        updated_at: now,
      };
    });

    saveShipments([...created, ...shipments]);
    return { created: created.length };
  },
};
