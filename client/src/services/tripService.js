import { apiRequest } from './api';

export const tripService = {
  // Public / Demo endpoints
  getMunnarDemo: () => apiRequest('/public/demo/munnar'),
  previewTrip: (payload) =>
    apiRequest('/public/trips/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  previewRegenerateDay: (payload) =>
    apiRequest('/public/trips/preview-regenerate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  previewStatelessReplan: (payload) =>
    apiRequest('/public/trips/replan-preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateStatelessPacking: (payload) =>
    apiRequest('/public/packing/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  optimizeRouteStateless: (places, options = {}) =>
    apiRequest('/routes/optimize', {
      method: 'POST',
      body: JSON.stringify({ places, ...options }),
    }),
  optimizeRoutePersisted: (payload) =>
    apiRequest('/routes/optimize', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPublicNearby: (lat, lng, excludeNames = []) =>
    apiRequest(
      `/public/nearby?lat=${lat}&lng=${lng}&exclude=${encodeURIComponent(excludeNames.join(','))}`
    ),
  getPublicWeather: (lat, lng, days = 3) =>
    apiRequest(`/public/weather?lat=${lat}&lng=${lng}&days=${days}`),
  getSharedTrip: (shareSlug) => apiRequest(`/public/shared/${shareSlug}`),

  // Authenticated MongoDB endpoints
  listTrips: () => apiRequest('/trips'),
  getTrip: (id) => apiRequest(`/trips/${id}`),
  generateTrip: (payload) =>
    apiRequest('/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  seedMunnarDemo: () => apiRequest('/trips/seed-demo', { method: 'POST' }),
  updateTrip: (id, payload) =>
    apiRequest(`/trips/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteTrip: (id) => apiRequest(`/trips/${id}`, { method: 'DELETE' }),
  regenerateAll: (id) => apiRequest(`/trips/${id}/regenerate`, { method: 'POST' }),
  regenerateDay: (id, dayNumber, payload = {}) =>
    apiRequest(`/trips/${id}/days/${dayNumber}/regenerate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  previewReplan: (id, dayNumber, reason = 'auto') =>
    apiRequest(`/trips/${id}/days/${dayNumber}/replan-preview`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  applyReplan: (id, dayNumber, payload) =>
    apiRequest(`/trips/${id}/days/${dayNumber}/replan-apply`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  regeneratePacking: (id) =>
    apiRequest(`/trips/${id}/packing/generate`, { method: 'POST' }),
  optimizeDay: (id, dayNumber) =>
    apiRequest(`/trips/${id}/days/${dayNumber}/optimize`, { method: 'POST' }),
  reorderDay: (id, dayNumber, orderedPlaceIds) =>
    apiRequest(`/trips/${id}/days/${dayNumber}/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ orderedPlaceIds }),
    }),
  addPlace: (id, payload) =>
    apiRequest(`/trips/${id}/places`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePlace: (id, placeId, payload) =>
    apiRequest(`/trips/${id}/places/${placeId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deletePlace: (id, placeId) =>
    apiRequest(`/trips/${id}/places/${placeId}`, { method: 'DELETE' }),
  addExpense: (id, payload) =>
    apiRequest(`/trips/${id}/expenses`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteExpense: (id, expenseId) =>
    apiRequest(`/trips/${id}/expenses/${expenseId}`, { method: 'DELETE' }),
  getNearby: (id, lat, lng) => apiRequest(`/trips/${id}/nearby?lat=${lat}&lng=${lng}`),
  getWeather: (id) => apiRequest(`/trips/${id}/weather`),
};
