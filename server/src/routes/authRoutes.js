import { Router } from 'express';
import { getMe, login, logout, register } from '../controllers/authController.js';
import { protect, requireDatabase } from '../middleware/auth.js';
import { validateLogin, validateRegister } from '../middleware/validate.js';

const router = Router();

router.post('/register', requireDatabase, validateRegister, register);
router.post('/login', requireDatabase, validateLogin, login);
router.post('/logout', logout);
router.get('/me', requireDatabase, protect, getMe);

export default router;
