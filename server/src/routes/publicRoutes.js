import { Router } from 'express';
import {
  generateStatelessPacking,
  getMunnarDemo,
  getPublicNearby,
  getPublicWeather,
  getSharedTrip,
  optimizeStatelessRoute,
  previewGeneratedTrip,
  previewRegenerateDay,
  previewStatelessReplan,
} from '../controllers/publicController.js';

const router = Router();

router.get('/demo/munnar', getMunnarDemo);
router.post('/trips/preview', previewGeneratedTrip);
router.post('/trips/preview-regenerate', previewRegenerateDay);
router.post('/trips/replan-preview', previewStatelessReplan);
router.post('/packing/generate', generateStatelessPacking);
router.post('/routes/optimize', optimizeStatelessRoute);
router.get('/nearby', getPublicNearby);
router.get('/weather', getPublicWeather);
router.get('/shared/:shareSlug', getSharedTrip);

export default router;
