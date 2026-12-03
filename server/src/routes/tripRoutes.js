import { Router } from 'express';
import {
  addExpense,
  addPlaceToDay,
  applyDynamicReplan,
  deleteExpense,
  deletePlace,
  deleteTrip,
  generateTrip,
  getTripById,
  getTripNearbyAttractions,
  getTripWeather,
  listTrips,
  optimizeDay,
  previewDynamicReplan,
  regenerateDay,
  regenerateEntireItinerary,
  regeneratePackingList,
  reorderDayPlaces,
  seedMunnarDemo,
  updatePlace,
  updateTrip,
} from '../controllers/tripController.js';
import { protect, requireDatabase } from '../middleware/auth.js';
import {
  validateObjectId,
  validateTripCreate,
  validateTripUpdate,
} from '../middleware/validate.js';

const router = Router();

router.use(requireDatabase, protect);

router.get('/', listTrips);
router.post('/', validateTripCreate, generateTrip);
router.post('/generate', validateTripCreate, generateTrip);
router.post('/seed-demo', seedMunnarDemo);

router.get('/:id', validateObjectId('id'), getTripById);
router.put('/:id', validateObjectId('id'), validateTripUpdate, updateTrip);
router.patch('/:id', validateObjectId('id'), validateTripUpdate, updateTrip);
router.delete('/:id', validateObjectId('id'), deleteTrip);

router.post('/:id/regenerate', validateObjectId('id'), regenerateEntireItinerary);
router.post('/:id/days/:dayNumber/regenerate', validateObjectId('id'), regenerateDay);
router.post('/:id/days/:dayNumber/replan-preview', validateObjectId('id'), previewDynamicReplan);
router.put('/:id/days/:dayNumber/replan-apply', validateObjectId('id'), applyDynamicReplan);
router.post('/:id/days/:dayNumber/optimize', validateObjectId('id'), optimizeDay);
router.put('/:id/days/:dayNumber/reorder', validateObjectId('id'), reorderDayPlaces);
router.post('/:id/packing/generate', validateObjectId('id'), regeneratePackingList);

router.post('/:id/places', validateObjectId('id'), addPlaceToDay);
router.put('/:id/places/:placeId', validateObjectId('id'), validateObjectId('placeId'), updatePlace);
router.delete('/:id/places/:placeId', validateObjectId('id'), validateObjectId('placeId'), deletePlace);

router.post('/:id/expenses', validateObjectId('id'), addExpense);
router.delete('/:id/expenses/:expenseId', validateObjectId('id'), validateObjectId('expenseId'), deleteExpense);

router.get('/:id/nearby', validateObjectId('id'), getTripNearbyAttractions);
router.get('/:id/weather', validateObjectId('id'), getTripWeather);

export default router;
