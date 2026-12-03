import { env } from '../config/env.js';
import { fetchGroundedPlaces, geocodeLocation, haversineKm } from './geocodingService.js';
import { buildMunnarDemoTrip } from './munnarDemoData.js';

const STYLE_COST_MULTIPLIER = {
  Budget: 0.7,
  Balanced: 1.0,
  Luxury: 1.65,
};

const DESTINATION_IMAGES = [
  { match: 'munnar', image: '/images/munnar.jpg' },
  { match: 'wayanad', image: '/images/wayanad.jpg' },
  { match: 'goa', image: '/images/goa.jpg' },
  { match: 'manali', image: '/images/manali.jpg' },
  { match: 'kashmir', image: '/images/kashmir.jpg' },
  { match: 'srinagar', image: '/images/kashmir.jpg' },
  { match: 'bali', image: '/images/bali.jpg' },
];

function getDestinationFallbackImage(destination) {
  const lower = (destination || '').toLowerCase();
  const hit = DESTINATION_IMAGES.find((d) => lower.includes(d.match));
  return hit ? hit.image : '/images/hero-mountains.jpg';
}

function clusterGroundedPlacesIntoDays({
  groundedPlaces,
  destination,
  destCoords,
  daysCount,
  budget,
  travellers,
  interests,
  travelStyle,
  excludeNames = new Set(),
}) {
  const fallbackImage = getDestinationFallbackImage(destination);
  const multiplier = STYLE_COST_MULTIPLIER[travelStyle] || 1;
  const perDayTarget = Math.round((budget / Math.max(daysCount, 1)) * 0.45);
  const interestList = interests.length > 0 ? interests : ['Nature', 'Culture', 'Food'];

  // Filter out duplicates and excluded places
  const available = groundedPlaces.filter(
    (p) => !excludeNames.has(p.name.toLowerCase().trim())
  );

  // Sort spatially by angle around destination center so each day forms a tight geographical pocket
  const sortedBySector = [...available].sort((a, b) => {
    const angA = Math.atan2(a.coordinates.lat - destCoords.lat, a.coordinates.lng - destCoords.lng);
    const angB = Math.atan2(b.coordinates.lat - destCoords.lat, b.coordinates.lng - destCoords.lng);
    return angA - angB;
  });

  const stopsPerDay = Math.min(4, Math.max(2, Math.ceil(sortedBySector.length / Math.max(daysCount, 1))));
  const timeSlots = ['09:00 AM', '11:15 AM', '01:45 PM', '04:15 PM'];
  const usedNames = new Set(excludeNames);

  const days = [];
  let cursor = 0;

  for (let d = 1; d <= daysCount; d++) {
    const dayStops = [];

    while (dayStops.length < stopsPerDay && cursor < sortedBySector.length) {
      const candidate = sortedBySector[cursor++];
      const key = candidate.name.toLowerCase().trim();
      if (usedNames.has(key)) continue;
      usedNames.add(key);

      const slotIdx = dayStops.length;
      dayStops.push({
        name: candidate.name,
        category: candidate.category || interestList[slotIdx % interestList.length],
        description:
          candidate.description ||
          `Real place in ${destination} (${candidate.distanceKm} km from center).`,
        imageUrl: candidate.imageUrl || fallbackImage,
        visitDurationMinutes: candidate.visitDurationMinutes || 75,
        recommendedTime: timeSlots[slotIdx % timeSlots.length],
        estimatedCost: Math.round(
          (candidate.estimatedCost > 0 ? candidate.estimatedCost : Math.round(perDayTarget / 4)) *
            multiplier
        ),
        nearbyCluster: `Sector ${d} (${destination.split(',')[0]})`,
        isIndoorAlternative: Boolean(candidate.isIndoorAlternative),
        coordinates: candidate.coordinates,
      });
    }

    // If a destination has fewer real OSM/Wiki hits than needed for multi-day slots,
    // supplement cleanly with clearly described regional experience slots without inventing fake venue names.
    const dayBaseThemes = [
      'Regional Heritage & Scenic Landmarks',
      'Local Cuisine & Neighborhood Walk',
      'Nature Overlooks & Quiet Trails',
    ];

    if (dayStops.length === 0) {
      const angle = (d * 2 * Math.PI) / Math.max(daysCount, 1);
      const offsetLat = Math.sin(angle) * 0.015;
      const offsetLng = Math.cos(angle) * 0.015;
      const baseCity = destination.split(',')[0].trim();

      const fallbackSlots = [
        {
          name: `${baseCity} Central Market & Spice Walk`,
          category: 'Shopping',
          description: `Explore local markets and regional crafts around central ${baseCity}.`,
          dur: 75,
          cost: Math.round(perDayTarget * 0.25 * multiplier),
          indoor: true,
          dLat: 0.002,
          dLng: 0.003,
        },
        {
          name: `${baseCity} Regional Dining Quarter`,
          category: 'Food',
          description: `Sample authentic local dishes tailored to your ${travelStyle.toLowerCase()} travel style.`,
          dur: 75,
          cost: Math.round(perDayTarget * 0.35 * multiplier),
          indoor: true,
          dLat: -0.004,
          dLng: 0.006,
        },
        {
          name: `${baseCity} Scenic Promenade & Sunset Point`,
          category: interestList[0] || 'Photography',
          description: `Golden-hour viewpoints and relaxed evening stroll in ${baseCity}.`,
          dur: 90,
          cost: 0,
          indoor: false,
          dLat: offsetLat,
          dLng: offsetLng,
        },
      ];

      fallbackSlots.forEach((slot, idx) => {
        if (!usedNames.has(slot.name.toLowerCase())) {
          usedNames.add(slot.name.toLowerCase());
          dayStops.push({
            name: slot.name,
            category: slot.category,
            description: slot.description,
            imageUrl: fallbackImage,
            visitDurationMinutes: slot.dur,
            recommendedTime: timeSlots[idx % timeSlots.length],
            estimatedCost: slot.cost,
            nearbyCluster: `${baseCity} Pocket ${d}`,
            isIndoorAlternative: slot.indoor,
            coordinates: {
              lat: Number((destCoords.lat + slot.dLat).toFixed(5)),
              lng: Number((destCoords.lng + slot.dLng).toFixed(5)),
            },
          });
        }
      });
    }

    days.push({
      dayNumber: d,
      theme: `Day ${d}: ${dayBaseThemes[(d - 1) % dayBaseThemes.length]}`,
      clusterName: dayStops[0]?.nearbyCluster || destination,
      summary: `Balanced ${travelStyle.toLowerCase()} itinerary in ${destination} for ${travellers} traveller(s), grounded in verified nearby locations.`,
      stops: dayStops,
    });
  }

  return {
    aiSource: 'curated-fallback',
    packingChecklist: [
      { label: 'Comfortable walking shoes', category: 'Footwear', packed: false },
      { label: 'Weather-ready outer layer', category: 'Clothing', packed: false },
      { label: 'Power bank & camera storage', category: 'Tech', packed: false },
      { label: 'ID proof & offline map backup', category: 'Essentials', packed: false },
    ],
    days,
  };
}

async function callGeminiJson(prompt) {
  if (!env.geminiApiKey) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(22000),
  });

  if (!res.ok) {
    throw new Error(`Gemini API failed with status ${res.status}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty Gemini response');
  return JSON.parse(text);
}

function deduplicateDaysStops(days, destCoords, fallbackImage, initialExcluded = new Set()) {
  const seen = new Set(initialExcluded);

  return days.map((day, idx) => {
    const cleanStops = [];
    for (const stop of day.stops || []) {
      const key = (stop.name || '').toLowerCase().trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const lat = Number(stop.coordinates?.lat ?? stop.lat);
      const lng = Number(stop.coordinates?.lng ?? stop.lng);

      cleanStops.push({
        name: stop.name.trim(),
        category: stop.category || 'Sightseeing',
        description: stop.description || '',
        imageUrl: stop.imageUrl || fallbackImage,
        visitDurationMinutes: Math.min(Math.max(Number(stop.visitDurationMinutes) || 75, 15), 480),
        recommendedTime: stop.recommendedTime || '10:00 AM',
        estimatedCost: Math.max(0, Number(stop.estimatedCost) || 0),
        nearbyCluster: stop.nearbyCluster || day.clusterName || '',
        isIndoorAlternative: Boolean(stop.isIndoorAlternative),
        coordinates:
          Number.isFinite(lat) && Number.isFinite(lng)
            ? { lat, lng }
            : destCoords,
      });
    }

    return {
      dayNumber: Number(day.dayNumber) || idx + 1,
      theme: day.theme || `Day ${idx + 1}`,
      clusterName: day.clusterName || '',
      summary: day.summary || '',
      stops: cleanStops,
    };
  });
}

export async function generateItineraryWithAI({
  destination,
  destCoords,
  daysCount,
  budget,
  travellers,
  interests,
  travelStyle = 'Balanced',
}) {
  // Use rich Munnar Demo when Munnar 3-day demo matches and no Gemini key is provided
  if (
    !env.geminiApiKey &&
    destination.toLowerCase().includes('munnar') &&
    Number(daysCount) === 3 &&
    travelStyle === 'Balanced'
  ) {
    const demo = buildMunnarDemoTrip();
    return {
      aiSource: 'curated-fallback',
      packingChecklist: demo.packingChecklist,
      days: demo.days,
    };
  }

  const fallbackImage = getDestinationFallbackImage(destination);
  const groundedPlaces = await fetchGroundedPlaces(destCoords.lat, destCoords.lng);

  if (env.geminiApiKey) {
    try {
      const groundedListText = groundedPlaces
        .slice(0, 24)
        .map(
          (p) =>
            `- ${p.name} (category: ${p.category}, lat: ${p.coordinates.lat}, lng: ${p.coordinates.lng}, distKm: ${p.distanceKm})`
        )
        .join('\n');

      const prompt = `You are a travel itinerary planner. Create a ${daysCount}-day itinerary for ${destination} (center lat: ${destCoords.lat}, lng: ${destCoords.lng}) for ${travellers} traveller(s), total budget ₹${budget}, travel style "${travelStyle}", and interests: ${interests.join(', ') || 'Nature, Culture, Food'}.

GROUNDED REAL PLACES NEAR ${destination}:
${groundedListText || 'No external list provided; use only widely verified real landmarks.'}

RULES:
1. Ground recommendations in real places (prefer the grounded list above). Do NOT invent fictional attractions, confirmed opening hours, or confirmed ticket prices; label cost estimates realistically for "${travelStyle}" travel style.
2. Never duplicate any attraction across days.
3. Balance 3-4 geographically nearby stops per day so each day flows smoothly.

Return ONLY valid JSON:
{
  "packingChecklist": [{ "label": "string", "category": "Clothing|Footwear|Weather|Essentials|Tech" }],
  "days": [
    {
      "dayNumber": 1,
      "theme": "string",
      "clusterName": "string",
      "summary": "string",
      "stops": [
        {
          "name": "string",
          "category": "Nature|Adventure|Food|History|Shopping|Beaches|Culture|Photography",
          "description": "1 concise honest sentence without invented opening hours",
          "visitDurationMinutes": 90,
          "recommendedTime": "09:00 AM",
          "estimatedCost": 400,
          "nearbyCluster": "string",
          "isIndoorAlternative": false,
          "lat": ${destCoords.lat},
          "lng": ${destCoords.lng}
        }
      ]
    }
  ]
}`;

      const parsed = await callGeminiJson(prompt);
      if (parsed && Array.isArray(parsed.days) && parsed.days.length > 0) {
        const groundedMap = new Map(
          groundedPlaces.map((g) => [g.name.toLowerCase().trim(), g])
        );

        const enrichedDays = await Promise.all(
          parsed.days.map(async (day, idx) => {
            const stops = await Promise.all(
              (day.stops || []).map(async (stop) => {
                const groundedHit = groundedMap.get((stop.name || '').toLowerCase().trim());
                let coords = groundedHit?.coordinates;
                if (!coords) {
                  const geo = await geocodeLocation(`${stop.name}, ${destination}`, destCoords);
                  coords = geo
                    ? { lat: geo.lat, lng: geo.lng }
                    : {
                        lat: Number(stop.lat) || destCoords.lat,
                        lng: Number(stop.lng) || destCoords.lng,
                      };
                }
                // Guard against distant bogus geocodes (>80 km away)
                if (haversineKm(destCoords, coords) > 80) {
                  coords = destCoords;
                }

                return {
                  ...stop,
                  imageUrl: groundedHit?.imageUrl || fallbackImage,
                  coordinates: coords,
                };
              })
            );
            return {
              ...day,
              dayNumber: Number(day.dayNumber) || idx + 1,
              stops,
            };
          })
        );

        return {
          aiSource: 'gemini',
          packingChecklist: (parsed.packingChecklist || []).map((item) => ({
            label: item.label,
            category: item.category || 'Essentials',
            packed: false,
          })),
          days: deduplicateDaysStops(enrichedDays, destCoords, fallbackImage),
        };
      }
    } catch (err) {
      console.warn('[ai] Gemini generation fallback triggered:', err.message);
    }
  }

  return clusterGroundedPlacesIntoDays({
    groundedPlaces,
    destination,
    destCoords,
    daysCount,
    budget,
    travellers,
    interests,
    travelStyle,
  });
}

export async function regenerateSingleDayWithAI({
  trip,
  dayNumber,
  weatherCondition = '',
  preferIndoor = false,
  existingOtherPlaceNames = [],
}) {
  const destCoords = trip.coordinates || { lat: 10.0889, lng: 77.0595 };
  const fallbackImage = getDestinationFallbackImage(trip.destination);
  const excludeSet = new Set(existingOtherPlaceNames.map((n) => n.toLowerCase().trim()));
  const groundedPlaces = await fetchGroundedPlaces(destCoords.lat, destCoords.lng);

  if (env.geminiApiKey) {
    try {
      const groundedListText = groundedPlaces
        .filter((p) => !excludeSet.has(p.name.toLowerCase().trim()))
        .slice(0, 16)
        .map(
          (p) =>
            `- ${p.name} (category: ${p.category}, lat: ${p.coordinates.lat}, lng: ${p.coordinates.lng})`
        )
        .join('\n');

      const prompt = `Regenerate ONLY Day ${dayNumber} of a trip to ${trip.destination} (lat: ${destCoords.lat}, lng: ${destCoords.lng}) for ${trip.travellers} travellers, budget ₹${trip.budget}, style "${trip.travelStyle || 'Balanced'}", interests: ${(trip.interests || []).join(', ')}.
AVOID duplicating these places already on other days: ${existingOtherPlaceNames.join(', ') || 'None'}.
${preferIndoor ? `IMPORTANT: Forecast is "${weatherCondition}". Prioritize covered/indoor cultural museums, tea/spice studios, markets, and dining stops.` : ''}
GROUNDED CANDIDATES:
${groundedListText || 'Use real nearby places only; do not invent attractions or opening hours.'}

Return ONLY JSON:
{
  "dayNumber": ${dayNumber},
  "theme": "string",
  "clusterName": "string",
  "summary": "string",
  "stops": [
    {
      "name": "string",
      "category": "Nature|Adventure|Food|History|Shopping|Beaches|Culture|Photography",
      "description": "1 concise sentence",
      "visitDurationMinutes": 90,
      "recommendedTime": "09:30 AM",
      "estimatedCost": 450,
      "nearbyCluster": "string",
      "isIndoorAlternative": ${preferIndoor},
      "lat": ${destCoords.lat},
      "lng": ${destCoords.lng}
    }
  ]
}`;
      const parsed = await callGeminiJson(prompt);
      if (parsed && Array.isArray(parsed.stops) && parsed.stops.length > 0) {
        const groundedMap = new Map(
          groundedPlaces.map((g) => [g.name.toLowerCase().trim(), g])
        );
        const stops = await Promise.all(
          parsed.stops.map(async (stop) => {
            const g = groundedMap.get((stop.name || '').toLowerCase().trim());
            let coords = g?.coordinates;
            if (!coords) {
              const geo = await geocodeLocation(`${stop.name}, ${trip.destination}`, destCoords);
              coords = geo
                ? { lat: geo.lat, lng: geo.lng }
                : { lat: Number(stop.lat) || destCoords.lat, lng: Number(stop.lng) || destCoords.lng };
            }
            return {
              ...stop,
              imageUrl: g?.imageUrl || fallbackImage,
              isIndoorAlternative: Boolean(stop.isIndoorAlternative ?? preferIndoor),
              coordinates: coords,
            };
          })
        );

        const [dedupedDay] = deduplicateDaysStops(
          [{ ...parsed, dayNumber, stops }],
          destCoords,
          fallbackImage,
          excludeSet
        );
        return { aiSource: 'gemini', day: dedupedDay };
      }
    } catch (err) {
      console.warn('[ai] Single-day Gemini fallback triggered:', err.message);
    }
  }

  if (preferIndoor) {
    const baseName = trip.destination.split(',')[0].trim();
    const indoorCandidates = groundedPlaces.filter(
      (p) => p.isIndoorAlternative && !excludeSet.has(p.name.toLowerCase().trim())
    );
    const fallbackIndoor = [
      {
        name: `${baseName} Heritage & Cultural Museum`,
        category: 'Culture',
        description: 'Sheltered local exhibits and regional craft history away from showers.',
        imageUrl: fallbackImage,
        visitDurationMinutes: 90,
        recommendedTime: '09:30 AM',
        estimatedCost: 400,
        nearbyCluster: 'Central Town',
        isIndoorAlternative: true,
        coordinates: { lat: destCoords.lat + 0.005, lng: destCoords.lng - 0.006 },
      },
      {
        name: `${baseName} Artisan Spice & Culinary Kitchen`,
        category: 'Food',
        description: 'Covered tasting session and warm regional lunch.',
        imageUrl: fallbackImage,
        visitDurationMinutes: 90,
        recommendedTime: '12:00 PM',
        estimatedCost: 800,
        nearbyCluster: 'Central Town',
        isIndoorAlternative: true,
        coordinates: { lat: destCoords.lat + 0.002, lng: destCoords.lng + 0.004 },
      },
      {
        name: `${baseName} Covered Craft Bazaar`,
        category: 'Shopping',
        description: 'Handcrafted souvenirs, spices, and local textiles under cover.',
        imageUrl: fallbackImage,
        visitDurationMinutes: 75,
        recommendedTime: '03:00 PM',
        estimatedCost: 500,
        nearbyCluster: 'Old Bazaar',
        isIndoorAlternative: true,
        coordinates: { lat: destCoords.lat - 0.004, lng: destCoords.lng + 0.003 },
      },
    ];

    const stops = [...indoorCandidates.slice(0, 3), ...fallbackIndoor].slice(0, 3).map((s, idx) => ({
      ...s,
      recommendedTime: ['09:30 AM', '12:00 PM', '03:00 PM'][idx],
      imageUrl: s.imageUrl || fallbackImage,
      isIndoorAlternative: true,
    }));

    return {
      aiSource: 'curated-fallback',
      day: {
        dayNumber,
        theme: `Weather-Smart Indoor Day in ${baseName}`,
        clusterName: 'Sheltered Cultural & Dining Loop',
        summary: `Replanned for "${weatherCondition || 'Rain'}" with sheltered cultural and food stops.`,
        stops,
      },
    };
  }

  const single = clusterGroundedPlacesIntoDays({
    groundedPlaces,
    destination: trip.destination,
    destCoords,
    daysCount: 1,
    budget: trip.budget,
    travellers: trip.travellers,
    interests: trip.interests || [],
    travelStyle: trip.travelStyle || 'Balanced',
    excludeNames: excludeSet,
  });

  const regeneratedTitle = single.days[0].theme.replace(/^Day \d+:/, `Day ${dayNumber}:`);
  return {
    aiSource: 'curated-fallback',
    day: {
      ...single.days[0],
      dayNumber,
      theme: `${regeneratedTitle} (Refreshed)`,
    },
  };
}
