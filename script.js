// Open-Meteo is free for eligible non-commercial use and does not require an API key.

const searchForm = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-input");
const searchButton = document.querySelector("#search-button");
const statusMessage = document.querySelector("#status");
const currentSection = document.querySelector("#current-weather");
const forecastSection = document.querySelector("#forecast-section");

const weatherDescriptions = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"],
  48: ["Depositing rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Moderate drizzle", "🌦️"],
  55: ["Dense drizzle", "🌧️"],
  56: ["Light freezing drizzle", "🌧️"],
  57: ["Dense freezing drizzle", "🌧️"],
  61: ["Slight rain", "🌦️"],
  63: ["Moderate rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  66: ["Light freezing rain", "🌧️"],
  67: ["Heavy freezing rain", "🌧️"],
  71: ["Slight snow", "🌨️"],
  73: ["Moderate snow", "🌨️"],
  75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "🌨️"],
  80: ["Slight rain showers", "🌦️"],
  81: ["Moderate rain showers", "🌧️"],
  82: ["Violent rain showers", "⛈️"],
  85: ["Slight snow showers", "🌨️"],
  86: ["Heavy snow showers", "❄️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm with hail", "⛈️"],
  99: ["Thunderstorm with heavy hail", "⛈️"]
};

function getWeatherInfo(code) {
  return weatherDescriptions[code] || ["Weather conditions unavailable", "🌡️"];
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
}

function formatDate(dateString, options) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString(undefined, options);
}

async function findCity(cityName) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: cityName,
    count: "1",
    language: "en",
    format: "json"
  });

  const response = await fetch(url);
  if (!response.ok) throw new Error("The city search service is unavailable.");
  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("City not found. Check the spelling and try again.");
  }

  return data.results[0];
}

async function getWeather(latitude, longitude) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "5",
    timezone: "auto"
  });

  const response = await fetch(url);
  if (!response.ok) throw new Error("The weather service is unavailable.");
  return response.json();
}

function showCurrentWeather(place, weather) {
  const current = weather.current;
  const [description, icon] = getWeatherInfo(current.weather_code);

  document.querySelector("#location-name").textContent =
    `${place.name}${place.country ? `, ${place.country}` : ""}`;
  document.querySelector("#current-date").textContent =
    formatDate(current.time.slice(0, 10), { weekday: "long", day: "numeric", month: "long" });
  document.querySelector("#weather-description").textContent = description;
  document.querySelector("#weather-icon").textContent = icon;
  document.querySelector("#temperature").textContent = Math.round(current.temperature_2m);
  document.querySelector("#feels-like").textContent = `${Math.round(current.apparent_temperature)}°C`;
  document.querySelector("#humidity").textContent = `${current.relative_humidity_2m}%`;
  document.querySelector("#wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.querySelector("#precipitation").textContent = `${current.precipitation} mm`;

  currentSection.hidden = false;
}

function showForecast(daily) {
  const forecastList = document.querySelector("#forecast-list");
  forecastList.replaceChildren();

  daily.time.forEach((date, index) => {
    const [description, icon] = getWeatherInfo(daily.weather_code[index]);
    const card = document.createElement("article");
    card.className = "forecast-day";

    const day = document.createElement("p");
    day.className = "day";
    day.textContent = formatDate(date, { weekday: "short" });

    const weatherIcon = document.createElement("p");
    weatherIcon.className = "icon";
    weatherIcon.textContent = icon;
    weatherIcon.setAttribute("aria-hidden", "true");

    const condition = document.createElement("p");
    condition.className = "condition";
    condition.textContent = description;

    const temperatures = document.createElement("p");
    const high = document.createElement("span");
    high.className = "high";
    high.textContent = `${Math.round(daily.temperature_2m_max[index])}°`;
    const low = document.createElement("span");
    low.className = "low";
    low.textContent = `${Math.round(daily.temperature_2m_min[index])}°`;

    temperatures.append(high, low);
    card.append(day, weatherIcon, condition, temperatures);
    forecastList.append(card);
  });

  forecastSection.hidden = false;
}

async function searchWeather(cityName) {
  searchButton.disabled = true;
  searchButton.textContent = "Searching…";
  setStatus(`Looking up ${cityName}…`);
  currentSection.hidden = true;
  forecastSection.hidden = true;

  try {
    const place = await findCity(cityName);
    const weather = await getWeather(place.latitude, place.longitude);
    showCurrentWeather(place, weather);
    showForecast(weather.daily);
    setStatus(`Showing weather for ${place.name}.`);
  } catch (error) {
    setStatus(error.message || "Something went wrong. Please try again.", true);
  } finally {
    searchButton.disabled = false;
    searchButton.textContent = "Search";
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const cityName = cityInput.value.trim();

  if (!cityName) {
    setStatus("Please enter a city name.", true);
    cityInput.focus();
    return;
  }

  searchWeather(cityName);
});

// Load a useful example on the first visit.
searchWeather("Karachi");
