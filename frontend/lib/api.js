const BASE = '/api/tasks';

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const getTodayTasks = ()       => request(`${BASE}/today`);
export const getHistory    = ()       => request(`${BASE}/history`);
export const getHeatmap    = ()       => request(`${BASE}/heatmap`);
export const getStats      = ()       => request(`${BASE}/stats`);

export const createTask = (data) =>
  request(BASE, { method: 'POST', body: JSON.stringify(data) });

export const updateTask = (id, data) =>
  request(`${BASE}/${id}`, { method: 'PATCH', body: JSON.stringify(data) });

export const deleteTask = (id) =>
  request(`${BASE}/${id}`, { method: 'DELETE' });
