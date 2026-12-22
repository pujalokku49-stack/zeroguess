import { ZodError } from 'zod';
import { getLLMProvider, LLMAnalysisError, LLMProvider } from './provider';
import {
  buildInitialAnalysisPrompt,
  buildRepairPrompt,
  buildResponseAnalysisPrompt,
  QAPair,
  SYSTEM_INSTRUCTION,
} from './prompts';
import { BriefContent, briefContentSchema } from './schemas';

export interface AnalysisResult {
  brief: BriefContent;
  provider: string;
  repaired: boolean;
  attempts: number;
}

/**
 * Strips accidental markdown code fences (```json ... ```) from LLM output.
 */
function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function formatZodError(err: ZodError): string[] {
  return err.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
    return `Field "${path}": ${issue.message}`;
  });
}

/**
 * Normalizes whitespace for forgiving verbatim substring checks while still
 * requiring the exact words from the client's original text or answers.
 */
function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function verifySourceQuotes(
  brief: BriefContent,
  allowedSources: string[]
): string[] {
  const normalizedSources = allowedSources.map(normalizeText).filter(Boolean);
  const errors: string[] = [];

  for (const item of brief.confirmed) {
    const quote = normalizeText(item.sourceQuote);
    if (!quote || !normalizedSources.some((src) => src.includes(quote))) {
      errors.push(
        `confirmed[${item.id}].sourceQuote ("${item.sourceQuote}") is not a verbatim substring of the original request or client answers.`
      );
    }
  }

  for (const item of brief.unclear) {
    const quote = normalizeText(item.sourceQuote);
    if (!quote || !normalizedSources.some((src) => src.includes(quote))) {
      errors.push(
        `unclear[${item.id}].sourceQuote ("${item.sourceQuote}") is not a verbatim substring of the original request or client answers.`
      );
    }
  }

  return errors;
}

export function parseAndValidateBrief(
  rawText: string,
  allowedSources: string[]
): { ok: true; data: BriefContent } | { ok: false; errors: string[] } {
  const cleaned = stripCodeFences(rawText);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return { ok: false, errors: [`Invalid JSON: ${message}`] };
  }

  const schemaResult = briefContentSchema.safeParse(parsedJson);
  if (!schemaResult.success) {
    return { ok: false, errors: formatZodError(schemaResult.error) };
  }

  const quoteErrors = verifySourceQuotes(schemaResult.data, allowedSources);
  if (quoteErrors.length > 0) {
    return { ok: false, errors: quoteErrors };
  }

  return { ok: true, data: schemaResult.data };
}

async function runWithRepair(
  userPrompt: string,
  allowedSources: string[],
  provider: LLMProvider
): Promise<AnalysisResult> {
  // Attempt 1
  const firstRaw = await provider.generateJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    userPrompt,
  });

  const firstValidation = parseAndValidateBrief(firstRaw, allowedSources);
  if (firstValidation.ok) {
    return {
      brief: firstValidation.data,
      provider: provider.name,
      repaired: false,
      attempts: 1,
    };
  }

  // Attempt 2: single repair retry with exact validation errors
  const repairPrompt = buildRepairPrompt(firstRaw, firstValidation.errors);
  const secondRaw = await provider.generateJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    userPrompt: `${userPrompt}\n\n${repairPrompt}`,
  });

  const secondValidation = parseAndValidateBrief(secondRaw, allowedSources);
  if (secondValidation.ok) {
    return {
      brief: secondValidation.data,
      provider: provider.name,
      repaired: true,
      attempts: 2,
    };
  }

  throw new LLMAnalysisError(
    'VALIDATION_FAILED',
    'LLM output failed schema or quote verification after retry.',
    {
      firstAttemptErrors: firstValidation.errors,
      secondAttemptErrors: secondValidation.errors,
    }
  );
}

export async function analyzeRequest(
  originalText: string,
  provider: LLMProvider = getLLMProvider()
): Promise<AnalysisResult> {
  const prompt = buildInitialAnalysisPrompt(originalText);
  return runWithRepair(prompt, [originalText], provider);
}

export async function reanalyzeWithAnswers(
  originalText: string,
  previousBrief: BriefContent,
  qaPairs: QAPair[],
  provider: LLMProvider = getLLMProvider()
): Promise<AnalysisResult> {
  const prompt = buildResponseAnalysisPrompt(originalText, previousBrief, qaPairs);
  const allowedSources = [originalText, ...qaPairs.map((qa) => qa.answerText)];
  return runWithRepair(prompt, allowedSources, provider);
}
