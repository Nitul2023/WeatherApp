
import { useState } from "react";
import "./App.css";

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forecastDays, setForecastDays] = useState(10);

  const API_KEY = import.meta.env.VITE_WEATHER_API_KEY;

  // Fetch weather information
  const getWeather = async (days = forecastDays) => {
    if (!city.trim()) {
      setError("Please enter a city name.");
      setWeather(null);
      return;
    }

    if (!API_KEY) {
      setError("API key is missing. Check your .env file.");
      setWeather(null);
      return;
    }

    setLoading(true);
    setError("");
    setWeather(null);

    try {
      // Step 1: Get city coordinates using OpenWeatherMap
      const locationUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        city.trim()
      )}&appid=${API_KEY}`;

      const locationResponse = await fetch(locationUrl);

      const locationData = await locationResponse.json();

      if (!locationResponse.ok) {
        throw new Error(
          locationData.message === "city not found"
            ? "City not found. Please enter a valid city name."
            : locationData.message || "Unable to find city."
        );
      }

      const { lat, lon } = locationData.coord;
      const cityName = locationData.name;
      const country = locationData.sys.country;

      // Step 2: Get current weather and forecast using Open-Meteo
      const forecastUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
        `&forecast_days=${days}&timezone=auto`;

      const weatherResponse = await fetch(forecastUrl);
      const weatherData = await weatherResponse.json();

      if (!weatherResponse.ok) {
        throw new Error(
          weatherData.reason || "Unable to fetch weather information."
        );
      }

      // Step 3: Validate API response
      if (!weatherData.current || !weatherData.daily?.time) {
        throw new Error("Weather forecast data is unavailable.");
      }

      // Step 4: Store weather information
      setWeather({
        city: cityName,
        country: country,
        current: weatherData.current,
        data: weatherData.daily,
      });

      setForecastDays(days);

    } catch (err) {
      console.error("Weather Error:", err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Convert weather codes into descriptions
  const getWeatherText = (code) => {
    if (code === 0) return "Clear sky";
    if (code === 1) return "Mainly clear";
    if (code === 2) return "Partly cloudy";
    if (code === 3) return "Overcast";
    if (code >= 45 && code <= 48) return "Foggy";
    if (code >= 51 && code <= 57) return "Drizzle";
    if (code >= 61 && code <= 67) return "Rain";
    if (code >= 71 && code <= 77) return "Snow";
    if (code >= 80 && code <= 82) return "Rain showers";
    if (code === 85 || code === 86) return "Snow showers";
    if (code >= 95 && code <= 99) return "Thunderstorm";

    return "Unknown weather condition";
  };

  return (
    <div className="app">
      <div className="weather-box">

        <h1>Weather App</h1>
        <p>{forecastDays}-day Weather Forecast</p>

        {/* Search Section */}
        <div className="search-box">
          <input
            type="text"
            placeholder="Enter the city name"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !loading) {
                getWeather();
              }
            }}
          />

          <button onClick={() => getWeather()} disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        {/* Forecast Days Selection */}
        {/* <div className="days-selection">
          <button
            onClick={() => getWeather(7)}
            disabled={loading}
          >
            7 Days
          </button>

          <button
            onClick={() => getWeather(10)}
            disabled={loading}
          >
            10 Days
          </button>

          <button
            onClick={() => getWeather(14)}
            disabled={loading}
          >
            14 Days
          </button>

        </div> */}

        {/* Error Message */}
        {error && <p className="error">{error}</p>}

        {/* Loading Message */}
        {loading && (
          <p className="loading">Loading weather forecast...</p>
        )}

        {/* Weather Results */}
        {weather && !loading && (
          <div className="forecast-section">

            <h2>
              {weather.city}, {weather.country}
            </h2>

            <p>{forecastDays}-day weather forecast</p>

            <div className="forecast">

              {weather.data.time.map((date, index) => {

                const isToday = index === 0;

                return (
                  <div
                    className={`weather-card ${
                      isToday ? "current-day" : ""
                    }`}
                    key={date}
                  >

                    <h3>
                      {isToday
                        ? "Today (Current)"
                        : new Date(`${date}T12:00:00`).toLocaleDateString(
                            "en-US",
                            { weekday: "long" }
                          )}
                    </h3>

                    <p className="date">{date}</p>

                    {isToday ? (
                      <>
                        <p className="weather-description">
                          {getWeatherText(weather.current.weather_code)}
                        </p>

                        <h2>
                          {weather.current.temperature_2m}°C
                        </h2>

                        <p>
                          Feels Like: {weather.current.apparent_temperature}°C
                        </p>

                        <p>
                          Humidity: {weather.current.relative_humidity_2m}%
                        </p>

                        <p>
                          Wind Speed: {weather.current.wind_speed_10m} km/h
                        </p>

                        <p>
                          Rain Probability:{" "}
                          {weather.data.precipitation_probability_max[index] ?? "N/A"}%
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="weather-description">
                          {getWeatherText(weather.data.weather_code[index])}
                        </p>

                        <h2>
                          {weather.data.temperature_2m_max[index]}°C
                        </h2>

                        <p>
                          Min: {weather.data.temperature_2m_min[index]}°C
                        </p>

                        <p>
                          Wind Speed: {weather.data.wind_speed_10m_max[index]} km/h
                        </p>

                        <p>
                          Rain Probability:{" "}
                          {weather.data.precipitation_probability_max[index] ?? "N/A"}%
                        </p>
                      </>
                    )}

                  </div>
                );
              })}

            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;
