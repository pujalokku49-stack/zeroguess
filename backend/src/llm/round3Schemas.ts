import { z } from 'zod';

// Round 3.1 — AI-powered structured project brief schema
export const unresolvedBriefItemSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  status: z.enum(['UNCLEAR', 'MISSING']),
  detail: z.string().min(1),
});

export const structuredBriefSchema = z.object({
  overview: z.string().min(1),
  objectives: z.array(z.string().min(1)),
  confirmedFeatures: z.array(z.string().min(1)),
  deliverables: z.array(z.string().min(1)),
  agreedDeadlines: z.array(z.string().min(1)),
  constraints: z.array(z.string().min(1)),
  dependencies: z.array(z.string().min(1)),
  acceptanceCriteria: z.array(z.string().min(1)),
  // Explicitly marked unresolved items so AI never silently fills gaps
  unresolvedItems: z.array(unresolvedBriefItemSchema),
  generatedAt: z.string().optional(),
});

export type UnresolvedBriefItem = z.infer<typeof unresolvedBriefItemSchema>;
export type StructuredBrief = z.infer<typeof structuredBriefSchema>;

// Round 3.3 — AI-powered project scope and risk analysis schema
export const riskTypeSchema = z.enum([
  'scope_conflict',
  'dependency',
  'timeline_concern',
  'budget_concern',
  'ambiguity_risk',
]);

export const riskSeveritySchema = z.enum(['high', 'medium', 'low']);

export const riskStatusSchema = z.enum(['OPEN', 'ACKNOWLEDGED', 'DISMISSED']);

export const riskObservationSchema = z.object({
  id: z.string().min(1),
  type: riskTypeSchema,
  severity: riskSeveritySchema,
  title: z.string().min(1),
  explanation: z.string().min(1),
  suggestedAction: z.string().min(1),
  relatedItemIds: z.array(z.string()).default([]),
  status: riskStatusSchema.default('OPEN'),
  employeeNote: z.string().optional(),
});

export const riskAnalysisSchema = z.object({
  overallAssessment: z.string().min(1),
  uncertaintyNote: z.string().min(1),
  risks: z.array(riskObservationSchema),
  generatedAt: z.string().optional(),
});

export type RiskType = z.infer<typeof riskTypeSchema>;
export type RiskSeverity = z.infer<typeof riskSeveritySchema>;
export type RiskStatus = z.infer<typeof riskStatusSchema>;
export type RiskObservation = z.infer<typeof riskObservationSchema>;
export type RiskAnalysis = z.infer<typeof riskAnalysisSchema>;
