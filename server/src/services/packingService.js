export function generateWeatherPackingChecklist({
  destination = '',
  weatherForecast = [],
  interests = [],
  travelStyle = 'Balanced',
}) {
  const lowerDest = destination.toLowerCase();
  const maxRainProb = weatherForecast.reduce(
    (max, d) => Math.max(max, d.precipitationProb || 0),
    0
  );
  const minTemp = weatherForecast.reduce(
    (min, d) => Math.min(min, d.tempMin ?? d.tempMax ?? 18),
    30
  );
  const maxTemp = weatherForecast.reduce(
    (max, d) => Math.max(max, d.tempMax ?? 25),
    15
  );

  const items = [
    { label: 'Government ID & digital ticket copies', category: 'Essentials', packed: false },
    { label: 'Reusable insulated water bottle', category: 'Essentials', packed: false },
    { label: 'Comfortable walking shoes', category: 'Footwear', packed: false },
    { label: 'Power bank & charging cables', category: 'Tech', packed: false },
  ];

  // Weather-driven items
  if (maxRainProb >= 45) {
    items.push(
      { label: 'Compact rain poncho / travel umbrella', category: 'Weather', packed: false },
      { label: 'Waterproof phone & document pouch', category: 'Weather', packed: false }
    );
  }
  if (minTemp <= 16 || /munnar|manali|kashmir|shimla|ooty|ladakh/i.test(lowerDest)) {
    items.push({
      label: 'Warm fleece or packable windbreaker for cool mornings',
      category: 'Clothing',
      packed: false,
    });
  }
  if (maxTemp >= 27 || /goa|bali|beach|kochi|pondicherry/i.test(lowerDest)) {
    items.push(
      { label: 'Breathable cotton layers & sun hat', category: 'Clothing', packed: false },
      { label: 'Broad-spectrum sunscreen & sunglasses', category: 'Weather', packed: false }
    );
  }

  // Interest & style items
  if (interests.includes('Adventure') || interests.includes('Nature')) {
    items.push({ label: 'Lightweight daypack & trail socks', category: 'Gear', packed: false });
  }
  if (interests.includes('Photography')) {
    items.push({ label: 'Extra camera battery & microfiber lens cloth', category: 'Tech', packed: false });
  }
  if (interests.includes('Beaches')) {
    items.push({ label: 'Quick-dry towel & sandals', category: 'Clothing', packed: false });
  }
  if (travelStyle === 'Luxury') {
    items.push({ label: 'Smart-casual evening dining outfit', category: 'Clothing', packed: false });
  }

  // Deduplicate by label
  const seen = new Set();
  return items.filter((item) => {
    const k = item.label.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
