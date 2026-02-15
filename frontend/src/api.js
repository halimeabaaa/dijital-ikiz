const API_BASE = '';

export async function fetchStatus() {
  const res = await fetch(`${API_BASE}/api/status`);
  if (!res.ok) throw new Error('Status failed');
  return res.json();
}

export async function triggerScenario(type, severity = 1, durationMinutes = 15) {
  const res = await fetch(`${API_BASE}/api/scenario`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, severity, duration_minutes: durationMinutes }),
  });
  if (!res.ok) throw new Error('Scenario failed');
  return res.json();
}

export async function clearScenario() {
  const res = await fetch(`${API_BASE}/api/scenario/clear`, { method: 'POST' });
  if (!res.ok) throw new Error('Clear failed');
  return res.json();
}
