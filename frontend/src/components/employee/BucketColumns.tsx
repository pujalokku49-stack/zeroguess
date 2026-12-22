import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Plus,
  Trash2,
  ArrowRightLeft,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import {
  BriefCategory,
  BriefContent,
  ConfirmedItem,
  MissingItem,
  UnclearItem,
} from '../../types';

const CATEGORIES: BriefCategory[] = [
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
];

type BucketKey = 'confirmed' | 'unclear' | 'missing';

interface BucketColumnsProps {
  content: BriefContent;
  readOnly: boolean;
  onChange: (updated: BriefContent) => void;
  onSelectQuote: (quote: string | null, tone: 'confirmed' | 'unclear' | null) => void;
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function BucketColumns({
  content,
  readOnly,
  onChange,
  onSelectQuote,
}: BucketColumnsProps) {
  const [addingBucket, setAddingBucket] = useState<BucketKey | null>(null);
  const [newCategory, setNewCategory] = useState<BriefCategory>('pages/features');
  const [newText, setNewText] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [newQuote, setNewQuote] = useState('');

  const [editing, setEditing] = useState<{
    bucket: BucketKey;
    id: string;
    category: BriefCategory;
    text: string;
    detail: string;
    quote: string;
  } | null>(null);

  function startAdd(bucket: BucketKey) {
    setAddingBucket(bucket);
    setNewCategory('pages/features');
    setNewText('');
    setNewDetail('');
    setNewQuote('');
  }

  function confirmAdd() {
    if (!addingBucket || !newText.trim()) return;

    if (addingBucket === 'confirmed') {
      const item: ConfirmedItem = {
        id: makeId('conf'),
        category: newCategory,
        requirement: newText.trim(),
        sourceQuote: newQuote.trim() || 'Added by reviewer',
      };
      onChange({ ...content, confirmed: [...content.confirmed, item] });
    } else if (addingBucket === 'unclear') {
      const item: UnclearItem = {
        id: makeId('unc'),
        category: newCategory,
        requirement: newText.trim(),
        reason: newDetail.trim() || 'Needs clarification',
        sourceQuote: newQuote.trim() || 'Added by reviewer',
      };
      onChange({ ...content, unclear: [...content.unclear, item] });
    } else {
      const item: MissingItem = {
        id: makeId('miss'),
        category: newCategory,
        decisionNeeded: newText.trim(),
        whyItMatters: newDetail.trim() || 'Impacts scope or implementation',
      };
      onChange({ ...content, missing: [...content.missing, item] });
    }

    setAddingBucket(null);
  }

  function deleteItem(bucket: BucketKey, id: string) {
    onChange({
      ...content,
      [bucket]: content[bucket].filter((item) => item.id !== id),
    });
  }

  function moveItem(from: BucketKey, to: BucketKey, id: string) {
    if (from === to) return;
    const next: BriefContent = {
      ...content,
      confirmed: [...content.confirmed],
      unclear: [...content.unclear],
      missing: [...content.missing],
    };

    const sourceList = next[from];
    const idx = sourceList.findIndex((x) => x.id === id);
    if (idx === -1) return;
    const [raw] = sourceList.splice(idx, 1);

    const primaryText: string =
      'requirement' in raw ? raw.requirement : raw.decisionNeeded;
    const secondary: string =
      'reason' in raw
        ? String(raw.reason)
        : 'whyItMatters' in raw
        ? String(raw.whyItMatters)
        : 'Moved by reviewer';
    const quote: string =
      'sourceQuote' in raw ? String(raw.sourceQuote) : 'Confirmed by reviewer';

    if (to === 'confirmed') {
      next.confirmed.push({
        id: raw.id,
        category: raw.category,
        requirement: primaryText,
        sourceQuote: quote,
      });
    } else if (to === 'unclear') {
      next.unclear.push({
        id: raw.id,
        category: raw.category,
        requirement: primaryText,
        reason: secondary,
        sourceQuote: quote,
      });
    } else {
      next.missing.push({
        id: raw.id,
        category: raw.category,
        decisionNeeded: primaryText,
        whyItMatters: secondary,
      });
    }

    onChange(next);
  }

  function saveEdit() {
    if (!editing || !editing.text.trim()) return;

    if (editing.bucket === 'confirmed') {
      onChange({
        ...content,
        confirmed: content.confirmed.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                category: editing.category,
                requirement: editing.text.trim(),
                sourceQuote: editing.quote.trim() || item.sourceQuote,
              }
            : item
        ),
      });
    } else if (editing.bucket === 'unclear') {
      onChange({
        ...content,
        unclear: content.unclear.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                category: editing.category,
                requirement: editing.text.trim(),
                reason: editing.detail.trim() || item.reason,
                sourceQuote: editing.quote.trim() || item.sourceQuote,
              }
            : item
        ),
      });
    } else {
      onChange({
        ...content,
        missing: content.missing.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                category: editing.category,
                decisionNeeded: editing.text.trim(),
                whyItMatters: editing.detail.trim() || item.whyItMatters,
              }
            : item
        ),
      });
    }

    setEditing(null);
  }

  function renderAddForm(bucket: BucketKey) {
    if (addingBucket !== bucket) return null;
    return (
      <div className="mt-3 rounded-lg border border-slate-300 bg-white p-3 space-y-2">
        <select
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as BriefCategory)}
          className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder={
            bucket === 'missing' ? 'Decision needed...' : 'Requirement...'
          }
          className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
        />
        {bucket !== 'confirmed' && (
          <input
            type="text"
            value={newDetail}
            onChange={(e) => setNewDetail(e.target.value)}
            placeholder={
              bucket === 'unclear' ? 'Why is it unclear?' : 'Why does it matter?'
            }
            className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
          />
        )}
        {bucket !== 'missing' && (
          <input
            type="text"
            value={newQuote}
            onChange={(e) => setNewQuote(e.target.value)}
            placeholder="Source quote from client text"
            className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
          />
        )}
        <div className="flex justify-end gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setAddingBucket(null)}
            className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmAdd}
            className="rounded bg-purple-600 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
          >
            Add
          </button>
        </div>
      </div>
    );
  }

  function renderMoveButtons(from: BucketKey, id: string) {
    if (readOnly) return null;
    const targets: BucketKey[] = (['confirmed', 'unclear', 'missing'] as BucketKey[]).filter(
      (b) => b !== from
    );
    return (
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2">
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
          <ArrowRightLeft className="h-3 w-3" />
          Move:
        </span>
        {targets.map((t) => (
          <button
            key={t}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              moveItem(from, t, id);
            }}
            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-600 hover:border-purple-300 hover:text-purple-700 cursor-pointer"
          >
            {t}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
      {/* Confirmed Column */}
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            Confirmed ({content.confirmed.length})
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => startAdd('confirmed')}
              className="inline-flex items-center gap-1 rounded-md bg-white border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          )}
        </div>

        {renderAddForm('confirmed')}

        <div className="mt-3 space-y-2.5">
          {content.confirmed.length === 0 ? (
            <p className="text-xs text-emerald-700/80 italic">No confirmed items yet.</p>
          ) : (
            content.confirmed.map((item) => {
              const isEditing = editing?.bucket === 'confirmed' && editing.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectQuote(item.sourceQuote, 'confirmed')}
                  className="rounded-xl border border-emerald-200/80 bg-white p-3 shadow-xs hover:ring-2 hover:ring-emerald-300 transition cursor-pointer"
                >
                  {isEditing ? (
                    <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={editing.category}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value as BriefCategory })
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <textarea
                        rows={2}
                        value={editing.text}
                        onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        value={editing.quote}
                        onChange={(e) => setEditing({ ...editing, quote: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                        placeholder="Source quote"
                      />
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="p-1 text-emerald-700 hover:text-emerald-900 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                          {item.category}
                        </span>
                        {!readOnly && (
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({
                                  bucket: 'confirmed',
                                  id: item.id,
                                  category: item.category,
                                  text: item.requirement,
                                  detail: '',
                                  quote: item.sourceQuote,
                                })
                              }
                              className="p-0.5 text-slate-400 hover:text-purple-700 cursor-pointer"
                              aria-label="Edit item"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteItem('confirmed', item.id)}
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label="Delete item"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-900">{item.requirement}</p>
                      <p className="mt-1.5 text-xs text-slate-500 italic">“{item.sourceQuote}”</p>
                      {renderMoveButtons('confirmed', item.id)}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Unclear Column */}
      <section className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-bold text-amber-800">
            <AlertTriangle className="h-4 w-4" />
            Unclear ({content.unclear.length})
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => startAdd('unclear')}
              className="inline-flex items-center gap-1 rounded-md bg-white border border-amber-200 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          )}
        </div>

        {renderAddForm('unclear')}

        <div className="mt-3 space-y-2.5">
          {content.unclear.length === 0 ? (
            <p className="text-xs text-amber-700/80 italic">No unclear items.</p>
          ) : (
            content.unclear.map((item) => {
              const isEditing = editing?.bucket === 'unclear' && editing.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectQuote(item.sourceQuote, 'unclear')}
                  className="rounded-xl border border-amber-200/80 bg-white p-3 shadow-xs hover:ring-2 hover:ring-amber-300 transition cursor-pointer"
                >
                  {isEditing ? (
                    <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={editing.category}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value as BriefCategory })
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <textarea
                        rows={2}
                        value={editing.text}
                        onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        value={editing.detail}
                        onChange={(e) => setEditing({ ...editing, detail: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                        placeholder="Why unclear"
                      />
                      <input
                        type="text"
                        value={editing.quote}
                        onChange={(e) => setEditing({ ...editing, quote: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                        placeholder="Source quote"
                      />
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="p-1 text-slate-500 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="p-1 text-emerald-700 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700">
                          {item.category}
                        </span>
                        {!readOnly && (
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({
                                  bucket: 'unclear',
                                  id: item.id,
                                  category: item.category,
                                  text: item.requirement,
                                  detail: item.reason,
                                  quote: item.sourceQuote,
                                })
                              }
                              className="p-0.5 text-slate-400 hover:text-purple-700 cursor-pointer"
                              aria-label="Edit item"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteItem('unclear', item.id)}
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label="Delete item"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-900">{item.requirement}</p>
                      <p className="mt-1 text-xs text-amber-800">{item.reason}</p>
                      <p className="mt-1 text-xs text-slate-500 italic">“{item.sourceQuote}”</p>
                      {renderMoveButtons('unclear', item.id)}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Missing Column */}
      <section className="rounded-2xl border border-red-200 bg-red-50/40 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-bold text-red-800">
            <HelpCircle className="h-4 w-4" />
            Missing ({content.missing.length})
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => startAdd('missing')}
              className="inline-flex items-center gap-1 rounded-md bg-white border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          )}
        </div>

        {renderAddForm('missing')}

        <div className="mt-3 space-y-2.5">
          {content.missing.length === 0 ? (
            <p className="text-xs text-red-700/80 italic">No missing decisions.</p>
          ) : (
            content.missing.map((item) => {
              const isEditing = editing?.bucket === 'missing' && editing.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectQuote(null, null)}
                  className="rounded-xl border border-red-200/80 bg-white p-3 shadow-xs"
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <select
                        value={editing.category}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value as BriefCategory })
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <textarea
                        rows={2}
                        value={editing.text}
                        onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        value={editing.detail}
                        onChange={(e) => setEditing({ ...editing, detail: e.target.value })}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                        placeholder="Why it matters"
                      />
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="p-1 text-slate-500 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="p-1 text-emerald-700 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-red-700">
                          {item.category}
                        </span>
                        {!readOnly && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({
                                  bucket: 'missing',
                                  id: item.id,
                                  category: item.category,
                                  text: item.decisionNeeded,
                                  detail: item.whyItMatters,
                                  quote: '',
                                })
                              }
                              className="p-0.5 text-slate-400 hover:text-purple-700 cursor-pointer"
                              aria-label="Edit item"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteItem('missing', item.id)}
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label="Delete item"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-900">{item.decisionNeeded}</p>
                      <p className="mt-1 text-xs text-red-700">{item.whyItMatters}</p>
                      {renderMoveButtons('missing', item.id)}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
