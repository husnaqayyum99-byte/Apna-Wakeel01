import { MapPin, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LegalAidContact } from '../types/legal.ts';

interface LegalAidDirectoryModalProps {
  contacts: LegalAidContact[];
  onClose: () => void;
}

export function LegalAidDirectoryModal({ contacts, onClose }: LegalAidDirectoryModalProps) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'All' | 'Emergency' | 'KP & Chitral' | 'National'>('All');

  const visible = contacts.filter((c) => (filter === 'All' ? true : c.category === filter));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="directory-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-6">
          <div>
            <h2 id="directory-title" className="text-lg font-bold text-slate-900">
              {t('directory.title')}
            </h2>
            <p className="mt-1 text-xs text-slate-600">{t('directory.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('directory.close')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Segmented Filter */}
        <div className="border-b border-slate-100 px-6 py-3">
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {(['All', 'Emergency', 'KP & Chitral', 'National'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {visible.map((aid) => {
            const isDialable = /^[0-9+\-\s]+$/.test(aid.phone);
            return (
              <div
                key={aid.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-amber-700">{aid.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{aid.coverage}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-slate-900">{aid.name}</h3>
                  <p className="mt-1 text-xs text-slate-600">{aid.services}</p>
                  {aid.address && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span>{aid.address}</span>
                    </p>
                  )}
                </div>

                {isDialable ? (
                  <a
                    href={`tel:${aid.phone.replace(/\s+/g, '')}`}
                    className="font-tabular inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{aid.phone}</span>
                  </a>
                ) : (
                  <span className="shrink-0 text-xs font-medium text-amber-700">{aid.phone}</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {t('directory.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
