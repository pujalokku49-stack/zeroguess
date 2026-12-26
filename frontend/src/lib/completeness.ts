import { BriefContent } from '../types';

export function computeCompletenessScore(content: BriefContent): {
  score: number;
  confirmed: number;
  unclear: number;
  missing: number;
} {
  const confirmed = content.confirmed?.length ?? 0;
  const unclear = content.unclear?.length ?? 0;
  const missing = content.missing?.length ?? 0;
  const total = confirmed + unclear + missing;
  const score = total === 0 ? 0 : Math.round(((confirmed + unclear * 0.5) / total) * 100);
  return { score, confirmed, unclear, missing };
}
