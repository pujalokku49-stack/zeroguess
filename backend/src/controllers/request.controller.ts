import { Request, Response } from 'express';
import { BriefStatus, Prisma, QuestionStatus, RequestStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { analyzeRequest } from '../llm/analyzer';
import { LLMAnalysisError } from '../llm/provider';
import { BriefContent } from '../llm/schemas';

export const createRequestSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  originalText: z
    .string()
    .trim()
    .min(10, 'Please describe your project in at least 10 characters')
    .max(5000, 'Request text must be under 5000 characters'),
});

/**
 * Helper: runs initial LLM analysis for a ProjectRequest and persists Brief v1
 * plus AI-suggested ClarificationQuestions (askedById: null).
 */
export async function runAndStoreInitialAnalysis(requestId: string, originalText: string): Promise<{
  ok: true;
  brief: Awaited<ReturnType<typeof prisma.brief.create>>;
} | {
  ok: false;
  error: LLMAnalysisError;
}> {
  try {
    const result = await analyzeRequest(originalText);
    const briefContent: BriefContent = result.brief;

    const existingLatest = await prisma.brief.findFirst({
      where: { requestId },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    const nextVersion = existingLatest ? existingLatest.version + 1 : 1;

    const brief = await prisma.$transaction(async (tx) => {
      const createdBrief = await tx.brief.create({
        data: {
          requestId,
          version: nextVersion,
          content: briefContent as unknown as Prisma.InputJsonValue,
          status: BriefStatus.DRAFT,
        },
      });

      if (briefContent.clarificationQuestions.length > 0) {
        await tx.clarificationQuestion.createMany({
          data: briefContent.clarificationQuestions.map((q) => ({
            briefId: createdBrief.id,
            question: q.question,
            relatedItemId: q.relatedItemId,
            status: QuestionStatus.PENDING,
            askedById: null, // AI-suggested; employee must select and send
          })),
        });
      }

      await tx.projectRequest.update({
        where: { id: requestId },
        data: { status: RequestStatus.ANALYZED },
      });

      return createdBrief;
    });

    return { ok: true, brief };
  } catch (err) {
    await prisma.projectRequest.update({
      where: { id: requestId },
      data: { status: RequestStatus.ANALYSIS_FAILED },
    });

    const llmError =
      err instanceof LLMAnalysisError
        ? err
        : new LLMAnalysisError(
            'PROVIDER_ERROR',
            err instanceof Error ? err.message : 'Analysis failed unexpectedly'
          );

    return { ok: false, error: llmError };
  }
}

export async function createRequest(req: Request, res: Response): Promise<void> {
  if (req.user?.role === Role.DEMO_CLIENT) {
    res.status(403).json({ error: 'The shared demo client can only use the seeded sample request.' });
    return;
  }

  const clientId = req.user!.userId;
  const { title, originalText } = req.body as z.infer<typeof createRequestSchema>;

  const request = await prisma.projectRequest.create({
    data: {
      clientId,
      title,
      originalText,
      status: RequestStatus.SUBMITTED,
      isDemo: false,
    },
  });

  const outcome = await runAndStoreInitialAnalysis(request.id, originalText);

  if (!outcome.ok) {
    res.status(502).json({
      error: outcome.error.message,
      code: outcome.error.code,
      request: {
        id: request.id,
        title: request.title,
        originalText: request.originalText,
        status: RequestStatus.ANALYSIS_FAILED,
        createdAt: request.createdAt,
        updatedAt: new Date(),
      },
    });
    return;
  }

  res.status(201).json({
    request: {
      id: request.id,
      title: request.title,
      originalText: request.originalText,
      status: RequestStatus.ANALYZED,
      createdAt: request.createdAt,
      updatedAt: new Date(),
    },
  });
}

export async function listOwnRequests(req: Request, res: Response): Promise<void> {
  const clientId = req.user!.userId;

  const requests = await prisma.projectRequest.findMany({
    where: {
      clientId,
      ...(req.user?.role === Role.DEMO_CLIENT ? { isDemo: true } : {}),
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      title: true,
      originalText: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      briefs: {
        orderBy: { version: 'desc' },
        take: 1,
        select: {
          id: true,
          version: true,
          status: true,
          approvedAt: true,
          _count: {
            select: {
              questions: {
                where: { askedById: { not: null }, status: QuestionStatus.PENDING },
              },
            },
          },
        },
      },
    },
  });

  const shaped = requests.map((r) => {
    const latestBrief = r.briefs[0] ?? null;
    return {
      id: r.id,
      title: r.title,
      originalText: r.originalText,
      status: r.status,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      pendingQuestionsCount: latestBrief?._count.questions ?? 0,
      hasApprovedBrief: r.status === RequestStatus.APPROVED,
      latestBriefVersion: latestBrief?.version ?? null,
    };
  });

  res.json({ requests: shaped });
}

export async function getOwnRequestById(req: Request, res: Response): Promise<void> {
  const clientId = req.user!.userId;
  const id = String(req.params.id);

  const request = await prisma.projectRequest.findFirst({
    where: {
      id,
      clientId,
      ...(req.user?.role === Role.DEMO_CLIENT ? { isDemo: true } : {}),
    },
    select: {
      id: true,
      title: true,
      originalText: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      briefs: {
        orderBy: { version: 'desc' },
        select: {
          id: true,
          version: true,
          content: true,
          status: true,
          approvedAt: true,
          approvedBy: {
            select: { id: true, name: true },
          },
          questions: {
            where: { askedById: { not: null } }, // Clients only see questions sent by an employee
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              question: true,
              relatedItemId: true,
              status: true,
              createdAt: true,
              response: {
                select: {
                  id: true,
                  answerText: true,
                  answeredAt: true,
                },
              },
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

  // Only expose brief content to clients once APPROVED
  const approvedBrief = request.briefs.find((b) => b.status === BriefStatus.APPROVED) ?? null;

  // Flatten all questions sent by employees across brief versions
  const questions = request.briefs.flatMap((b) =>
    b.questions.map((q) => ({
      ...q,
      briefVersion: b.version,
    }))
  );

  res.json({
    request: {
      id: request.id,
      title: request.title,
      originalText: request.originalText,
      status: request.status,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
      approvedBrief:
        request.status === RequestStatus.APPROVED && approvedBrief
          ? {
              id: approvedBrief.id,
              version: approvedBrief.version,
              content: approvedBrief.content,
              status: approvedBrief.status,
              approvedAt: approvedBrief.approvedAt,
              approvedBy: approvedBrief.approvedBy,
            }
          : null,
      questions,
    },
  });
}

export async function retryOwnAnalysis(req: Request, res: Response): Promise<void> {
  const clientId = req.user!.userId;
  const id = String(req.params.id);

  const request = await prisma.projectRequest.findFirst({
    where: {
      id,
      clientId,
      ...(req.user?.role === Role.DEMO_CLIENT ? { isDemo: true } : {}),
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
    briefVersion: outcome.brief.version,
  });
}
