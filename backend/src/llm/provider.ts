import { env } from '../config/env';
import { GeminiProvider } from './geminiProvider';
import { OpenAIProvider } from './openaiProvider';

export interface LLMGenerateOptions {
  systemInstruction: string;
  userPrompt: string;
  timeoutMs?: number;
}

export interface LLMProvider {
  readonly name: string;
  generateJson(options: LLMGenerateOptions): Promise<string>;
}

export type LLMErrorCode =
  | 'VALIDATION_FAILED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'CONFIG_ERROR'
  | 'PROVIDER_ERROR';

export class LLMAnalysisError extends Error {
  constructor(
    public readonly code: LLMErrorCode,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'LLMAnalysisError';
  }
}

export function getLLMProvider(providerName: 'gemini' | 'openai' = env.LLM_PROVIDER): LLMProvider {
  if (providerName === 'openai') {
    return new OpenAIProvider();
  }
  return new GeminiProvider();
}
