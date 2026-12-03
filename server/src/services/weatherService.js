import { env } from '../config/env.js';

const WEATHER_LABELS = {
  0: 'Clear Sky',
  1: 'Mainly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Misty Fog',
  48: 'Rime Fog',
  51: 'Light Drizzle',
  53: 'Moderate Drizzle',
  61: 'Light Rain',
  63: 'Moderate Rain',
  65: 'Heavy Rain',
  80: 'Rain Showers',
  81: 'Heavy Showers',
  95: 'Thunderstorm',
};

export async function fetchDestinationWeather(lat, lng, daysCount = 3) {
  try {
    const url = `${env.openMeteoBaseUrl}/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=${Math.min(Math.max(daysCount, 1), 14)}&timezone=auto`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error('Open-Meteo unavailable');
    const data = await res.json();
    const daily = data.daily;
    if (!daily || !Array.isArray(daily.time)) throw new Error('Invalid forecast');

    return daily.time.map((dateStr, idx) => {
      const code = daily.weather_code?.[idx] ?? 2;
      const precip = daily.precipitation_probability_max?.[idx] ?? 15;
      const condition = WEATHER_LABELS[code] || 'Mild & Pleasant';
      const isRainy = precip >= 55 || [61, 63, 65, 80, 81, 95].includes(code);

      return {
        dayNumber: idx + 1,
        date: dateStr,
        condition,
        tempMax: Math.round(daily.temperature_2m_max?.[idx] ?? 24),
        tempMin: Math.round(daily.temperature_2m_min?.[idx] ?? 16),
        precipitationProb: precip,
        isRainy,
        recommendation: isRainy
          ? 'High rain chance — consider shifting outdoor ridges to morning and prioritizing indoor museums/cafes.'
          : 'Great outdoor visibility for viewpoints, trails, and scenic drives.',
        source: 'open-meteo',
      };
    });
  } catch {
    return Array.from({ length: daysCount }, (_, idx) => ({
      dayNumber: idx + 1,
      date: '',
      condition: idx === 1 ? 'Morning Mist & Breezy' : 'Pleasant Highland Sun',
      tempMax: 23,
      tempMin: 15,
      precipitationProb: idx === 1 ? 30 : 15,
      isRainy: false,
      recommendation: 'Clear morning window recommended for sunrise viewpoints.',
      source: 'weather-fallback',
    }));
  }
}
