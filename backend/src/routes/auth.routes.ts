import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { authLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import { login, loginSchema, me, register, registerSchema } from '../controllers/auth.controller';

const router = Router();

router.post('/register', authLimiter, validateBody(registerSchema), asyncHandler(register));
router.post('/login', authLimiter, validateBody(loginSchema), asyncHandler(login));
router.get('/me', authenticate, asyncHandler(me));

export default router;
