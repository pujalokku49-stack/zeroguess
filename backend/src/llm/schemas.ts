import { z } from 'zod';

export const BRIEF_CATEGORIES = [
  'pages/features',
  'design/UI',
  'payments',
  'integrations',
  'tech stack',
  'timeline',
  'budget',
  'content',
  'hosting/maintenance',
  'other',
] as const;

export const briefCategorySchema = z.enum(BRIEF_CATEGORIES);
export type BriefCategory = z.infer<typeof briefCategorySchema>;

export const questionPrioritySchema = z.enum(['high', 'medium', 'low']);
export type QuestionPriority = z.infer<typeof questionPrioritySchema>;

export const confirmedItemSchema = z.object({
  id: z.string().min(1),
  category: briefCategorySchema,
  requirement: z.string().min(1),
  sourceQuote: z.string().min(1),
});

export const unclearItemSchema = z.object({
  id: z.string().min(1),
  category: briefCategorySchema,
  requirement: z.string().min(1),
  reason: z.string().min(1),
  sourceQuote: z.string().min(1),
});

export const missingItemSchema = z.object({
  id: z.string().min(1),
  category: briefCategorySchema,
  decisionNeeded: z.string().min(1),
  whyItMatters: z.string().min(1),
});

export const clarificationQuestionItemSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  relatedItemId: z.string().min(1),
  priority: questionPrioritySchema,
});

export const checklistItemSchema = z.object({
  id: z.string().min(1),
  task: z.string().min(1),
  category: briefCategorySchema,
});

export const briefContentSchema = z.object({
  projectSummary: z.string().min(1),
  projectType: z.string().min(1),
  confirmed: z.array(confirmedItemSchema),
  unclear: z.array(unclearItemSchema),
  missing: z.array(missingItemSchema),
  clarificationQuestions: z.array(clarificationQuestionItemSchema),
  checklist: z.array(checklistItemSchema),
});

export type ConfirmedItem = z.infer<typeof confirmedItemSchema>;
export type UnclearItem = z.infer<typeof unclearItemSchema>;
export type MissingItem = z.infer<typeof missingItemSchema>;
export type ClarificationQuestionItem = z.infer<typeof clarificationQuestionItemSchema>;
export type ChecklistItem = z.infer<typeof checklistItemSchema>;
export type BriefContent = z.infer<typeof briefContentSchema>;
