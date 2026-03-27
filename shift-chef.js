// =========================
// Meteo Bruxelles (Open-Meteo)
// =========================

const weatherDescEl = document.getElementById("weatherDesc");
const weatherTempEl = document.getElementById("weatherTemp");
const weatherRainEl = document.getElementById("weatherRain");
const weatherWindEl = document.getElementById("weatherWind");
const weatherUpdatedEl = document.getElementById("weatherUpdated");
const weatherHintEl = document.getElementById("weatherHint");

const BRU_LAT = 50.85045;
const BRU_LON = 4.34878;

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

    weatherTempEl.textContent = `${temp}°`;
    weatherDescEl.textContent = desc;
    weatherWindEl.textContent = `${wind} km/h`;
    weatherRainEl.textContent = `${rain} mm`;
    weatherUpdatedEl.textContent = formatHHMM(new Date());

    
  } catch (e) {
    weatherDescEl.textContent = "Impossible de charger la météo";
    weatherHintEl.textContent = "Vérifie la connexion Internet.";
  }
}

fetchWeatherBrussels();
setInterval(fetchWeatherBrussels, 10 * 60 * 1000);