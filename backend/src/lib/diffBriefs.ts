import { BriefContent } from '../llm/schemas';

export interface DiffEntry {
  bucket: 'confirmed' | 'unclear' | 'missing' | 'checklist';
  id: string;
  label: string;
  category: string;
  changeType: 'added' | 'modified' | 'removed';
  before?: string;
  after?: string;
}

export interface BriefDiffResult {
  summary: {
    added: number;
    modified: number;
    removed: number;
  };
  entries: DiffEntry[];
  projectSummaryChanged: boolean;
  previousSummary: string;
  currentSummary: string;
}

function normalize(val: string) {
  return val.trim().replace(/\s+/g, ' ');
}

function diffList<T extends { id: string; category: string }>(
  bucket: DiffEntry['bucket'],
  fromItems: T[],
  toItems: T[],
  getLabel: (item: T) => string,
  getDetail: (item: T) => string
): DiffEntry[] {
  const entries: DiffEntry[] = [];
  const fromMap = new Map(fromItems.map((i) => [i.id, i]));
  const toMap = new Map(toItems.map((i) => [i.id, i]));

  for (const [id, toItem] of toMap) {
    const fromItem = fromMap.get(id);
    if (!fromItem) {
      entries.push({
        bucket,
        id,
        label: getLabel(toItem),
        category: toItem.category,
        changeType: 'added',
        after: getDetail(toItem),
      });
    } else {
      const beforeText = getDetail(fromItem);
      const afterText = getDetail(toItem);
      if (normalize(beforeText) !== normalize(afterText) || fromItem.category !== toItem.category) {
        entries.push({
          bucket,
          id,
          label: getLabel(toItem),
          category: toItem.category,
          changeType: 'modified',
          before: beforeText,
          after: afterText,
        });
      }
    }
  }

  for (const [id, fromItem] of fromMap) {
    if (!toMap.has(id)) {
      entries.push({
        bucket,
        id,
        label: getLabel(fromItem),
        category: fromItem.category,
        changeType: 'removed',
        before: getDetail(fromItem),
      });
    }
  }

  return entries;
}

export function diffBriefContents(from: BriefContent, to: BriefContent): BriefDiffResult {
  const entries: DiffEntry[] = [
    ...diffList(
      'confirmed',
      from.confirmed ?? [],
      to.confirmed ?? [],
      (i) => i.requirement,
      (i) => `${i.requirement} (quote: "${i.sourceQuote}")`
    ),
    ...diffList(
      'unclear',
      from.unclear ?? [],
      to.unclear ?? [],
      (i) => i.requirement,
      (i) => `${i.requirement} — ${i.reason}`
    ),
    ...diffList(
      'missing',
      from.missing ?? [],
      to.missing ?? [],
      (i) => i.decisionNeeded,
      (i) => `${i.decisionNeeded} — ${i.whyItMatters}`
    ),
    ...diffList(
      'checklist',
      from.checklist ?? [],
      to.checklist ?? [],
      (i) => i.task,
      (i) => i.task
    ),
  ];

  const added = entries.filter((e) => e.changeType === 'added').length;
  const modified = entries.filter((e) => e.changeType === 'modified').length;
  const removed = entries.filter((e) => e.changeType === 'removed').length;

  return {
    summary: { added, modified, removed },
    entries,
    projectSummaryChanged:
      normalize(from.projectSummary || '') !== normalize(to.projectSummary || ''),
    previousSummary: from.projectSummary || '',
    currentSummary: to.projectSummary || '',
  };
}
