import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { asyncHandler } from '../middleware/asyncHandler';
import { llmLimiter } from '../middleware/rateLimit';
import {
  getAdminRequestById,
  listAllRequests,
  retryAdminRequestAnalysis,
} from '../controllers/admin.controller';

const router = Router();

router.use(authenticate, requireRole(Role.EMPLOYEE, Role.DEMO_EMPLOYEE));

router.get('/requests', asyncHandler(listAllRequests));
router.get('/requests/:id', asyncHandler(getAdminRequestById));
router.post('/requests/:id/retry-analysis', llmLimiter, asyncHandler(retryAdminRequestAnalysis));

export default router;
