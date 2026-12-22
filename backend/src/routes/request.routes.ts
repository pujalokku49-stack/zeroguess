import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { asyncHandler } from '../middleware/asyncHandler';
import { validateBody } from '../middleware/validate';
import { llmLimiter } from '../middleware/rateLimit';
import {
  createRequest,
  createRequestSchema,
  getOwnRequestById,
  listOwnRequests,
  retryOwnAnalysis,
} from '../controllers/request.controller';

const router = Router();

router.use(authenticate, requireRole(Role.CLIENT, Role.DEMO_CLIENT));

router.post('/', llmLimiter, validateBody(createRequestSchema), asyncHandler(createRequest));
router.get('/', asyncHandler(listOwnRequests));
router.get('/:id', asyncHandler(getOwnRequestById));
router.post('/:id/retry-analysis', llmLimiter, asyncHandler(retryOwnAnalysis));

export default router;
