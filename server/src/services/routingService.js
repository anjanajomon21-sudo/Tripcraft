import { env } from '../config/env.js';
import { geocodeLocation, haversineKm } from './geocodingService.js';

const routeResponseCache = new Map();

function parseTimeWindow(openingHours) {
  if (!openingHours || typeof openingHours !== 'string') return null;
  const match = openingHours.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return {
    openMin: Number(match[1]) * 60 + Number(match[2]),
    closeMin: Number(match[3]) * 60 + Number(match[4]),
  };
}

function formatClockMinutes(totalMinutes) {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(clamped / 60);
  const mins = clamped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

function buildSequenceCost(seq, places, durMatrix, startClockMinutes = 480) {
  let totalCost = 0;
  let currentClock = startClockMinutes;

  for (let i = 0; i < seq.length; i++) {
    const place = places[seq[i]];
    if (i > 0) {
      const prev = places[seq[i - 1]];
      const travelSec = durMatrix[seq[i - 1]][seq[i]];
      totalCost += travelSec;
      currentClock += travelSec / 60;

      // Mild bonus/penalty to keep stops in the same nearbyCluster grouped together
      if (
        place.nearbyCluster &&
        prev.nearbyCluster &&
        place.nearbyCluster.toLowerCase() !== prev.nearbyCluster.toLowerCase()
      ) {
        totalCost += 240; // 4 min cluster-switch bias to group nearby sights
      }
    }

    const window = parseTimeWindow(place.openingHours);
    if (window) {
      if (currentClock < window.openMin) {
        totalCost += (window.openMin - currentClock) * 45;
      } else if (currentClock > window.closeMin - 30) {
        totalCost += (currentClock - (window.closeMin - 30)) * 90;
      }
    }

    currentClock += Number(place.visitDurationMinutes) || 75;
  }

  return totalCost;
}

function twoOptOptimize(orderIndices, places, durMatrix) {
  if (orderIndices.length < 4) return orderIndices;
  const route = [...orderIndices];
  let improved = true;

  while (improved) {
    improved = false;
    const currentBest = buildSequenceCost(route, places, durMatrix);

    for (let i = 1; i < route.length - 2; i++) {
      for (let k = i + 1; k < route.length - 1; k++) {
        const candidate = [
          ...route.slice(0, i),
          ...route.slice(i, k + 1).reverse(),
          ...route.slice(k + 1),
        ];
        if (buildSequenceCost(candidate, places, durMatrix) + 1e-6 < currentBest) {
          route.splice(0, route.length, ...candidate);
          improved = true;
          break;
        }
      }
      if (improved) break;
    }
  }
  return route;
}

function nearestNeighborAndTwoOpt(places, durMatrix) {
  const n = places.length;
  if (n <= 2) return places.map((_, i) => i);

  const visited = new Set([0]);
  const order = [0];

  while (order.length < n) {
    const last = order[order.length - 1];
    const lastCluster = (places[last].nearbyCluster || '').toLowerCase();
    let bestIdx = -1;
    let bestScore = Infinity;

    for (let i = 0; i < n; i++) {
      if (visited.has(i)) continue;
      let score = durMatrix[last][i];
      const candCluster = (places[i].nearbyCluster || '').toLowerCase();
      if (lastCluster && candCluster && lastCluster !== candCluster) {
        score += 240;
      }
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;
    visited.add(bestIdx);
    order.push(bestIdx);
  }

  return twoOptOptimize(order, places, durMatrix);
}

async function fetchWithRetry(url, options = {}, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(7000),
      });
      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`Routing service returned HTTP ${res.status}`);
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
          continue;
        }
        throw lastError;
      }
      if (!res.ok) {
        throw new Error(`Routing service returned HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function fetchOsrmTable(places) {
  const coords = places.map((p) => `${p.coordinates.lng},${p.coordinates.lat}`).join(';');
  const url = `${env.osrmBaseUrl}/table/v1/driving/${coords}?annotations=distance,duration`;
  const data = await fetchWithRetry(url);
  if (data.code !== 'Ok' || !Array.isArray(data.distances) || !Array.isArray(data.durations)) {
    throw new Error('Invalid OSRM table response');
  }
  return {
    distances: data.distances,
    durations: data.durations,
  };
}

async function fetchOsrmRoute(orderedPlaces) {
  const coords = orderedPlaces.map((p) => `${p.coordinates.lng},${p.coordinates.lat}`).join(';');
  const url = `${env.osrmBaseUrl}/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=false`;
  const data = await fetchWithRetry(url);
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error('Invalid OSRM route response');
  }

  const route = data.routes[0];
  return {
    geometry: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    totalDistanceKm: Number((route.distance / 1000).toFixed(1)),
    totalDurationMinutes: Math.max(1, Math.round(route.duration / 60)),
    legs: route.legs || [],
    provider: 'osrm',
  };
}

async function fetchOrsMatrixAndRoute(places, orderedIndices) {
  if (!env.openRouteServiceApiKey) {
    throw new Error('OpenRouteService API key is not configured');
  }
  const locations = places.map((p) => [p.coordinates.lng, p.coordinates.lat]);
  const matrixData = await fetchWithRetry(
    'https://api.openrouteservice.org/v2/matrix/driving-car',
    {
      method: 'POST',
      headers: {
        Authorization: env.openRouteServiceApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        locations,
        metrics: ['distance', 'duration'],
      }),
    },
    1
  );

  const orderedLocations = orderedIndices.map((idx) => locations[idx]);
  const dirData = await fetchWithRetry(
    'https://api.openrouteservice.org/v2/directions/driving-car/geojson',
    {
      method: 'POST',
      headers: {
        Authorization: env.openRouteServiceApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ coordinates: orderedLocations }),
    },
    1
  );

  const feat = dirData.features?.[0];
  const summary = feat?.properties?.summary;
  return {
    distances: matrixData.distances,
    durations: matrixData.durations,
    geometry: (feat?.geometry?.coordinates || []).map(([lng, lat]) => [lat, lng]),
    totalDistanceKm: summary ? Number((summary.distance / 1000).toFixed(1)) : null,
    totalDurationMinutes: summary ? Math.max(1, Math.round(summary.duration / 60)) : null,
    legs: feat?.properties?.segments || [],
    provider: 'openrouteservice',
  };
}

async function ensureCoordinates(places, destinationHint = '') {
  return Promise.all(
    places.map(async (place) => {
      if (
        Number.isFinite(Number(place.coordinates?.lat)) &&
        Number.isFinite(Number(place.coordinates?.lng))
      ) {
        return {
          ...place,
          coordinates: {
            lat: Number(place.coordinates.lat),
            lng: Number(place.coordinates.lng),
          },
        };
      }

      const geo = await geocodeLocation(
        destinationHint ? `${place.name}, ${destinationHint}` : place.name
      );
      return {
        ...place,
        coordinates: geo ? { lat: geo.lat, lng: geo.lng } : null,
      };
    })
  );
}

function buildScheduleWithArrivalTimes(orderedPlaces, legs, startClockMinutes = 480) {
  let clock = startClockMinutes;
  return orderedPlaces.map((place, idx) => {
    if (idx > 0) {
      const legMin = legs[idx - 1]
        ? Math.max(1, Math.round((legs[idx - 1].duration || 0) / 60))
        : 15;
      clock += legMin;
    }
    const arrival = formatClockMinutes(clock);
    clock += Number(place.visitDurationMinutes) || 75;
    return {
      ...place,
      recommendedTime: place.recommendedTime || arrival,
      estimatedArrivalTime: arrival,
    };
  });
}

export async function optimizeDayRoute(rawPlaces, options = {}) {
  const { preserveOrder = false, destinationHint = '' } = options;

  if (!Array.isArray(rawPlaces) || rawPlaces.length === 0) {
    return {
      orderedPlaces: [],
      totalDistanceKm: 0,
      totalDurationMinutes: 0,
      originalDistanceKm: 0,
      originalDurationMinutes: 0,
      distanceSavedKm: 0,
      timeSavedMinutes: 0,
      geometry: [],
      originalGeometry: [],
      segments: [],
      provider: 'none',
      roadDataUnavailable: false,
      warning: '',
    };
  }

  const geocodedPlaces = await ensureCoordinates(rawPlaces, destinationHint);
  const places = geocodedPlaces.filter((p) => p.coordinates !== null);

  if (places.length === 0) {
    return {
      orderedPlaces: rawPlaces,
      totalDistanceKm: null,
      totalDurationMinutes: null,
      originalDistanceKm: null,
      originalDurationMinutes: null,
      distanceSavedKm: 0,
      timeSavedMinutes: 0,
      geometry: [],
      originalGeometry: [],
      segments: [],
      provider: 'unavailable',
      roadDataUnavailable: true,
      warning: 'Could not resolve coordinates for stops.',
    };
  }

  if (places.length === 1) {
    return {
      orderedPlaces: places,
      totalDistanceKm: 0,
      totalDurationMinutes: 0,
      originalDistanceKm: 0,
      originalDurationMinutes: 0,
      distanceSavedKm: 0,
      timeSavedMinutes: 0,
      geometry: [[places[0].coordinates.lat, places[0].coordinates.lng]],
      originalGeometry: [[places[0].coordinates.lat, places[0].coordinates.lng]],
      segments: [],
      provider: 'single-stop',
      roadDataUnavailable: false,
      warning: '',
    };
  }

  const cacheKey = `${preserveOrder ? 'keep' : 'opt'}|${places
    .map((p) => `${p.coordinates.lat.toFixed(4)},${p.coordinates.lng.toFixed(4)}`)
    .join(';')}`;
  if (routeResponseCache.has(cacheKey)) {
    const cached = routeResponseCache.get(cacheKey);
    return {
      ...cached,
      orderedPlaces: cached.orderedIndices.map((idx, pos) => ({
        ...places[idx],
        estimatedArrivalTime: cached.arrivals[pos],
      })),
    };
  }

  try {
    const table = await fetchOsrmTable(places);
    const orderedIndices = preserveOrder
      ? places.map((_, i) => i)
      : nearestNeighborAndTwoOpt(places, table.durations);

    const orderedPlaces = orderedIndices.map((idx) => places[idx]);

    const [optimizedRoute, originalRoute] = await Promise.all([
      fetchOsrmRoute(orderedPlaces),
      preserveOrder ? null : fetchOsrmRoute(places).catch(() => null),
    ]);

    const origDistKm = originalRoute
      ? originalRoute.totalDistanceKm
      : optimizedRoute.totalDistanceKm;
    const origDurMin = originalRoute
      ? originalRoute.totalDurationMinutes
      : optimizedRoute.totalDurationMinutes;

    const distanceSavedKm = Math.max(
      0,
      Number((origDistKm - optimizedRoute.totalDistanceKm).toFixed(1))
    );
    const timeSavedMinutes = Math.max(0, origDurMin - optimizedRoute.totalDurationMinutes);

    const scheduledPlaces = buildScheduleWithArrivalTimes(orderedPlaces, optimizedRoute.legs);
    const segments = scheduledPlaces.slice(0, -1).map((place, idx) => {
      const nextPlace = scheduledPlaces[idx + 1];
      const leg = optimizedRoute.legs[idx];
      return {
        fromPlaceId: place._id,
        toPlaceId: nextPlace._id,
        fromName: place.name,
        toName: nextPlace.name,
        distanceKm: leg ? Number((leg.distance / 1000).toFixed(1)) : null,
        durationMinutes: leg ? Math.max(1, Math.round(leg.duration / 60)) : null,
      };
    });

    const payload = {
      orderedPlaces: scheduledPlaces,
      totalDistanceKm: optimizedRoute.totalDistanceKm,
      totalDurationMinutes: optimizedRoute.totalDurationMinutes,
      originalDistanceKm: origDistKm,
      originalDurationMinutes: origDurMin,
      distanceSavedKm,
      timeSavedMinutes,
      geometry: optimizedRoute.geometry,
      originalGeometry: originalRoute?.geometry || optimizedRoute.geometry,
      segments,
      provider: 'osrm',
      roadDataUnavailable: false,
      warning: '',
    };

    routeResponseCache.set(cacheKey, {
      ...payload,
      orderedIndices,
      arrivals: scheduledPlaces.map((p) => p.estimatedArrivalTime),
    });

    return payload;
  } catch (osrmErr) {
    // Try OpenRouteService secondary road API if configured
    if (env.openRouteServiceApiKey) {
      try {
        const roughDur = places.map((a) =>
          places.map((b) => haversineKm(a.coordinates, b.coordinates) * 120)
        );
        const orderedIndices = preserveOrder
          ? places.map((_, i) => i)
          : nearestNeighborAndTwoOpt(places, roughDur);
        const ors = await fetchOrsMatrixAndRoute(places, orderedIndices);
        const orderedPlaces = orderedIndices.map((idx) => places[idx]);

        return {
          orderedPlaces,
          totalDistanceKm: ors.totalDistanceKm,
          totalDurationMinutes: ors.totalDurationMinutes,
          originalDistanceKm: ors.totalDistanceKm,
          originalDurationMinutes: ors.totalDurationMinutes,
          distanceSavedKm: 0,
          timeSavedMinutes: 0,
          geometry: ors.geometry,
          originalGeometry: ors.geometry,
          segments: orderedPlaces.slice(0, -1).map((p, idx) => ({
            fromPlaceId: p._id,
            toPlaceId: orderedPlaces[idx + 1]._id,
            fromName: p.name,
            toName: orderedPlaces[idx + 1].name,
            distanceKm: ors.legs[idx]?.distance ? Number((ors.legs[idx].distance / 1000).toFixed(1)) : null,
            durationMinutes: ors.legs[idx]?.duration ? Math.round(ors.legs[idx].duration / 60) : null,
          })),
          provider: 'openrouteservice',
          roadDataUnavailable: false,
          warning: '',
        };
      } catch {
        // Fall through to unavailable fallback
      }
    }

    // Never return straight-line distance as road distance when road APIs fail
    const roughMatrix = places.map((a) =>
      places.map((b) => haversineKm(a.coordinates, b.coordinates) * 120)
    );
    const orderedIndices = preserveOrder
      ? places.map((_, i) => i)
      : nearestNeighborAndTwoOpt(places, roughMatrix);
    const orderedPlaces = orderedIndices.map((idx) => places[idx]);

    return {
      orderedPlaces,
      totalDistanceKm: null,
      totalDurationMinutes: null,
      originalDistanceKm: null,
      originalDurationMinutes: null,
      distanceSavedKm: 0,
      timeSavedMinutes: 0,
      geometry: [],
      originalGeometry: [],
      segments: [],
      provider: 'unavailable',
      roadDataUnavailable: true,
      warning: `Road routing API unavailable (${osrmErr.message}). Stop sequence grouped spatially; road distances will update once OSRM/ORS responds.`,
    };
  }
}
