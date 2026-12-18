import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  MapPin,
  Phone,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage, RoadmapPayload, VerificationStatus } from '../types/legal.ts';
import { exportRoadmapPdf } from '../utils/pdfExport.ts';

interface RoadmapDashboardProps {
  roadmap: RoadmapPayload;
  language: AppLanguage;
  checkedDocuments: string[];
  completedSteps: number[];
  onToggleDocument: (docId: string) => void;
  onToggleStep: (stepNumber: number) => void;
  onBackToIntake: () => void;
  isSaved: boolean;
  isSaving: boolean;
  onSaveRoadmap: () => void;
}

function VerificationTag({
  status,
  verifiedText,
  unavailableText,
}: {
  status: VerificationStatus;
  verifiedText: string;
  unavailableText: string;
}) {
  if (status === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        <span>{verifiedText}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
      <span>{unavailableText}</span>
    </span>
  );
}

export function RoadmapDashboard({
  roadmap,
  language,
  checkedDocuments,
  completedSteps,
  onToggleDocument,
  onToggleStep,
  onBackToIntake,
  isSaved,
  isSaving,
  onSaveRoadmap,
}: RoadmapDashboardProps) {
  const { t } = useTranslation();

  const handleDownloadPdf = () => {
    exportRoadmapPdf(roadmap, language, checkedDocuments, completedSteps);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Action Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToIntake}
          className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t('roadmap.backBtn')}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSaveRoadmap}
            disabled={isSaved || isSaving}
            className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
              isSaved
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {isSaved ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>{t('roadmap.savedBadge')}</span>
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                <span>{isSaving ? '...' : t('roadmap.saveBtn')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-amber-400" />
            <span>{t('roadmap.downloadPdf')}</span>
          </button>
        </div>
      </div>

      {/* Summary & Verification Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mb-6 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-800">{roadmap.domainLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{roadmap.jurisdiction}</span>
            <span aria-hidden="true">·</span>
            <span>{roadmap.district}</span>
          </div>
          <VerificationTag
            status={roadmap.overallVerification}
            verifiedText={t('roadmap.verifiedBadge')}
            unavailableText={t('roadmap.unavailableBadge')}
          />
        </div>

        <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {roadmap.summaryTitle}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base">
          {roadmap.plainLanguageSummary}
        </p>

        <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
          {roadmap.disclaimer}
        </p>
      </motion.section>

      {/* Main Two-Column Grid: Steps + Citations (Left/Primary) & Authority + Checklist + Legal Aid (Right/Secondary) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Primary Column (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Sequential Step-by-Step Timeline */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">{t('roadmap.stepsHeading')}</h2>
              <span className="font-tabular text-xs font-semibold text-slate-500">
                {completedSteps.length}/{roadmap.steps.length} {t('roadmap.stepsProgress')}
              </span>
            </div>

            <ol className="space-y-5">
              {roadmap.steps.map((step) => {
                const isDone = completedSteps.includes(step.stepNumber);
                return (
                  <li
                    key={step.stepNumber}
                    className="border-b border-slate-100 pb-5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => onToggleStep(step.stepNumber)}
                        aria-label={`Mark step ${step.stepNumber} complete`}
                        className={`font-tabular mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                          isDone
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-400'
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          String(step.stepNumber).padStart(2, '0')
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3
                            className={`text-sm font-semibold ${
                              isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                            }`}
                          >
                            {step.title}
                          </h3>
                          <VerificationTag
                            status={step.verificationStatus}
                            verifiedText="Verified"
                            unavailableText="Unavailable"
                          />
                        </div>

                        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                          {step.description}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-slate-400" />
                            <span>{step.officeOrPortal}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-tabular inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            <span>{step.estimatedTime}</span>
                          </span>
                          {step.citationCodeId && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular text-emerald-700">
                                {step.citationCodeId}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Verified Legal Citations */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Scale className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">
                {t('roadmap.citationsHeading')}
              </h2>
            </div>

            <div className="space-y-4">
              {roadmap.citations.map((cite) => (
                <div
                  key={cite.codeId}
                  className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-emerald-700">{cite.sourceDatabase}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-mono-tabular text-slate-500">{cite.codeId}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500">{cite.jurisdiction}</span>
                    </div>
                    <VerificationTag
                      status={cite.verificationStatus}
                      verifiedText="Verified"
                      unavailableText="Unavailable"
                    />
                  </div>

                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{cite.actTitle}</h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">{cite.sectionRef}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{cite.excerpt}</p>

                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span className="font-tabular">Checked: {cite.verifiedDate}</span>
                    <a
                      href={cite.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-slate-900 hover:text-amber-700"
                    >
                      <span>Official Source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Explicit Unavailable / Unverified Notice Panel */}
          {roadmap.unavailableClaims.length > 0 && (
            <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-5">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  {t('roadmap.unavailableHeading')}
                </h2>
              </div>
              <ul className="space-y-2.5">
                {roadmap.unavailableClaims.map((item, idx) => (
                  <li key={idx} className="text-xs leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-900">
                      [{item.status}] {item.topic}:
                    </span>{' '}
                    {item.reason}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Secondary Column (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {/* Authority Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {t('roadmap.authorityHeading')}
              </h2>
              <VerificationTag
                status={roadmap.authority.verificationStatus}
                verifiedText="Verified"
                unavailableText="Unavailable"
              />
            </div>

            <h3 className="text-sm font-bold text-slate-900">
              {roadmap.authority.departmentName}
            </h3>

            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="font-medium text-slate-500">{t('roadmap.officeLevel')}</dt>
                <dd className="mt-0.5 text-slate-800">{roadmap.authority.officeLevel}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">{t('roadmap.addressGuidance')}</dt>
                <dd className="mt-0.5 leading-relaxed text-slate-800">
                  {roadmap.authority.addressGuidance}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">{t('roadmap.contactLabel')}</dt>
                <dd className="font-tabular mt-0.5 font-medium text-slate-900">
                  {roadmap.authority.contactNumber}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">{t('roadmap.hoursLabel')}</dt>
                <dd className="mt-0.5 text-slate-800">{roadmap.authority.officeHours}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">{t('roadmap.portalLabel')}</dt>
                <dd className="mt-0.5">
                  <a
                    href={roadmap.authority.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                  >
                    <span className="truncate">{roadmap.authority.portalUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          {/* Interactive Document Checklist */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-amber-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {t('roadmap.documentsHeading')}
                </h2>
              </div>
              <span className="font-tabular text-xs font-semibold text-slate-500">
                {checkedDocuments.length}/{roadmap.documents.length}
              </span>
            </div>
            <p className="mb-4 text-xs text-slate-500">{t('roadmap.documentsNote')}</p>

            <ul className="space-y-3">
              {roadmap.documents.map((doc) => {
                const checked = checkedDocuments.includes(doc.id);
                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      onClick={() => onToggleDocument(doc.id)}
                      className={`flex w-full items-start gap-3 rounded-lg border p-3 text-start transition-colors ${
                        checked
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              checked ? 'text-slate-500 line-through' : 'text-slate-900'
                            }`}
                          >
                            {doc.name}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            {doc.mandatory ? t('roadmap.mandatoryTag') : t('roadmap.optionalTag')}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{doc.details}</p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Free Legal-Aid Contact Panel */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 border-b border-slate-100 pb-3 text-base font-bold text-slate-900">
              {t('roadmap.legalAidHeading')}
            </h2>

            <div className="space-y-3.5">
              {roadmap.legalAidContacts.map((aid) => {
                const isDialable = /^[0-9+\-\s]+$/.test(aid.phone);
                return (
                  <div
                    key={aid.id}
                    className="border-b border-slate-100 pb-3.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{aid.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{aid.coverage}</p>
                      </div>

                      {isDialable ? (
                        <a
                          href={`tel:${aid.phone.replace(/\s+/g, '')}`}
                          className="font-tabular inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{aid.phone}</span>
                        </a>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-amber-700">
                          <MapPin className="h-3 w-3" />
                          <span>In-person</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">{aid.services}</p>
                    {aid.address && (
                      <p className="mt-1 text-[11px] text-slate-500">{aid.address}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Next Action Prompt */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{t('roadmap.newQueryPrompt')}</span>
        </div>
        <button
          type="button"
          onClick={onBackToIntake}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          {t('roadmap.backBtn')}
        </button>
      </div>
    </div>
  );
}
