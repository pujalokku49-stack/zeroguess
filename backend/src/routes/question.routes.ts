import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { asyncHandler } from '../middleware/asyncHandler';
import { validateBody } from '../middleware/validate';
import {
  answerQuestion,
  answerQuestionSchema,
  listPendingQuestions,
} from '../controllers/question.controller';

const router = Router();

router.use(authenticate, requireRole(Role.CLIENT, Role.DEMO_CLIENT));

router.get('/pending', asyncHandler(listPendingQuestions));
router.post('/:id/answer', validateBody(answerQuestionSchema), asyncHandler(answerQuestion));

export default router;
