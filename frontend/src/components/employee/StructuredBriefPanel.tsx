import { useEffect, useState } from 'react';
import { FileText, Sparkles, Save, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { StructuredBrief } from '../../types';

interface StructuredBriefPanelProps {
  briefId: string;
  initialBrief: StructuredBrief | null | undefined;
  readOnly: boolean;
  onUpdated: (brief: StructuredBrief) => void;
}

type ListField =
  | 'objectives'
  | 'confirmedFeatures'
  | 'deliverables'
  | 'agreedDeadlines'
  | 'constraints'
  | 'dependencies'
  | 'acceptanceCriteria';

const LIST_SECTIONS: Array<{ key: ListField; label: string; placeholder: string }> = [
  { key: 'objectives', label: 'Objectives', placeholder: 'Add an objective...' },
  { key: 'confirmedFeatures', label: 'Confirmed Features', placeholder: 'Add a confirmed feature...' },
  { key: 'deliverables', label: 'Deliverables', placeholder: 'Add a deliverable...' },
  { key: 'agreedDeadlines', label: 'Agreed Deadlines', placeholder: 'Add an agreed deadline...' },
  { key: 'constraints', label: 'Constraints', placeholder: 'Add a constraint...' },
  { key: 'dependencies', label: 'Dependencies', placeholder: 'Add a dependency...' },
  { key: 'acceptanceCriteria', label: 'Acceptance Criteria', placeholder: 'Add an acceptance criterion...' },
];

export function StructuredBriefPanel({
  briefId,
  initialBrief,
  readOnly,
  onUpdated,
}: StructuredBriefPanelProps) {
  const { showToast } = useToast();
  const [draft, setDraft] = useState<StructuredBrief | null>(initialBrief ?? null);
  const [dirty, setDirty] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newItems, setNewItems] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraft(initialBrief ?? null);
    setDirty(false);
  }, [briefId, initialBrief]);

  async function handleGenerate() {
    setGenerating(true);
    try {
      const res = await apiFetch<{ structuredBrief: StructuredBrief }>(
        `/api/briefs/${briefId}/structured/generate`,
        { method: 'POST' }
      );
      setDraft(res.structuredBrief);
      setDirty(false);
      onUpdated(res.structuredBrief);
      showToast('Structured project brief generated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate brief', 'error');
    } finally {
      setGenerating(false);
    }
  }

  async function handleSave() {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ structuredBrief: StructuredBrief }>(
        `/api/briefs/${briefId}/structured`,
        {
          method: 'PUT',
          body: JSON.stringify({ structuredBrief: draft }),
        }
      );
      setDraft(res.structuredBrief);
      setDirty(false);
      onUpdated(res.structuredBrief);
      showToast('Structured brief saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save brief', 'error');
    } finally {
      setSaving(false);
    }
  }

  function addListItem(field: ListField) {
    if (!draft) return;
    const text = (newItems[field] || '').trim();
    if (!text) return;
    setDraft({ ...draft, [field]: [...draft[field], text] });
    setNewItems((prev) => ({ ...prev, [field]: '' }));
    setDirty(true);
  }

  function removeListItem(field: ListField, idx: number) {
    if (!draft) return;
    setDraft({ ...draft, [field]: draft[field].filter((_, i) => i !== idx) });
    setDirty(true);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <FileText className="h-4 w-4 text-purple-600" />
            Structured Project Brief
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Editable specification generated from the original request and verified answers.
            Unresolved items stay explicitly marked instead of silently filled.
          </p>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            {draft && (
              <button
                type="button"
                disabled={!dirty || saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : dirty ? 'Save Brief' : 'Saved'}
              </button>
            )}
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {generating
                ? 'Generating...'
                : draft
                ? 'Regenerate Brief'
                : 'Generate with AI'}
            </button>
          </div>
        )}
      </div>

      {generating && (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-purple-200 bg-purple-50 p-4 text-xs font-medium text-purple-800">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-300 border-t-purple-700" />
          Synthesizing overview, deliverables, constraints, and unresolved items...
        </div>
      )}

      {!draft && !generating ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
          No structured project brief generated for this version yet. Click{' '}
          <strong>Generate with AI</strong> to draft one.
        </div>
      ) : (
        draft &&
        !generating && (
          <div className="mt-5 space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Project Overview
              </label>
              <textarea
                rows={3}
                disabled={readOnly}
                value={draft.overview}
                onChange={(e) => {
                  setDraft({ ...draft, overview: e.target.value });
                  setDirty(true);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-50 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LIST_SECTIONS.map(({ key, label, placeholder }) => (
                <div
                  key={key}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                      {label} ({draft[key].length})
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {draft[key].length === 0 ? (
                      <li className="text-xs italic text-slate-400">None specified yet.</li>
                    ) : (
                      draft[key].map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                        >
                          <span className="flex-1">{item}</span>
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() => removeListItem(key, idx)}
                              className="text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </li>
                      ))
                    )}
                  </ul>
                  {!readOnly && (
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        value={newItems[key] || ''}
                        onChange={(e) =>
                          setNewItems((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addListItem(key);
                          }
                        }}
                        placeholder={placeholder}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs focus:border-purple-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => addListItem(key)}
                        className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Explicitly marked Unresolved Items */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                Unresolved Items ({draft.unresolvedItems.length})
              </div>
              {draft.unresolvedItems.length === 0 ? (
                <p className="mt-1.5 text-xs text-amber-800/80">
                  No unresolved items flagged in this brief.
                </p>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {draft.unresolvedItems.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-lg border border-amber-200 bg-white p-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            u.status === 'MISSING'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {u.status}
                        </span>
                        <span className="font-semibold text-slate-900">{u.topic}</span>
                      </div>
                      <p className="mt-1 text-slate-600">{u.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}
    </section>
  );
}
