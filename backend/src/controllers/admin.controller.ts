import { Request, Response } from 'express';
import { BriefStatus, ChangeSource, Prisma, QuestionStatus, RequestStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { computeCompletenessScore } from '../lib/completeness';
import { reanalyzeWithAnswers } from '../llm/analyzer';
import { LLMAnalysisError } from '../llm/provider';
import { BriefContent, briefContentSchema } from '../llm/schemas';
import { runAndStoreInitialAnalysis } from './request.controller';

export const updateBriefSchema = z.object({
  content: briefContentSchema,
});

export const sendQuestionsSchema = z
  .object({
    questionIds: z.array(z.string().uuid()).optional().default([]),
    customQuestions: z
      .array(
        z.object({
          question: z.string().trim().min(5).max(500),
          relatedItemId: z.string().trim().min(1).max(64).default('general'),
        })
      )
      .optional()
      .default([]),
  })
  .refine((data) => data.questionIds.length > 0 || data.customQuestions.length > 0, {
    message: 'Select at least one suggested question or add a custom question to send.',
  });

export async function listAllRequests(req: Request, res: Response): Promise<void> {
  const statusQuery = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const validStatuses = Object.values(RequestStatus) as string[];
  const statusFilter =
    statusQuery && validStatuses.includes(statusQuery)
      ? (statusQuery as RequestStatus)
      : undefined;

  const requests = await prisma.projectRequest.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(req.user?.role === Role.DEMO_EMPLOYEE ? { isDemo: true } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      originalText: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      client: {
        select: { id: true, name: true, email: true },
      },
      briefs: {
        orderBy: { version: 'desc' },
        take: 1,
        select: {
          id: true,
          version: true,
          status: true,
          content: true,
          approvedAt: true,
          _count: {
            select: {
              questions: {
                where: { askedById: { not: null }, status: QuestionStatus.ANSWERED },
              },
            },
          },
        },
      },
    },
  });

  res.json({
    requests: requests.map((r) => {
      const latestBrief = r.briefs[0] ?? null;
      const completeness = latestBrief
        ? computeCompletenessScore(latestBrief.content as unknown as BriefContent).score
        : 0;
      return {
        id: r.id,
        title: r.title,
        originalText: r.originalText,
        status: r.status,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        client: r.client,
        latestBrief: latestBrief
          ? {
              id: latestBrief.id,
              version: latestBrief.version,
              status: latestBrief.status,
              approvedAt: latestBrief.approvedAt,
              answeredQuestionsCount: latestBrief._count.questions,
              completenessScore: completeness,
            }
          : null,
      };
    }),
  });
}

export async function getAdminRequestById(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);

  const request = await prisma.projectRequest.findFirst({
    where: {
      id,
      ...(req.user?.role === Role.DEMO_EMPLOYEE ? { isDemo: true } : {}),
    },
    include: {
      client: {
        select: { id: true, name: true, email: true },
      },
      briefs: {
        orderBy: { version: 'desc' },
        include: {
          approvedBy: {
            select: { id: true, name: true, email: true },
          },
          createdBy: {
            select: { id: true, name: true },
          },
          questions: {
            orderBy: { createdAt: 'asc' },
            include: {
              askedBy: {
                select: { id: true, name: true },
              },
              response: true,
            },
          },
        },
      },
    },
  });

  if (!request) {
    res.status(404).json({ error: 'Project request not found' });
    return;
  }

  res.json({ request });
}

export async function updateBriefContent(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);
  const { content } = req.body as z.infer<typeof updateBriefSchema>;

  const brief = await prisma.brief.findUnique({
    where: { id: briefId },
    select: { id: true, status: true, request: { select: { isDemo: true } } },
  });

  if (!brief || (req.user?.role === Role.DEMO_EMPLOYEE && !brief.request.isDemo)) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  if (brief.status === BriefStatus.APPROVED) {
    res.status(409).json({ error: 'Approved briefs cannot be edited.' });
    return;
  }

  const updated = await prisma.brief.update({
    where: { id: briefId },
    data: {
      content: content as unknown as Prisma.InputJsonValue,
    },
  });

  res.json({ brief: updated });
}

export async function sendClarificationQuestions(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);
  const employeeId = req.user!.userId;
  const { questionIds, customQuestions } = req.body as z.infer<typeof sendQuestionsSchema>;

  const brief = await prisma.brief.findUnique({
    where: { id: briefId },
    select: {
      id: true,
      requestId: true,
      status: true,
      request: { select: { isDemo: true } },
    },
  });

  if (!brief || (req.user?.role === Role.DEMO_EMPLOYEE && !brief.request.isDemo)) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  if (brief.status === BriefStatus.APPROVED) {
    res.status(409).json({ error: 'Cannot send questions on an already approved brief.' });
    return;
  }

  const sentCount = await prisma.$transaction(async (tx) => {
    let total = 0;

    if (questionIds.length > 0) {
      const updated = await tx.clarificationQuestion.updateMany({
        where: {
          id: { in: questionIds },
          briefId: brief.id,
          askedById: null,
        },
        data: {
          askedById: employeeId,
        },
      });
      total += updated.count;
    }

    if (customQuestions.length > 0) {
      await tx.clarificationQuestion.createMany({
        data: customQuestions.map((cq) => ({
          briefId: brief.id,
          question: cq.question,
          relatedItemId: cq.relatedItemId,
          status: QuestionStatus.PENDING,
          askedById: employeeId,
        })),
      });
      total += customQuestions.length;
    }

    if (total > 0) {
      await tx.brief.update({
        where: { id: brief.id },
        data: { status: BriefStatus.AWAITING_CLIENT },
      });

      await tx.projectRequest.update({
        where: { id: brief.requestId },
        data: { status: RequestStatus.AWAITING_CLIENT },
      });
    }

    return total;
  });

  if (sentCount === 0) {
    res.status(400).json({ error: 'No matching unsent questions were found to send.' });
    return;
  }

  const updatedQuestions = await prisma.clarificationQuestion.findMany({
    where: { briefId: brief.id },
    orderBy: { createdAt: 'asc' },
    include: {
      askedBy: { select: { id: true, name: true } },
      response: true,
    },
  });

  res.json({
    message: `Sent ${sentCount} clarification question(s) to the client.`,
    sentCount,
    questions: updatedQuestions,
    requestStatus: RequestStatus.AWAITING_CLIENT,
  });
}

export async function reanalyzeBrief(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);

  const brief = await prisma.brief.findUnique({
    where: { id: briefId },
    include: {
      request: {
        include: {
          briefs: {
            orderBy: { version: 'desc' },
            include: {
              questions: {
                where: {
                  status: QuestionStatus.ANSWERED,
                  response: { isNot: null },
                },
                include: { response: true },
              },
            },
          },
        },
      },
    },
  });

  if (!brief) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  if (req.user?.role === Role.DEMO_EMPLOYEE && !brief.request.isDemo) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  if (brief.status === BriefStatus.APPROVED) {
    res.status(409).json({ error: 'Cannot re-analyze an already approved brief.' });
    return;
  }

  const qaPairs = brief.request.briefs.flatMap((b) =>
    b.questions
      .filter((q) => q.response !== null)
      .map((q) => ({
        question: q.question,
        answerText: q.response!.answerText,
        relatedItemId: q.relatedItemId,
      }))
  );

  if (qaPairs.length === 0) {
    res.status(400).json({
      error: 'No answered clarification questions yet. Wait for the client to answer before re-analyzing.',
    });
    return;
  }

  try {
    const previousContent = brief.content as unknown as BriefContent;
    const result = await reanalyzeWithAnswers(
      brief.request.originalText,
      previousContent,
      qaPairs
    );

    const highestVersion = brief.request.briefs[0]?.version ?? brief.version;
    const nextVersion = highestVersion + 1;

    const createdBrief = await prisma.$transaction(async (tx) => {
      const newBrief = await tx.brief.create({
        data: {
          requestId: brief.requestId,
          version: nextVersion,
          content: result.brief as unknown as Prisma.InputJsonValue,
          structuredBrief: brief.structuredBrief
            ? (brief.structuredBrief as Prisma.InputJsonValue)
            : undefined,
          riskAnalysis: brief.riskAnalysis
            ? (brief.riskAnalysis as Prisma.InputJsonValue)
            : undefined,
          changeSource: ChangeSource.CLIENT_RESPONSE,
          changeSummary: `Re-analyzed with ${qaPairs.length} client clarification answer(s).`,
          createdById: req.user?.userId ?? null,
          status: BriefStatus.READY_FOR_REVIEW,
        },
      });

      if (result.brief.clarificationQuestions.length > 0) {
        await tx.clarificationQuestion.createMany({
          data: result.brief.clarificationQuestions.map((q) => ({
            briefId: newBrief.id,
            question: q.question,
            relatedItemId: q.relatedItemId,
            status: QuestionStatus.PENDING,
            askedById: null, // New AI-suggested follow-ups
          })),
        });
      }

      await tx.projectRequest.update({
        where: { id: brief.requestId },
        data: { status: RequestStatus.UNDER_REVIEW },
      });

      return tx.brief.findUnique({
        where: { id: newBrief.id },
        include: {
          questions: {
            orderBy: { createdAt: 'asc' },
            include: {
              askedBy: { select: { id: true, name: true } },
              response: true,
            },
          },
        },
      });
    });

    res.status(201).json({
      message: `Created Brief v${nextVersion} from client answers.`,
      brief: createdBrief,
      requestStatus: RequestStatus.UNDER_REVIEW,
      meta: {
        provider: result.provider,
        repaired: result.repaired,
        attempts: result.attempts,
      },
    });
  } catch (err) {
    const llmError =
      err instanceof LLMAnalysisError
        ? err
        : new LLMAnalysisError(
            'PROVIDER_ERROR',
            err instanceof Error ? err.message : 'Re-analysis failed unexpectedly'
          );

    res.status(502).json({
      error: llmError.message,
      code: llmError.code,
    });
  }
}

export async function retryAdminRequestAnalysis(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);

  const request = await prisma.projectRequest.findFirst({
    where: {
      id,
      ...(req.user?.role === Role.DEMO_EMPLOYEE ? { isDemo: true } : {}),
    },
  });

  if (!request) {
    res.status(404).json({ error: 'Project request not found' });
    return;
  }

  if (request.status !== RequestStatus.ANALYSIS_FAILED) {
    res.status(409).json({ error: 'Only failed requests can retry initial analysis' });
    return;
  }

  const outcome = await runAndStoreInitialAnalysis(request.id, request.originalText);
  if (!outcome.ok) {
    res.status(502).json({
      error: outcome.error.message,
      code: outcome.error.code,
    });
    return;
  }

  res.json({
    message: 'Analysis completed successfully',
    status: RequestStatus.ANALYZED,
    brief: outcome.brief,
  });
}

export async function approveBrief(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);
  const employeeId = req.user!.userId;

  const brief = await prisma.brief.findUnique({
    where: { id: briefId },
    select: {
      id: true,
      requestId: true,
      status: true,
      request: { select: { isDemo: true } },
    },
  });

  if (!brief || (req.user?.role === Role.DEMO_EMPLOYEE && !brief.request.isDemo)) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  if (brief.status === BriefStatus.APPROVED) {
    res.status(409).json({ error: 'This brief is already approved.' });
    return;
  }

  const now = new Date();

  const updatedBrief = await prisma.$transaction(async (tx) => {
    const approved = await tx.brief.update({
      where: { id: brief.id },
      data: {
        status: BriefStatus.APPROVED,
        approvedById: employeeId,
        approvedAt: now,
      },
      include: {
        approvedBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    await tx.projectRequest.update({
      where: { id: brief.requestId },
      data: { status: RequestStatus.APPROVED },
    });

    return approved;
  });

  res.json({
    message: 'Brief approved and finalized for the client.',
    brief: updatedBrief,
    requestStatus: RequestStatus.APPROVED,
  });
}
