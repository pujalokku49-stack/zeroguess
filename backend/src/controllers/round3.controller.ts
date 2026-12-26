import { Request, Response } from 'express';
import { BriefStatus, ChangeSource, Prisma, QuestionStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { diffBriefContents } from '../lib/diffBriefs';
import { LLMAnalysisError } from '../llm/provider';
import { BriefContent, briefContentSchema } from '../llm/schemas';
import { analyzeScopeAndRisks, generateStructuredBrief } from '../llm/round3Analyzer';
import { riskAnalysisSchema, structuredBriefSchema } from '../llm/round3Schemas';

export const updateStructuredBriefSchema = z.object({
  structuredBrief: structuredBriefSchema,
});

export const updateRiskAnalysisSchema = z.object({
  riskAnalysis: riskAnalysisSchema,
});

export const createVersionSchema = z.object({
  content: briefContentSchema,
  changeSummary: z
    .string()
    .trim()
    .min(3, 'Provide a short summary of what changed')
    .max(300),
});

async function loadBriefWithContext(briefId: string, role?: Role) {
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

  if (!brief) return null;
  if (role === Role.DEMO_EMPLOYEE && !brief.request.isDemo) return null;
  return brief;
}

function collectQAPairs(brief: NonNullable<Awaited<ReturnType<typeof loadBriefWithContext>>>) {
  return brief.request.briefs.flatMap((b) =>
    b.questions
      .filter((q) => q.response !== null)
      .map((q) => ({
        question: q.question,
        answerText: q.response!.answerText,
        relatedItemId: q.relatedItemId,
      }))
  );
}

// Round 3.1: Generate AI-powered Structured Project Brief
export async function generateBriefDocument(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);
  const brief = await loadBriefWithContext(briefId, req.user?.role);

  if (!brief) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  try {
    const content = brief.content as unknown as BriefContent;
    const qaPairs = collectQAPairs(brief);
    const structuredBrief = await generateStructuredBrief(
      brief.request.originalText,
      content,
      qaPairs
    );

    const updated = await prisma.brief.update({
      where: { id: brief.id },
      data: {
        structuredBrief: structuredBrief as unknown as Prisma.InputJsonValue,
      },
    });

    res.json({
      message: 'Structured project brief generated.',
      structuredBrief,
      brief: updated,
    });
  } catch (err) {
    const llmErr =
      err instanceof LLMAnalysisError
        ? err
        : new LLMAnalysisError(
            'PROVIDER_ERROR',
            err instanceof Error ? err.message : 'Structured brief generation failed'
          );
    res.status(502).json({ error: llmErr.message, code: llmErr.code });
  }
}

// Round 3.1: Save employee edits to the Structured Project Brief
export async function saveBriefDocument(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);
  const { structuredBrief } = req.body as z.infer<typeof updateStructuredBriefSchema>;

  const brief = await prisma.brief.findUnique({
    where: { id: briefId },
    select: { id: true, status: true, request: { select: { isDemo: true } } },
  });

  if (!brief || (req.user?.role === Role.DEMO_EMPLOYEE && !brief.request.isDemo)) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  if (brief.status === BriefStatus.APPROVED) {
    res.status(409).json({
      error: 'Approved briefs are locked. Create a new version to make further changes.',
    });
    return;
  }

  const updated = await prisma.brief.update({
    where: { id: briefId },
    data: {
      structuredBrief: structuredBrief as unknown as Prisma.InputJsonValue,
    },
  });

  res.json({
    message: 'Structured project brief saved.',
    structuredBrief: updated.structuredBrief,
  });
}

// Round 3.2: Create a new tracked version from employee edits (even if prior version is approved)
export async function createBriefVersion(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);
  const employeeId = req.user!.userId;
  const { content, changeSummary } = req.body as z.infer<typeof createVersionSchema>;

  const sourceBrief = await prisma.brief.findUnique({
    where: { id: briefId },
    include: {
      request: {
        include: {
          briefs: {
            orderBy: { version: 'desc' },
            take: 1,
            select: { version: true },
          },
        },
      },
    },
  });

  if (!sourceBrief || (req.user?.role === Role.DEMO_EMPLOYEE && !sourceBrief.request.isDemo)) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  const highestVersion = sourceBrief.request.briefs[0]?.version ?? sourceBrief.version;
  const nextVersion = highestVersion + 1;

  const created = await prisma.brief.create({
    data: {
      requestId: sourceBrief.requestId,
      version: nextVersion,
      content: content as unknown as Prisma.InputJsonValue,
      structuredBrief: sourceBrief.structuredBrief
        ? (sourceBrief.structuredBrief as Prisma.InputJsonValue)
        : undefined,
      riskAnalysis: sourceBrief.riskAnalysis
        ? (sourceBrief.riskAnalysis as Prisma.InputJsonValue)
        : undefined,
      changeSource: ChangeSource.EMPLOYEE_EDIT,
      changeSummary,
      createdById: employeeId,
      status: BriefStatus.READY_FOR_REVIEW,
    },
    include: {
      createdBy: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
      questions: {
        orderBy: { createdAt: 'asc' },
        include: {
          askedBy: { select: { id: true, name: true } },
          response: true,
        },
      },
    },
  });

  res.status(201).json({
    message: `Saved Brief v${nextVersion} with change tracking.`,
    brief: created,
  });
}

// Round 3.2: Diff two versions of a request
export async function getRequestVersionDiff(req: Request, res: Response): Promise<void> {
  const requestId = String(req.params.id);
  const fromVersion = Number(req.query.from);
  const toVersion = Number(req.query.to);

  if (!Number.isInteger(fromVersion) || !Number.isInteger(toVersion)) {
    res.status(400).json({ error: 'Query params "from" and "to" must be valid version integers.' });
    return;
  }

  const request = await prisma.projectRequest.findFirst({
    where: {
      id: requestId,
      ...(req.user?.role === Role.DEMO_EMPLOYEE ? { isDemo: true } : {}),
    },
    select: {
      id: true,
      briefs: {
        where: { version: { in: [fromVersion, toVersion] } },
        include: { createdBy: { select: { id: true, name: true } } },
      },
    },
  });

  if (!request) {
    res.status(404).json({ error: 'Project request not found' });
    return;
  }

  const fromBrief = request.briefs.find((b) => b.version === fromVersion);
  const toBrief = request.briefs.find((b) => b.version === toVersion);

  if (!fromBrief || !toBrief) {
    res.status(404).json({ error: 'One or both requested brief versions were not found.' });
    return;
  }

  const diff = diffBriefContents(
    fromBrief.content as unknown as BriefContent,
    toBrief.content as unknown as BriefContent
  );

  res.json({
    from: {
      version: fromBrief.version,
      changeSource: fromBrief.changeSource,
      changeSummary: fromBrief.changeSummary,
      createdAt: fromBrief.createdAt,
      createdBy: fromBrief.createdBy,
    },
    to: {
      version: toBrief.version,
      changeSource: toBrief.changeSource,
      changeSummary: toBrief.changeSummary,
      createdAt: toBrief.createdAt,
      createdBy: toBrief.createdBy,
    },
    diff,
  });
}

// Round 3.3: Run AI-powered project scope & risk analysis
export async function runRiskAnalysis(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);
  const brief = await loadBriefWithContext(briefId, req.user?.role);

  if (!brief) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  try {
    const content = brief.content as unknown as BriefContent;
    const qaPairs = collectQAPairs(brief);
    const riskAnalysis = await analyzeScopeAndRisks(
      brief.request.originalText,
      content,
      qaPairs
    );

    await prisma.brief.update({
      where: { id: brief.id },
      data: {
        riskAnalysis: riskAnalysis as unknown as Prisma.InputJsonValue,
      },
    });

    res.json({
      message: 'Scope and risk analysis completed.',
      riskAnalysis,
    });
  } catch (err) {
    const llmErr =
      err instanceof LLMAnalysisError
        ? err
        : new LLMAnalysisError(
            'PROVIDER_ERROR',
            err instanceof Error ? err.message : 'Risk analysis failed'
          );
    res.status(502).json({ error: llmErr.message, code: llmErr.code });
  }
}

// Round 3.3: Employee edits, annotates, acknowledges, or dismisses risk observations
export async function saveRiskAnalysis(req: Request, res: Response): Promise<void> {
  const briefId = String(req.params.id);
  const { riskAnalysis } = req.body as z.infer<typeof updateRiskAnalysisSchema>;

  const brief = await prisma.brief.findUnique({
    where: { id: briefId },
    select: { id: true, request: { select: { isDemo: true } } },
  });

  if (!brief || (req.user?.role === Role.DEMO_EMPLOYEE && !brief.request.isDemo)) {
    res.status(404).json({ error: 'Brief not found' });
    return;
  }

  const updated = await prisma.brief.update({
    where: { id: briefId },
    data: {
      riskAnalysis: riskAnalysis as unknown as Prisma.InputJsonValue,
    },
  });

  res.json({
    message: 'Risk observations updated.',
    riskAnalysis: updated.riskAnalysis,
  });
}
