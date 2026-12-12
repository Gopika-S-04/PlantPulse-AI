const $ = (id) => document.getElementById(id);
const number = (value, digits = 1) => Number(value).toFixed(digits);

function setMeter(id, value, max) {
  $(id).style.width = `${Math.max(0, Math.min(100, (Number(value) / max) * 100))}%`;
}

function statusClass(status) {
  return String(status || 'RUNNING').toLowerCase();
}

function renderDashboard(data) {
  const reading = data.latest;
  if (!reading) return;
  $('temperature').textContent = number(reading.temperature);
  $('pressure').textContent = number(reading.pressure, 2);
  $('flow-rate').textContent = number(reading.flowRate);
  $('total-readings').textContent = data.totalReadings ?? 0;
  const status = data.status || reading.status || 'RUNNING';
  $('machine-status').textContent = status;
  $('machine-status').className = `status ${statusClass(status)}`;
  setMeter('temperature-meter', reading.temperature, 120);
  setMeter('pressure-meter', reading.pressure, 10);
  setMeter('flow-meter', reading.flowRate, 200);
  const alerts = data.alerts || [];
  $('alert-count').textContent = `${alerts.length} ${alerts.length === 1 ? 'alert' : 'alerts'}`;
  $('alerts').replaceChildren();
  alerts.forEach((message) => {
    const li = document.createElement('li');
    li.textContent = message;
    if (status === 'CRITICAL') li.className = 'alert-critical';
    else if (status === 'WARNING') li.className = 'alert-warning';
    $('alerts').appendChild(li);
  });
  $('simulation-toggle').textContent = data.simulationEnabled ? 'Pause simulation' : 'Resume simulation';
  $('last-updated').textContent = `Updated ${new Date().toLocaleTimeString()}`;
}

function renderHistory(rows) {
  const body = $('history');
  body.replaceChildren();
  if (!rows || rows.length === 0) {
    const row = body.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
    cell.className = 'muted';
    cell.textContent = 'No readings yet.';
    return;
  }
  rows.forEach((reading) => {
    const row = body.insertRow();
    const time = reading.recordedAt ? new Date(reading.recordedAt).toLocaleTimeString() : '—';
    [time, `${number(reading.temperature)} °C`, `${number(reading.pressure, 2)} bar`, `${number(reading.flowRate)} L/min`].forEach((value) => {
      row.insertCell().textContent = value;
    });
    const statusCell = row.insertCell();
    statusCell.textContent = reading.status;
    statusCell.className = `tag-${statusClass(reading.status)}`;
  });
}

async function refresh() {
  try {
    const [dashboardResponse, historyResponse] = await Promise.all([
      fetch('/api/dashboard', { headers: { Accept: 'application/json' } }),
      fetch('/api/history', { headers: { Accept: 'application/json' } })
    ]);
    if (!dashboardResponse.ok || !historyResponse.ok) throw new Error('Server returned an error.');
    renderDashboard(await dashboardResponse.json());
    renderHistory(await historyResponse.json());
  } catch (error) {
    $('last-updated').textContent = 'Connection error';
    $('machine-status').textContent = 'OFFLINE';
    $('machine-status').className = 'status critical';
    $('alerts').textContent = 'Unable to load dashboard data. Refresh the page or check the server logs.';
    console.error('PlantPulse refresh failed:', error);
  }
}

$('simulation-toggle').addEventListener('click', async () => {
  const button = $('simulation-toggle');
  button.disabled = true;
  try {
    const current = await fetch('/api/dashboard').then((response) => response.json());
    const response = await fetch('/api/simulation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !current.simulationEnabled })
    });
    if (!response.ok) throw new Error('Could not change simulation state.');
    await refresh();
  } catch (error) {
    console.error(error);
    alert('Could not update the simulator. Please try again.');
  } finally {
    button.disabled = false;
  }
});

refresh();
setInterval(refresh, 3000);
