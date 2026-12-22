import { staticApi } from './staticStore';

const IS_STATIC_MODE = import.meta.env.VITE_STATIC_MODE === 'true';
const RAW_API_ORIGIN = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = RAW_API_ORIGIN ? `${RAW_API_ORIGIN}/api` : '/api';

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || `Request failed (${response.status})`);
  }
  return data;
}

const serverApi = {
  getDashboard() {
    return request('/dashboard/');
  },

  getSchools(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        qs.set(key, String(value));
      }
    });
    const query = qs.toString();
    return request(`/schools/${query ? `?${query}` : ''}`);
  },

  getMatchingSchoolIds(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        qs.set(key, String(value));
      }
    });
    const query = qs.toString();
    return request(`/schools/matching-ids/${query ? `?${query}` : ''}`);
  },

  createSchool(payload) {
    return request('/schools/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateSchool(id, payload) {
    return request(`/schools/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteSchool(id) {
    return request(`/schools/${id}/`, {
      method: 'DELETE',
    });
  },

  getManualAddresses(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        qs.set(key, String(value));
      }
    });
    const query = qs.toString();
    return request(`/manual-addresses/${query ? `?${query}` : ''}`);
  },

  createManualAddress(payload) {
    return request('/manual-addresses/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateManualAddress(id, payload) {
    return request(`/manual-addresses/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteManualAddress(id) {
    return request(`/manual-addresses/${id}/`, {
      method: 'DELETE',
    });
  },

  getSelections() {
    return request('/selections/');
  },

  addSelections(schoolIds = [], manualAddressIds = []) {
    return request('/selections/', {
      method: 'POST',
      body: JSON.stringify({
        school_ids: schoolIds,
        manual_address_ids: manualAddressIds,
      }),
    });
  },

  addManualSelection(payload) {
    return request('/selections/manual/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  removeSelections(schoolIds = [], manualAddressIds = []) {
    return request('/selections/', {
      method: 'DELETE',
      body: JSON.stringify({
        school_ids: schoolIds,
        manual_address_ids: manualAddressIds,
      }),
    });
  },

  clearSelections() {
    return request('/selections/', {
      method: 'DELETE',
    });
  },

  updateSelection(id, payload) {
    return request(`/selections/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteSelectionItem(id) {
    return request(`/selections/${id}/`, {
      method: 'DELETE',
    });
  },

  importFile(file, dryRun = false) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('dry_run', dryRun ? 'true' : 'false');
    return request('/import/', {
      method: 'POST',
      body: formData,
    });
  },

  getShipments(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        qs.set(key, String(value));
      }
    });
    const query = qs.toString();
    return request(`/shipments/${query ? `?${query}` : ''}`);
  },

  createShipment(payload) {
    return request('/shipments/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateShipment(id, payload) {
    return request(`/shipments/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteShipment(id) {
    return request(`/shipments/${id}/`, {
      method: 'DELETE',
    });
  },

  logBatchShipments(payload) {
    return request('/shipments/log-batch/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const api = IS_STATIC_MODE ? staticApi : serverApi;
