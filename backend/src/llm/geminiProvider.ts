import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env';
import { LLMAnalysisError, LLMGenerateOptions, LLMProvider } from './provider';

const DEFAULT_TIMEOUT_MS = 30_000;

export class GeminiProvider implements LLMProvider {
  readonly name = 'gemini';

  async generateJson(options: LLMGenerateOptions): Promise<string> {
    if (!env.GEMINI_API_KEY) {
      throw new LLMAnalysisError(
        'CONFIG_ERROR',
        'GEMINI_API_KEY is not configured on the server.'
      );
    }

    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: env.GEMINI_MODEL,
      systemInstruction: options.systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const maxAttempts = 2;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const result = await withTimeout(
          model.generateContent(options.userPrompt),
          timeoutMs,
          'Gemini API request timed out.'
        );

        const text = result.response.text();
        if (!text || !text.trim()) {
          throw new LLMAnalysisError('PROVIDER_ERROR', 'Gemini returned an empty response.');
        }
        return text;
      } catch (err) {
        if (err instanceof LLMAnalysisError) throw err;
        const message = err instanceof Error ? err.message : String(err);
        const isTransientFetch =
          message.toLowerCase().includes('fetch failed') && attempt < maxAttempts;
        if (isTransientFetch) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          continue;
        }
        throw normalizeProviderError('Gemini', err);
      }
    }

    throw new LLMAnalysisError('PROVIDER_ERROR', 'Gemini request failed unexpectedly.');
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  timeoutMessage: string
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new LLMAnalysisError('TIMEOUT', timeoutMessage));
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function normalizeProviderError(providerLabel: string, err: unknown): LLMAnalysisError {
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('quota')) {
    return new LLMAnalysisError(
      'RATE_LIMITED',
      `${providerLabel} rate limit reached. Please retry in a moment.`,
      { cause: message }
    );
  }

  if (lower.includes('timeout') || lower.includes('aborted')) {
    return new LLMAnalysisError(
      'TIMEOUT',
      `${providerLabel} request timed out. Please retry.`,
      { cause: message }
    );
  }

  return new LLMAnalysisError(
    'PROVIDER_ERROR',
    `${providerLabel} analysis failed: ${message}`,
    { cause: message }
  );
}
