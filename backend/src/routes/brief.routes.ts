import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { asyncHandler } from '../middleware/asyncHandler';
import { validateBody } from '../middleware/validate';
import { llmLimiter } from '../middleware/rateLimit';
import {
  approveBrief,
  reanalyzeBrief,
  sendClarificationQuestions,
  sendQuestionsSchema,
  updateBriefContent,
  updateBriefSchema,
} from '../controllers/admin.controller';

const router = Router();

router.use(authenticate, requireRole(Role.EMPLOYEE, Role.DEMO_EMPLOYEE));

router.put('/:id', validateBody(updateBriefSchema), asyncHandler(updateBriefContent));
router.post(
  '/:id/questions/send',
  validateBody(sendQuestionsSchema),
  asyncHandler(sendClarificationQuestions)
);
router.post('/:id/reanalyze', llmLimiter, asyncHandler(reanalyzeBrief));
router.post('/:id/approve', asyncHandler(approveBrief));

export default router;
