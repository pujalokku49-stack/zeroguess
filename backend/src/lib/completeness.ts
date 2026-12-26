import { BriefContent } from '../llm/schemas';

export interface CompletenessBreakdown {
  score: number; // 0 - 100
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
}

/**
 * Computes a deterministic, transparent Requirement Completeness Score (0-100)
 * from the 3-bucket requirement counts.
 */
export function computeCompletenessScore(content: BriefContent): CompletenessBreakdown {
  const confirmedCount = content.confirmed?.length ?? 0;
  const unclearCount = content.unclear?.length ?? 0;
  const missingCount = content.missing?.length ?? 0;

  const totalWeighted = confirmedCount + unclearCount * 0.5 + missingCount * 0;
  const totalItems = confirmedCount + unclearCount + missingCount;

  const score =
    totalItems === 0 ? 0 : Math.round((totalWeighted / totalItems) * 100);

  return {
    score,
    confirmedCount,
    unclearCount,
    missingCount,
  };
}
