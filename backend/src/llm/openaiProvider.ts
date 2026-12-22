import { env } from '../config/env';
import { normalizeProviderError } from './geminiProvider';
import { LLMAnalysisError, LLMGenerateOptions, LLMProvider } from './provider';

const DEFAULT_TIMEOUT_MS = 30_000;

interface OpenAIChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

/**
 * Drop-in OpenAI provider activated via LLM_PROVIDER=openai in backend .env.
 * Uses native fetch so no extra SDK dependency is required for the swap.
 */
export class OpenAIProvider implements LLMProvider {
  readonly name = 'openai';

  async generateJson(options: LLMGenerateOptions): Promise<string> {
    if (!env.OPENAI_API_KEY) {
      throw new LLMAnalysisError(
        'CONFIG_ERROR',
        'OPENAI_API_KEY is not configured on the server.'
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: options.systemInstruction },
            { role: 'user', content: options.userPrompt },
          ],
        }),
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new LLMAnalysisError(
          'RATE_LIMITED',
          'OpenAI rate limit reached. Please retry in a moment.'
        );
      }

      const data = (await response.json()) as OpenAIChatCompletionResponse;
      if (!response.ok) {
        throw new LLMAnalysisError(
          'PROVIDER_ERROR',
          data.error?.message || `OpenAI API returned HTTP ${response.status}`
        );
      }

      const text = data.choices?.[0]?.message?.content;
      if (!text || !text.trim()) {
        throw new LLMAnalysisError('PROVIDER_ERROR', 'OpenAI returned an empty response.');
      }

      return text;
    } catch (err) {
      if (err instanceof LLMAnalysisError) throw err;
      throw normalizeProviderError('OpenAI', err);
    } finally {
      clearTimeout(timer);
    }
  }
}
