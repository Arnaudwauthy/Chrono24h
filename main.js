let startAt = null;
let elapsed = 0;
let timerId = null;

let lastLapMs = 0;
let lapCount = 0;
let lapSumMs = 0;
let lapTimes = [];

const timeEl = document.getElementById("time");
const startPauseBtn = document.getElementById("startPause");
const lapBtn = document.getElementById("lap");
const lapsEl = document.getElementById("laps");
const resetBtn = document.getElementById("reset");

const avgLapEl = document.getElementById("avgLap");
const lapCountEl = document.getElementById("lapCount");

const lph10El = document.getElementById("lph10");
const proj24El = document.getElementById("proj24");
const target800El = document.getElementById("target800");
const target712El = document.getElementById("target712");

// Objectif total
const targetToursInput = document.getElementById("targetTours");
const set180Btn = document.getElementById("set180");
const set200Btn = document.getElementById("set200");
const timeLeftEl = document.getElementById("timeLeft");
const toursLeftEl = document.getElementById("toursLeft");
const requiredPaceEl = document.getElementById("requiredPace");

// NOUVEAU : avance/retard texte
const aheadBehindEl = document.getElementById("aheadBehind");

let targetTours = 180;

// boutons events
const eventFallBtn = document.getElementById("eventFall");
const eventCrashBtn = document.getElementById("eventCrash");
const eventFlatBtn = document.getElementById("eventFlat");

// chart rythme
const paceCanvas = document.getElementById("paceChart");
let paceChart = null;

// NOUVEAU : chart avance/retard
const gapCanvas = document.getElementById("gapChart");
let gapChart = null;

// --- Sauvegarde ---
const STORAGE_KEY = "chrono24h_state_v7";

// --- Réglages ---
const WINDOW_LAPS = 10;

// objectifs (rythme)
const TARGET_800_MS = 8 * 60 * 1000;            // 8:00
const TARGET_712_MS = (7 * 60 + 12) * 1000;     // 7:12

// objectif total (durée course 24h)
const RACE_DURATION_MS = 24 * 60 * 60 * 1000;

// anti double-clic lap
const MIN_LAP_GAP_MS = 500;
let lastLapClickAt = 0;

function saveState() {
  const state = {
    elapsed,
    isRunning: !!timerId,
    startAt: timerId ? startAt : null,
    lastLapMs,
    lapCount,
    lapSumMs,
    lapTimes,
    targetTours,
    timelineHtml: lapsEl.innerHTML,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return false;

  try {
    const state = JSON.parse(raw);

    elapsed = state.elapsed ?? 0;
    lastLapMs = state.lastLapMs ?? 0;
    lapCount = state.lapCount ?? 0;
    lapSumMs = state.lapSumMs ?? 0;
    lapTimes = Array.isArray(state.lapTimes) ? state.lapTimes : [];

    targetTours = Number(state.targetTours ?? 180);
    if (Number.isFinite(targetTours) && targetTours > 0) targetToursInput.value = String(targetTours);
    else { targetTours = 180; targetToursInput.value = "180"; }

    lapsEl.innerHTML = state.timelineHtml ?? "";

    lapCountEl.textContent = String(lapCount);
    avgLapEl.textContent = lapCount > 0 ? formatAvgLap(lapSumMs / lapCount) : "--:--";

    updateProjections();
    updateChart();
    updateGapChart();
    updateTargetPlan();

    if (state.isRunning && state.startAt) {
      elapsed += (Date.now() - state.startAt);
      start();
    } else {
      render();
      startPauseBtn.textContent = "Start";
      lapBtn.disabled = lapCount === 0 && elapsed === 0;
    }
    return true;
  } catch {
    return false;
  }
}

function format(ms) {
  const totalMs = Math.max(0, ms);
  const milli = String(totalMs % 1000).padStart(3, "0");
  const totalSec = Math.floor(totalMs / 1000);
  const s = String(totalSec % 60).padStart(2, "0");
  const totalMin = Math.floor(totalSec / 60);
  const m = String(totalMin % 60).padStart(2, "0");
  const h = String(Math.floor(totalMin / 60)).padStart(2, "0");
  return `${h}:${m}:${s}.${milli}`;
}

function formatLap(ms) {
  const totalMs = Math.max(0, ms);
  const milli = String(totalMs % 1000).padStart(3, "0");
  const totalSec = Math.floor(totalMs / 1000);
  const s = String(totalSec % 60).padStart(2, "0");
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  return `${m}:${s}.${milli}`;
}

function formatAvgLap(ms) {
  const totalSec = Math.round(ms / 1000);
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function formatHMS(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function currentMs() {
  const now = Date.now();
  return timerId ? elapsed + (now - startAt) : elapsed;
}

function render() {
  timeEl.textContent = format(currentMs());
  updateTargetPlan();

  if (timerId && Date.now() % 2000 < 40) saveState();
}

function start() {
  startAt = Date.now();
  timerId = setInterval(render, 33);
  startPauseBtn.textContent = "Pause";
  lapBtn.disabled = false;
  saveState();
}

function pause() {
  elapsed = currentMs();
  clearInterval(timerId);
  timerId = null;
  startPauseBtn.textContent = "Start";
  render();
  saveState();
}
function resetAll() {
  // stop timer
  if (timerId) clearInterval(timerId);
  timerId = null;
  startAt = null;
  elapsed = 0;

  // reset stats/tours
  lastLapMs = 0;
  lapCount = 0;
  lapSumMs = 0;
  lapTimes = [];

  // reset UI texte
  lapCountEl.textContent = "0";
  avgLapEl.textContent = "--:--";
  lph10El.textContent = "--";
  proj24El.textContent = "--";
  aheadBehindEl.textContent = "--";

  // reset timeline
  lapsEl.innerHTML = "";

  // reset chrono + boutons
  timeEl.textContent = "00:00:00.000";
  startPauseBtn.textContent = "Start";
  lapBtn.disabled = true;

  // reset objectifs (on garde targetTours tel quel)
  updateProjections();
  updateTargetPlan();
  updateChart();
  updateGapChart();

  // clear saved state
  localStorage.removeItem(STORAGE_KEY);
}

function lapClass(lapMs) {
  if (lapMs < 5000) return "lap-green";
  if (lapMs < 10000) return "lap-yellow";
  return "lap-red";
}

function updateProjections() {
  const lph800 = 3600000 / TARGET_800_MS;
  const tours24_800 = lph800 * 24;

  const lph712 = 3600000 / TARGET_712_MS;
  const tours24_712 = lph712 * 24;

  target800El.textContent = `${lph800.toFixed(2)} tours/h  •  ${Math.round(tours24_800)} tours/24h`;
  target712El.textContent = `${lph712.toFixed(2)} tours/h  •  ${Math.round(tours24_712)} tours/24h`;

  if (lapTimes.length === 0) {
    lph10El.textContent = "--";
    proj24El.textContent = "--";
    return;
  }

  const window = lapTimes.slice(-WINDOW_LAPS);
  const avgMs = window.reduce((a, b) => a + b, 0) / window.length;

  const lph = 3600000 / avgMs;
  const proj24 = lph * 24;

  lph10El.textContent = `${lph.toFixed(2)} tours/h`;
  proj24El.textContent = `${Math.round(proj24)} tours`;
}

/* --------- Objectif total + avance/retard --------- */
function updateTargetPlan() {
  const elapsedNow = currentMs();
  const remainingMs = Math.max(0, RACE_DURATION_MS - elapsedNow);

  timeLeftEl.textContent = formatHMS(remainingMs);

  const toursRemaining = Math.max(0, targetTours - lapCount);
  toursLeftEl.textContent = String(toursRemaining);

  if (toursRemaining === 0) requiredPaceEl.textContent = "Objectif atteint ✅";
  else if (remainingMs <= 0) requiredPaceEl.textContent = "Temps écoulé ⏱️";
  else {
    const hoursLeft = remainingMs / 3600000;
    const requiredLph = toursRemaining / hoursLeft;
    const requiredLapMs = remainingMs / toursRemaining;
    requiredPaceEl.textContent = `${requiredLph.toFixed(2)} tours/h  •  ${formatAvgLap(requiredLapMs)} / tour`;
  }

  // Avance/retard vs plan 8:00
  // planTime pour lapCount tours = lapCount * TARGET_800_MS
  // aheadMs = planTime - elapsedNow (positif = avance)
  const planMs = lapCount * TARGET_800_MS;
  const aheadMs = planMs - elapsedNow;

  // deltaTours : positif = avance (en tours)
  const expectedTours = elapsedNow / TARGET_800_MS;
  const deltaTours = lapCount - expectedTours;

  if (lapCount === 0 && elapsedNow === 0) {
    aheadBehindEl.textContent = "--";
  } else {
    const sign = deltaTours >= 0 ? "+" : "-";
    const absTours = Math.abs(deltaTours);
    const toursTxt = absTours >= 2 ? absTours.toFixed(1) : absTours.toFixed(2);

    const absMin = Math.abs(aheadMs) / 60000;
    const minTxt = absMin >= 10 ? absMin.toFixed(0) : absMin.toFixed(1);

    aheadBehindEl.textContent =
      `${sign}${toursTxt} tour(s)  •  ${aheadMs >= 0 ? "avance" : "retard"} ${minTxt} min`;
  }

  // update courbe (optionnel en live)
  updateGapChart();
}
/* ------------------------------------------------- */

/* --------- Chart.js : Rythme (10 derniers) --------- */
function msToMinutes(ms) { return ms / 60000; }

function makeTourLabels(n) {
  const start = Math.max(1, lapCount - n + 1);
  return Array.from({ length: n }, (_, i) => String(start + i));
}

function initPaceChart() {
  if (!paceCanvas || !window.Chart) return;

  paceChart = new Chart(paceCanvas, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        { label: "Temps tour (min)", data: [], tension: 0.25, pointRadius: 3 },
        { label: "Objectif 8:00", data: [], borderDash: [6, 6], pointRadius: 0 }
      ]
    },
    options: {
      responsive: true,
      animation: false,
      plugins: { legend: { display: true } },
      scales: {
        y: { title: { display: true, text: "Minutes" }, beginAtZero: false },
        x: { title: { display: true, text: "Tours" } }
      }
    }
  });
}

function updateChart() {
  if (!paceChart) initPaceChart();
  if (!paceChart) return;

  const windowLaps = lapTimes.slice(-WINDOW_LAPS);
  const yLap = windowLaps.map(msToMinutes);
  const yTarget = windowLaps.map(() => msToMinutes(TARGET_800_MS));

  paceChart.data.labels = makeTourLabels(windowLaps.length);
  paceChart.data.datasets[0].data = yLap;
  paceChart.data.datasets[1].data = yTarget;

  paceChart.update();
}
/* -------------------------------------------------- */

/* --------- Chart.js : Courbe avance/retard --------- */
function computeGapSeries() {
  // y = avance/retard en minutes (positif = avance, négatif = retard)
  const labels = [];
  const yGapMin = [];

  let cumMs = 0;
  for (let i = 0; i < lapTimes.length; i++) {
    cumMs += lapTimes[i];
    const lapNo = i + 1;

    const planMs = lapNo * TARGET_800_MS;
    const aheadMs = planMs - cumMs;         // + = avance
    const aheadMin = aheadMs / 60000;

    labels.push(String(lapNo));
    yGapMin.push(aheadMin);
  }

  // point courant (pendant le tour en cours), pour lecture live
  const elapsedNow = currentMs();
  if (lapTimes.length > 0 || elapsedNow > 0) {
    const lapNo = lapCount; // tours complétés
    const planMs = lapNo * TARGET_800_MS;
    const aheadMs = planMs - elapsedNow;
    const aheadMin = aheadMs / 60000;

    // label "now" sur le même x (dernier tour complété) : on le montre en point séparé
    return { labels, yGapMin, nowX: String(lapNo), nowY: aheadMin };
  }

  return { labels, yGapMin, nowX: "0", nowY: 0 };
}

function initGapChart() {
  if (!gapCanvas || !window.Chart) return;

  gapChart = new Chart(gapCanvas, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        { label: "Avance/retard (min)", data: [], tension: 0.25, pointRadius: 2 },
        { label: "Plan (0)", data: [], borderDash: [6, 6], pointRadius: 0 },
        // point "now" (lecture live)
        { label: "Maintenant", data: [], showLine: false, pointRadius: 4 }
      ]
    },
    options: {
      responsive: true,
      animation: false,
      plugins: { legend: { display: true } },
      scales: {
        y: { title: { display: true, text: "Minutes ( + avance / - retard )" } },
        x: { title: { display: true, text: "Tours" } }
      }
    }
  });
}

function updateGapChart() {
  if (!gapChart) initGapChart();
  if (!gapChart) return;

  const { labels, yGapMin, nowX, nowY } = computeGapSeries();

  gapChart.data.labels = labels;
  gapChart.data.datasets[0].data = yGapMin;
  gapChart.data.datasets[1].data = yGapMin.map(() => 0);

  // point maintenant : on le met à la fin
  if (labels.length > 0) {
    gapChart.data.datasets[2].data = [{ x: nowX, y: nowY }];
  } else {
    gapChart.data.datasets[2].data = [{ x: "0", y: nowY }];
    gapChart.data.labels = ["0"];
    gapChart.data.datasets[0].data = [0];
    gapChart.data.datasets[1].data = [0];
  }

  gapChart.update();
}
/* -------------------------------------------------- */

function addLap() {
  const now = Date.now();
  if (now - lastLapClickAt < MIN_LAP_GAP_MS) return;
  lastLapClickAt = now;

  const nowMs = currentMs();
  const lapMs = nowMs - lastLapMs;
  lastLapMs = nowMs;

  lapCount += 1;
  lapSumMs += lapMs;
  lapTimes.push(lapMs);

  lapCountEl.textContent = String(lapCount);
  avgLapEl.textContent = formatAvgLap(lapSumMs / lapCount);

  updateProjections();
  updateChart();
  updateGapChart();
  updateTargetPlan();

  const li = document.createElement("li");
  li.className = lapClass(lapMs);
  li.textContent = `Tour ${lapCount}: ${formatLap(lapMs)}`;
  lapsEl.prepend(li);

  saveState();
}

function addMarker(type) {
  const nowMs = currentMs();

  const li = document.createElement("li");
  li.className = `marker marker-${type}`;

  const label = type === "fall" ? "CHUTE" : type === "crash" ? "ACCIDENT" : "CREVAISON";
  li.innerHTML = `${label} <span class="tag">à ${format(nowMs)}</span>`;
  lapsEl.prepend(li);

  saveState();
}

/* --- Events --- */
startPauseBtn.addEventListener("click", () => {
  if (timerId) {
    const ok = confirm("Mettre en pause le chrono ?");
    if (ok) pause();
  } else {
    start();
  }
});

lapBtn.addEventListener("click", addLap);
eventFallBtn.addEventListener("click", () => addMarker("fall"));
eventCrashBtn.addEventListener("click", () => addMarker("crash"));
eventFlatBtn.addEventListener("click", () => addMarker("flat"));

resetBtn.addEventListener("click", () => {
  const ok = confirm("Redémarrer le chrono ? (tout sera remis à zéro)");
  if (ok) resetAll();
});

/* --- Objectif total interactions --- */
function setTargetTours(n) {
  targetTours = n;
  targetToursInput.value = String(n);
  updateTargetPlan();
  saveState();
}

set180Btn.addEventListener("click", () => setTargetTours(180));
set200Btn.addEventListener("click", () => setTargetTours(200));

targetToursInput.addEventListener("change", () => {
  const n = Number(targetToursInput.value);
  if (Number.isFinite(n) && n > 0) {
    targetTours = Math.floor(n);
    targetToursInput.value = String(targetTours);
    updateTargetPlan();
    saveState();
  }
});

/* --- Init --- */
if (!loadState()) {
  targetTours = 180;
  targetToursInput.value = "180";
  lapCountEl.textContent = "0";
  avgLapEl.textContent = "--:--";
  updateProjections();
  updateChart();
  updateGapChart();
  updateTargetPlan();
  render();
}

/* =========================
   Meteo Bruxelles (Open-Meteo)
   ========================= */

// Elements UI
const weatherDescEl = document.getElementById("weatherDesc");
const weatherTempEl = document.getElementById("weatherTemp");
const weatherRainEl = document.getElementById("weatherRain");
const weatherWindEl = document.getElementById("weatherWind");
const weatherUpdatedEl = document.getElementById("weatherUpdated");
const weatherHintEl = document.getElementById("weatherHint");

// Brussels coords
const BRU_LAT = 50.85045;
const BRU_LON = 4.34878;

// Map WMO weather codes -> label (simple + lisible)
function weatherCodeLabel(code) {
  const map = {
    0: "Ciel dégagé",
    1: "Plutôt dégagé",
    2: "Partiellement nuageux",
    3: "Couvert",
    45: "Brouillard",
    48: "Brouillard givrant",
    51: "Bruine faible",
    53: "Bruine modérée",
    55: "Bruine forte",
    61: "Pluie faible",
    63: "Pluie modérée",
    65: "Pluie forte",
    71: "Neige faible",
    73: "Neige modérée",
    75: "Neige forte",
    80: "Averses faibles",
    81: "Averses modérées",
    82: "Averses fortes",
    95: "Orage",
    96: "Orage + grêle",
    99: "Orage violent + grêle",
  };
  return map[code] ?? `Météo (code ${code})`;
}

function formatHHMM(date) {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

async function fetchWeatherBrussels() {
  // Open-Meteo: current + quelques variables utiles
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${BRU_LAT}&longitude=${BRU_LON}` +
    `&current=temperature_2m,weather_code,wind_speed_10m,precipitation` +
    `&timezone=Europe%2FBrussels`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const cur = data.current;
    if (!cur) throw new Error("No current field");

    const temp = Math.round(cur.temperature_2m);
    const wind = Math.round(cur.wind_speed_10m);
    const rain = (cur.precipitation ?? 0).toFixed(1);
    const desc = weatherCodeLabel(cur.weather_code);

    if (weatherTempEl) weatherTempEl.textContent = `${temp}°`;
    if (weatherDescEl) weatherDescEl.textContent = desc;
    if (weatherWindEl) weatherWindEl.textContent = `${wind} km/h`;
    if (weatherRainEl) weatherRainEl.textContent = `${rain} mm`;
    if (weatherUpdatedEl) weatherUpdatedEl.textContent = formatHHMM(new Date());

    // petit conseil “terrain”
    let hint = "";
    if (cur.precipitation >= 1) hint = "⚠️ Pluie en cours : prévoir k-way / protection matériel.";
    else if (wind >= 25) hint = "💨 Vent notable : attention au stand / bâches.";
    else hint = "✅ Conditions OK (selon la mesure actuelle).";

    if (weatherHintEl) weatherHintEl.textContent = hint;

  } catch (e) {
    if (weatherDescEl) weatherDescEl.textContent = "Impossible de charger la météo";
    if (weatherHintEl) weatherHintEl.textContent = "Vérifie ta connexion Internet.";
  }
}

// refresh au chargement + toutes les 10 minutes
fetchWeatherBrussels();
setInterval(fetchWeatherBrussels, 10 * 60 * 1000);