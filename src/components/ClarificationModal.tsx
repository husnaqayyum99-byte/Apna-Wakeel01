import { Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClarificationQuestion } from '../types/legal.ts';

interface ClarificationModalProps {
  questions: ClarificationQuestion[];
  isSubmitting: boolean;
  onSubmitAnswers: (answers: Record<string, string>) => void;
  onSkip: () => void;
  onClose: () => void;
}

export function ClarificationModal({
  questions,
  isSubmitting,
  onSubmitAnswers,
  onSkip,
  onClose,
}: ClarificationModalProps) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const setAnswer = (id: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clarification-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 id="clarification-title" className="text-lg font-bold text-slate-900">
              {t('clarification.title')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {t('clarification.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {questions.map((q, idx) => (
            <div key={q.id} className="space-y-2.5">
              <p className="text-sm font-semibold text-slate-900">
                <span className="font-tabular me-2 text-amber-600">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                {q.question}
              </p>

              <div className="flex flex-wrap gap-2">
                {q.options.map((opt) => {
                  const active = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswer(q.id, opt)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={answers[q.id] ?? ''}
                onChange={(e) => setAnswer(q.id, e.target.value)}
                placeholder={t('clarification.otherPlaceholder')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onSkip}
            disabled={isSubmitting}
            className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            {t('clarification.skipBtn')}
          </button>

          <button
            type="button"
            onClick={() => onSubmitAnswers(answers)}
            disabled={isSubmitting}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                <span>{t('intake.analyzing')}</span>
              </>
            ) : (
              <span>{t('clarification.continueBtn')}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
