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

// Simulated five-valve process flow controls
let selectedValveId = 1;
let valveStates = [];

function renderValveSidebar(valve) {
  if (!valve) return;
  $('selected-valve-name').textContent = valve.name;
  $('selected-valve-tag').textContent = `V-${String(valve.id).padStart(2, '0')}`;
  $('selected-valve-state').textContent = valve.open ? 'OPEN' : 'CLOSED';
  $('selected-valve-state').className = `valve-state ${valve.open ? 'open-text' : 'closed-text'}`;
  $('valve-opening-value').textContent = `${valve.openingPercentage}%`;
  $('valve-opening-bar').style.width = `${valve.openingPercentage}%`;
  $('valve-pressure').textContent = number(valve.pressureBar, 2);
  $('valve-flow').textContent = number(valve.flowRateLpm);
  $('valve-open').disabled = valve.open;
  $('valve-close').disabled = !valve.open;
  document.querySelectorAll('.diagram-valve').forEach((button) => {
    const active = Number(button.dataset.valve) === valve.id;
    button.classList.toggle('selected', active);
  });
}

function renderValves(valves) {
  valveStates = valves || [];
  document.querySelectorAll('.diagram-valve').forEach((button) => {
    const id = Number(button.dataset.valve);
    const valve = valveStates.find((item) => item.id === id);
    if (!valve) return;
    button.classList.toggle('open', valve.open);
    button.classList.toggle('closed', !valve.open);
    button.querySelector('small').textContent = `V-${String(id).padStart(2, '0')} · ${valve.open ? 'OPEN' : 'CLOSED'}`;
  });
  renderValveSidebar(valveStates.find((item) => item.id === selectedValveId) || valveStates[0]);
}

async function loadValves() {
  const response = await fetch('/api/valves');
  if (!response.ok) throw new Error('Could not load valve states.');
  renderValves(await response.json());
}

document.querySelectorAll('.diagram-valve').forEach((button) => {
  button.addEventListener('click', () => {
    selectedValveId = Number(button.dataset.valve);
    renderValveSidebar(valveStates.find((item) => item.id === selectedValveId));
  });
});

async function commandValve(action) {
  const button = action === 'open' ? $('valve-open') : $('valve-close');
  button.disabled = true;
  try {
    const response = await fetch(`/api/valves/${selectedValveId}/${action}`, { method: 'POST' });
    if (!response.ok) throw new Error('Valve command was rejected.');
    const updated = await response.json();
    valveStates = valveStates.map((item) => item.id === updated.id ? updated : item);
    renderValves(valveStates);
  } catch (error) {
    console.error('Valve control failed:', error);
    alert('Could not update the simulated valve. Please try again.');
  } finally {
    const selected = valveStates.find((item) => item.id === selectedValveId);
    if (selected) renderValveSidebar(selected);
  }
}

$('valve-open').addEventListener('click', () => commandValve('open'));
$('valve-close').addEventListener('click', () => commandValve('close'));
loadValves().catch((error) => console.error('Valve initialization failed:', error));
