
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
      setError("Weather API key is missing. Please check your configuration.");
      return;
    }

    setLoading(true);
    setError("");
    setWeather(null);

    try {
      // Step 1: Get city location from OpenWeather
      const locationUrl =
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city.trim())}&appid=${API_KEY}`;

      const locationResponse = await fetch(locationUrl);
      const locationData = await locationResponse.json();

      if (!locationResponse.ok) {
        throw new Error(
          locationData.message || "City not found. Please enter a valid city name."
        );
      }

      const latitude = locationData.coord.lat;
      const longitude = locationData.coord.lon;
      const cityName = locationData.name;
      const country = locationData.sys.country;

      // Step 2: Get forecast from Open-Meteo
      const forecastUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&forecast_days=${days}&timezone=auto`;

      const weatherResponse = await fetch(forecastUrl);
      const weatherData = await weatherResponse.json();

      if (!weatherResponse.ok) {
        console.error("Open-Meteo API Error:", weatherData);

        throw new Error(
          weatherData.reason ||
          `Unable to fetch weather information. Error: ${weatherResponse.status}`
        );
      }

      if (!weatherData.daily || !weatherData.daily.time) {
        throw new Error("Weather forecast data is unavailable.");
      }

      // Step 3: Store weather information
      setWeather({
        city: cityName,
        country: country,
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

  // Step 4: Convert weather codes into readable text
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
    if ([85, 86].includes(code)) return "Snow showers";
    if (code >= 95 && code <= 99) return "Thunderstorm";

    return "Unknown weather condition";
  };

  // Step 5: Change forecast duration
  const handleForecastChange = (days) => {
    if (days === forecastDays || !weather) return;
    getWeather(days);
  };

  return (
    <div className="app">
      <div className="weather-box">

        <h1>Weather App</h1>
        <p>10   days Weather forecast</p>

        {/* Search section */}
        <div className="search-box">
          <input
            type="text"
            placeholder="Enter the city name"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") getWeather();
            }}
          />

          <button onClick={() => getWeather()} disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        {/* Error message */}
        {error && (
          <p className="error">{error}</p>
        )}

        {/* Loading message */}
        {loading && (
          <p className="loading">Loading weather forecast...</p>
        )}

        {/* Forecast duration buttons */}
        {weather && !loading && (
          <>
              {/* <div className="forecast-buttons">
                <button
                  className={forecastDays === 1 ? "active" : ""}
                  onClick={() => handleForecastChange(1)}
                >
                  Today
                </button>

                <button
                  className={forecastDays === 10 ? "active" : ""}
                  onClick={() => handleForecastChange(10)}
                >
                  10 Days
                </button>
              </div> */}

            <div className="forecast-section">
              <h2>
                {weather.city}, {weather.country}
              </h2>

              <p>
                10-day weather forecast
              </p>

              <div className="forecast">

                {weather.data.time.map((date, index) => (

                  <div className="weather-card" key={date}>

                    <h3>
                      {new Date(date + "T12:00:00").toLocaleDateString(
                        "en-US",
                        { weekday: "long" }
                      )}
                    </h3>

                    <p className="date">
                      {date}
                    </p>

                    <p className="weather-description">
                      {getWeatherText(
                        weather.data.weather_code[index]
                      )}
                    </p>

                    <h2>
                      {weather.data.temperature_2m_max[index]}°C
                    </h2>

                    <p>
                      Min: {weather.data.temperature_2m_min[index]}°C
                    </p>

                    <p>
                      Wind Speed:{" "}
                      {weather.data.wind_speed_10m_max[index]} km/h
                    </p>

                    <p>
                      Rain Probability:{" "}
                      {weather.data.precipitation_probability_max[index] ?? "N/A"}%
                    </p>

                  </div>

                ))}

              </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

export default App;
