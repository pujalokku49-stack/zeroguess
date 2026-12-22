import { useState } from 'react';
import { Send, Plus, CheckCircle2, Clock, Sparkles, Trash2 } from 'lucide-react';
import { QuestionData } from '../../types';

interface QuestionSelectorProps {
  questions: QuestionData[];
  readOnly: boolean;
  sending: boolean;
  onSend: (questionIds: string[], customQuestions: Array<{ question: string; relatedItemId: string }>) => Promise<void>;
}

export function QuestionSelector({
  questions,
  readOnly,
  sending,
  onSend,
}: QuestionSelectorProps) {
  const unsent = questions.filter((q) => !q.askedBy);
  const sent = questions.filter((q) => Boolean(q.askedBy));

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customDraft, setCustomDraft] = useState('');
  const [customList, setCustomList] = useState<Array<{ question: string; relatedItemId: string }>>([]);

  function toggleId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function addCustom() {
    const trimmed = customDraft.trim();
    if (trimmed.length < 5) return;
    setCustomList((prev) => [...prev, { question: trimmed, relatedItemId: 'general' }]);
    setCustomDraft('');
  }

  function removeCustom(index: number) {
    setCustomList((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSend() {
    if (selectedIds.length === 0 && customList.length === 0) return;
    await onSend(selectedIds, customList);
    setSelectedIds([]);
    setCustomList([]);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Clarification Questions</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Select AI-suggested questions or add your own, then send them to the client.
          </p>
        </div>

        {!readOnly && (selectedIds.length > 0 || customList.length > 0) && (
          <button
            type="button"
            disabled={sending}
            onClick={handleSend}
            className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-60 transition cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {sending
              ? 'Sending...'
              : `Send ${selectedIds.length + customList.length} to Client`}
          </button>
        )}
      </div>

      {/* AI-Suggested (Unsent) */}
      {!readOnly && (
        <div className="mt-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-purple-700">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Suggested Drafts ({unsent.length})
          </div>
          {unsent.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500 italic">
              All AI-suggested questions have been sent.
            </p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {unsent.map((q) => {
                const checked = selectedIds.includes(q.id);
                return (
                  <label
                    key={q.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-sm cursor-pointer transition ${
                      checked
                        ? 'border-purple-400 bg-purple-50/70'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleId(q.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                    />
                    <div className="flex-1">
                      <p className="text-slate-800">{q.question}</p>
                      <span className="mt-1 inline-block text-[11px] font-medium text-slate-500">
                        Resolves item: <code className="text-purple-700">{q.relatedItemId}</code>
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {/* Custom questions */}
          <div className="mt-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Add Custom Question
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={customDraft}
                onChange={(e) => setCustomDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustom();
                  }
                }}
                placeholder="e.g., Do you already own a domain name and logo?"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
              />
              <button
                type="button"
                onClick={addCustom}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
            {customList.length > 0 && (
              <ul className="mt-2.5 space-y-1.5">
                {customList.map((cq, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-lg border border-purple-200 bg-purple-50 px-3 py-2 text-xs text-purple-900"
                  >
                    <span>{cq.question}</span>
                    <button
                      type="button"
                      onClick={() => removeCustom(idx)}
                      className="text-purple-600 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Sent & Answered */}
      {sent.length > 0 && (
        <div className="mt-6 border-t border-slate-200 pt-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Sent to Client ({sent.length})
          </div>
          <div className="mt-2.5 space-y-2.5">
            {sent.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-slate-900">{q.question}</p>
                  {q.status === 'ANSWERED' ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" /> Answered
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      <Clock className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>
                {q.response && (
                  <p className="mt-2 rounded-lg border border-emerald-200 bg-white p-2.5 text-sm text-slate-800">
                    {q.response.answerText}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
