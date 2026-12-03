import { env } from '../config/env.js';

const geocodeCache = new Map();

export function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export async function geocodeLocation(query, biasCoords = null) {
  const key = `${query.toLowerCase().trim()}|${biasCoords ? `${biasCoords.lat.toFixed(2)},${biasCoords.lng.toFixed(2)}` : ''}`;
  if (geocodeCache.has(key)) {
    return geocodeCache.get(key);
  }

  try {
    const params = new URLSearchParams({
      q: query,
      format: 'jsonv2',
      limit: '1',
      addressdetails: '1',
    });

    if (biasCoords) {
      const delta = 0.6;
      params.set(
        'viewbox',
        `${biasCoords.lng - delta},${biasCoords.lat + delta},${biasCoords.lng + delta},${biasCoords.lat - delta}`
      );
    }

    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: {
        'User-Agent': env.nominatimUserAgent,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return null;
    const results = await res.json();
    if (!Array.isArray(results) || results.length === 0) return null;

    const hit = results[0];
    const parsed = {
      lat: Number(hit.lat),
      lng: Number(hit.lon),
      displayName: hit.display_name,
      country: hit.address?.country || '',
    };
    geocodeCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function findNearbyAttractions(lat, lng, radiusMeters = 15000) {
  try {
    const query = `[out:json][timeout:8];(node["tourism"~"attraction|viewpoint|museum|gallery"](around:${radiusMeters},${lat},${lng});node["natural"~"peak|waterfall|beach"](around:${radiusMeters},${lat},${lng});node["historic"~"fort|monument|ruins|memorial"](around:${radiusMeters},${lat},${lng}););out center 18;`;
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': env.nominatimUserAgent,
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return [];
    const data = await res.json();
    const elements = Array.isArray(data.elements) ? data.elements : [];

    const seen = new Set();
    const results = [];
    for (const el of elements) {
      const name = el.tags?.name;
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());

      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

      const rawTag = el.tags?.tourism || el.tags?.natural || el.tags?.historic || 'Sightseeing';
      const category = mapTagToCategory(rawTag);
      const dist = haversineKm({ lat, lng }, { lat: elLat, lng: elLng });

      results.push({
        name,
        category,
        description: `Verified OpenStreetMap ${rawTag.replace('_', ' ')} located ${dist.toFixed(1)} km from the area center.`,
        imageUrl: '',
        coordinates: { lat: elLat, lng: elLng },
        distanceKm: Number(dist.toFixed(1)),
        estimatedCost: rawTag === 'museum' || rawTag === 'gallery' ? 200 : 0,
        visitDurationMinutes: rawTag === 'museum' ? 90 : 60,
        isIndoorAlternative: rawTag === 'museum' || rawTag === 'gallery',
        source: 'openstreetmap-overpass',
      });
    }

    return results.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 14);
  } catch {
    return [];
  }
}

function mapTagToCategory(tag) {
  if (['waterfall', 'peak', 'park', 'garden'].includes(tag)) return 'Nature';
  if (tag === 'beach') return 'Beaches';
  if (['fort', 'monument', 'ruins', 'memorial'].includes(tag)) return 'History';
  if (['museum', 'gallery'].includes(tag)) return 'Culture';
  if (tag === 'viewpoint') return 'Photography';
  return 'Sightseeing';
}

const NON_TOURIST_WIKI_PATTERN =
  /\b(school|college|hospital|university|institute|clinic|medical|railway station|airport|ward|constituency|district|tehsil|block|municipality)\b/i;

export async function fetchWikipediaGroundedPlaces(lat, lng, radiusMeters = 10000, limit = 18) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${lat}|${lng}&ggsradius=${Math.min(radiusMeters, 10000)}&ggslimit=${limit}&prop=pageimages|extracts|coordinates&piprop=thumbnail&pithumbsize=640&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;
    const res = await fetch(url, {
      headers: { 'User-Agent': env.nominatimUserAgent },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});

    return pages
      .filter(
        (p) =>
          p.title &&
          !NON_TOURIST_WIKI_PATTERN.test(p.title) &&
          Array.isArray(p.coordinates) &&
          p.coordinates[0]
      )
      .map((p) => {
        const coord = p.coordinates[0];
        const dist = haversineKm({ lat, lng }, { lat: coord.lat, lng: coord.lon });
        return {
          name: p.title,
          category: 'Culture',
          description: (p.extract || `Notable landmark near ${p.title}.`).slice(0, 180),
          imageUrl: p.thumbnail?.source || '',
          coordinates: { lat: coord.lat, lng: coord.lon },
          distanceKm: Number(dist.toFixed(1)),
          estimatedCost: 150,
          visitDurationMinutes: 75,
          isIndoorAlternative: false,
          source: 'wikipedia-geosearch',
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  } catch {
    return [];
  }
}

export async function fetchGroundedPlaces(lat, lng) {
  const [wikiPlaces, osmPlaces] = await Promise.all([
    fetchWikipediaGroundedPlaces(lat, lng, 10000, 18),
    findNearbyAttractions(lat, lng, 18000),
  ]);

  const wikiThumbByName = new Map(
    wikiPlaces
      .filter((w) => w.imageUrl)
      .map((w) => [w.name.toLowerCase().trim(), w.imageUrl])
  );

  const combined = [];
  const seen = new Set();

  // Prioritize verified OpenStreetMap tourism/historic/nature attractions first, enriched with Wiki thumbnails
  for (const place of [...osmPlaces, ...wikiPlaces]) {
    const key = place.name.toLowerCase().trim();
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push({
      ...place,
      imageUrl: place.imageUrl || wikiThumbByName.get(key) || '',
    });
  }

  return combined;
}
