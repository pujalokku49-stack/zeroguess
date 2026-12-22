import { Request, Response } from 'express';
import { BriefStatus, QuestionStatus, RequestStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';

export const answerQuestionSchema = z.object({
  answerText: z
    .string()
    .trim()
    .min(2, 'Answer must be at least 2 characters')
    .max(2000, 'Answer must be under 2000 characters'),
});

export async function listPendingQuestions(req: Request, res: Response): Promise<void> {
  const clientId = req.user!.userId;

  const questions = await prisma.clarificationQuestion.findMany({
    where: {
      askedById: { not: null },
      status: QuestionStatus.PENDING,
      brief: {
        request: {
          clientId,
          ...(req.user?.role === Role.DEMO_CLIENT ? { isDemo: true } : {}),
        },
      },
    },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      question: true,
      relatedItemId: true,
      status: true,
      createdAt: true,
      askedBy: {
        select: { id: true, name: true },
      },
      brief: {
        select: {
          id: true,
          version: true,
          request: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
        },
      },
    },
  });

  res.json({
    questions: questions.map((q) => ({
      id: q.id,
      question: q.question,
      relatedItemId: q.relatedItemId,
      status: q.status,
      createdAt: q.createdAt,
      askedBy: q.askedBy,
      briefId: q.brief.id,
      briefVersion: q.brief.version,
      request: q.brief.request,
    })),
  });
}

export async function answerQuestion(req: Request, res: Response): Promise<void> {
  const clientId = req.user!.userId;
  const questionId = String(req.params.id);
  const { answerText } = req.body as z.infer<typeof answerQuestionSchema>;

  const question = await prisma.clarificationQuestion.findFirst({
    where: {
      id: questionId,
      askedById: { not: null },
      brief: {
        request: {
          clientId,
          ...(req.user?.role === Role.DEMO_CLIENT ? { isDemo: true } : {}),
        },
      },
    },
    include: {
      response: true,
      brief: {
        select: {
          id: true,
          requestId: true,
          status: true,
        },
      },
    },
  });

  if (!question) {
    res.status(404).json({ error: 'Clarification question not found' });
    return;
  }

  if (question.status === QuestionStatus.ANSWERED || question.response) {
    res.status(409).json({ error: 'This question has already been answered' });
    return;
  }

  const result = await prisma.$transaction(async (tx) => {
    const response = await tx.clarificationResponse.create({
      data: {
        questionId: question.id,
        answerText,
      },
    });

    await tx.clarificationQuestion.update({
      where: { id: question.id },
      data: { status: QuestionStatus.ANSWERED },
    });

    const remainingPending = await tx.clarificationQuestion.count({
      where: {
        briefId: question.brief.id,
        askedById: { not: null },
        status: QuestionStatus.PENDING,
      },
    });

    let updatedRequestStatus: RequestStatus | null = null;
    if (remainingPending === 0 && question.brief.status !== BriefStatus.APPROVED) {
      await tx.brief.update({
        where: { id: question.brief.id },
        data: { status: BriefStatus.READY_FOR_REVIEW },
      });
      await tx.projectRequest.update({
        where: { id: question.brief.requestId },
        data: { status: RequestStatus.UNDER_REVIEW },
      });
      updatedRequestStatus = RequestStatus.UNDER_REVIEW;
    }

    return { response, remainingPending, updatedRequestStatus };
  });

  res.status(201).json({
    response: result.response,
    remainingPending: result.remainingPending,
    requestStatus: result.updatedRequestStatus,
  });
}
