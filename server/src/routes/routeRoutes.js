import { Router } from 'express';
import { optimizeRouteEndpoint } from '../controllers/routeController.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

const router = Router();
const routeOptimizeLimiter = createRateLimiter({ windowMs: 60_000, max: 45 });

router.post('/optimize', routeOptimizeLimiter, optimizeRouteEndpoint);

export default router;
