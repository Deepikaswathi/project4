
// API URLs
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

// HTML Elements
const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const searchBtn = document.getElementById("searchBtn");
const status = document.getElementById("status");

const currentWeather = document.getElementById("currentWeather");
const forecastSection = document.getElementById("forecastSection");

// Weather Code Mapping
const weatherCodes = {
    0: { description: "Clear Sky", icon: "☀️" },
    1: { description: "Mainly Clear", icon: "🌤️" },
    2: { description: "Partly Cloudy", icon: "⛅" },
    3: { description: "Overcast", icon: "☁️" },
    45: { description: "Foggy", icon: "🌫️" },
    48: { description: "Depositing Rime Fog", icon: "🌫️" },
    51: { description: "Light Drizzle", icon: "🌦️" },
    53: { description: "Moderate Drizzle", icon: "🌦️" },
    55: { description: "Heavy Drizzle", icon: "🌧️" },
    61: { description: "Light Rain", icon: "🌧️" },
    63: { description: "Moderate Rain", icon: "🌧️" },
    65: { description: "Heavy Rain", icon: "🌧️" },
    71: { description: "Light Snow", icon: "🌨️" },
    73: { description: "Moderate Snow", icon: "❄️" },
    75: { description: "Heavy Snow", icon: "❄️" },
    77: { description: "Snow Grains", icon: "❄️" },
    80: { description: "Rain Showers", icon: "🌦️" },
    81: { description: "Moderate Showers", icon: "🌧️" },
    82: { description: "Heavy Showers", icon: "⛈️" },
    85: { description: "Snow Showers", icon: "🌨️" },
    86: { description: "Heavy Snow Showers", icon: "🌨️" },
    95: { description: "Thunderstorm", icon: "⛈️" },
    96: { description: "Thunderstorm with Hail", icon: "⛈️" },
    99: { description: "Heavy Thunderstorm with Hail", icon: "⛈️" }
};


// Find City Function
async function findCity(name) {

    const url = `${GEO_API}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("The search service is not responding.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please enter a valid city name.");
    }

    const city = data.results[0];

    return {
        name: city.name,
        country: city.country || "",
        latitude: city.latitude,
        longitude: city.longitude
    };
}


// Get Weather Function
async function getWeather(lat, lon) {

    const url = `${WEATHER_API}?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not load the weather forecast.");
    }

    return await response.json();
}


// Get Weather Description
function getWeatherInfo(code) {

    return weatherCodes[code] || {
        description: "Unknown Weather",
        icon: "🌡️"
    };
}


// Display Current Weather
function displayCurrentWeather(city, weather) {

    const current = weather.current;

    const info = getWeatherInfo(current.weather_code);

    document.getElementById("cityName").textContent =
        city.name + ", " + city.country;

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("currentIcon").textContent =
        info.icon;

    document.getElementById("temperature").textContent =
        Math.round(current.temperature_2m) + "°C";

    document.getElementById("weatherDescription").textContent =
        info.description;

    currentWeather.hidden = false;
}


// Display Five Day Forecast
function displayForecast(weather) {

    const forecastContainer = document.getElementById("forecast");

    forecastContainer.replaceChildren();

    const daily = weather.daily;

    for (let i = 0; i < daily.time.length; i++) {

        const date = new Date(daily.time[i] + "T00:00:00");

        const day = date.toLocaleDateString("en-IN", {
            weekday: "short"
        });

        const info = getWeatherInfo(daily.weather_code[i]);

        const card = document.createElement("div");
        card.className = "forecast-card";

        const heading = document.createElement("h3");
        heading.textContent = day;

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = info.icon;

        const description = document.createElement("p");
        description.textContent = info.description;

        const maxTemp = document.createElement("p");
        maxTemp.className = "max-temp";
        maxTemp.textContent =
            "Max: " + Math.round(daily.temperature_2m_max[i]) + "°C";

        const minTemp = document.createElement("p");
        minTemp.className = "min-temp";
        minTemp.textContent =
            "Min: " + Math.round(daily.temperature_2m_min[i]) + "°C";

        card.append(
            heading,
            icon,
            description,
            maxTemp,
            minTemp
        );

        forecastContainer.appendChild(card);
    }

    forecastSection.hidden = false;
}


// Main Search Function
form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const cityName = cityInput.value.trim();

    // Validate input
    if (!cityName) {
        status.textContent = "Please enter a city name.";
        currentWeather.hidden = true;
        forecastSection.hidden = true;
        return;
    }

    // Show loading message
    status.textContent = "Loading weather information...";

    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";

    try {

        // Find the city
        const city = await findCity(cityName);

        // Fetch weather
        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        // Display results
        displayCurrentWeather(city, weather);

        displayForecast(weather);

        // Save last searched city
        localStorage.setItem("lastCity", city.name);

        status.textContent = "Weather information updated successfully!";

    }

    catch(error) {

        status.textContent = error instanceof TypeError
            ? "Network problem. Please check your internet connection."
            : error.message;

        currentWeather.hidden = true;
        forecastSection.hidden = true;

    }

    finally {

        searchBtn.disabled = false;
        searchBtn.textContent = "Search";

    }

});


// Load Last Searched City
window.addEventListener("DOMContentLoaded", function() {

    const lastCity = localStorage.getItem("lastCity");

    if (lastCity) {
        cityInput.value = lastCity;
        form.requestSubmit();
    }

});
