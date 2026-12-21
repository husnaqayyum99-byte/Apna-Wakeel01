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
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#184230] dark:text-[#66c295]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#184230] dark:text-[#2b7a57]" />
        <span>{verifiedText}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c2f1e] dark:text-[#c9a76a]">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#b79662] dark:text-[#c9a76a]" />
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
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      {/* Top Action Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToIntake}
          className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#d6ccb7] bg-[#fffdf8] px-3.5 text-xs font-semibold text-[#1a2620] transition-colors hover:bg-[#f2ece0] dark:border-[#24362c] dark:bg-[#14211a] dark:text-[#f3efe6] dark:hover:bg-[#1f3127]"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          <span>{t('roadmap.backBtn')}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSaveRoadmap}
            disabled={isSaved || isSaving}
            className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border px-3.5 text-xs font-semibold transition-colors ${
              isSaved
                ? 'border-[#184230]/40 bg-[#184230]/10 text-[#184230] dark:border-[#2b7a57]/60 dark:bg-[#2b7a57]/15 dark:text-[#7ed1a7]'
                : 'border-[#d6ccb7] bg-[#fffdf8] text-[#1a2620] hover:bg-[#f2ece0] dark:border-[#24362c] dark:bg-[#14211a] dark:text-[#f3efe6] dark:hover:bg-[#1f3127]'
            }`}
          >
            {isSaved ? (
              <>
                <Check className="h-3.5 w-3.5" />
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
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-md bg-[#184230] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#133627] dark:bg-[#2b7a57] dark:hover:bg-[#328c64]"
          >
            <Download className="h-3.5 w-3.5 text-[#c9a76a]" />
            <span>{t('roadmap.downloadPdf')}</span>
          </button>
        </div>
      </div>

      {/* Summary & Verification Header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mb-6 rounded-xl border border-[#e3dac8] bg-[#fffdf8] p-6 dark:border-[#24362c] dark:bg-[#14211a]"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#536158] dark:text-[#9eb0a5]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#1a2620] dark:text-[#f3efe6]">
              {t(`domains.${roadmap.domain}`, roadmap.domainLabel)}
            </span>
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

        <h1 className="text-balance text-2xl font-extrabold tracking-tight text-[#1a2620] sm:text-3xl dark:text-[#f3efe6]">
          {roadmap.summaryTitle}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#33423a] sm:text-base dark:text-[#d8e1db]">
          {roadmap.plainLanguageSummary}
        </p>

        <p className="mt-4 border-t border-[#e3dac8] pt-3 text-xs leading-relaxed text-[#536158] dark:border-[#24362c] dark:text-[#9eb0a5]">
          {roadmap.disclaimer}
        </p>
      </motion.section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Primary Column (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step-by-Step Procedure */}
          <section className="rounded-xl border border-[#e3dac8] bg-[#fffdf8] p-6 dark:border-[#24362c] dark:bg-[#14211a]">
            <div className="mb-5 flex items-center justify-between border-b border-[#e3dac8] pb-4 dark:border-[#24362c]">
              <h2 className="text-base font-bold text-[#1a2620] dark:text-[#f3efe6]">
                {t('roadmap.stepsHeading')}
              </h2>
              <span className="font-tabular text-xs font-semibold text-[#b79662] dark:text-[#c9a76a]">
                {completedSteps.length}/{roadmap.steps.length} {t('roadmap.stepsProgress')}
              </span>
            </div>

            <ol className="space-y-5">
              {roadmap.steps.map((step) => {
                const isDone = completedSteps.includes(step.stepNumber);
                return (
                  <li
                    key={step.stepNumber}
                    className="border-b border-[#e3dac8] pb-5 last:border-b-0 last:pb-0 dark:border-[#24362c]"
                  >
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => onToggleStep(step.stepNumber)}
                        aria-label={t('roadmap.stepCompleteAria', { num: step.stepNumber })}
                        className={`font-tabular mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition-colors ${
                          isDone
                            ? 'border-[#184230] bg-[#184230] text-white dark:border-[#2b7a57] dark:bg-[#2b7a57]'
                            : 'border-[#b79662]/50 bg-[#f5ecd9] text-[#5c2f1e] hover:border-[#b79662] dark:border-[#c9a76a]/50 dark:bg-[#262216] dark:text-[#c9a76a]'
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
                            className={`text-sm font-bold ${
                              isDone
                                ? 'text-[#78867d] line-through'
                                : 'text-[#1a2620] dark:text-[#f3efe6]'
                            }`}
                          >
                            {step.title}
                          </h3>
                          <VerificationTag
                            status={step.verificationStatus}
                            verifiedText={t('common.verified')}
                            unavailableText={t('common.unavailable')}
                          />
                        </div>

                        <p className="mt-1.5 text-sm leading-relaxed text-[#33423a] dark:text-[#d8e1db]">
                          {step.description}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#536158] dark:text-[#9eb0a5]">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-[#b79662] dark:text-[#c9a76a]" />
                            <span>{step.officeOrPortal}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-tabular inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#b79662] dark:text-[#c9a76a]" />
                            <span>{step.estimatedTime}</span>
                          </span>
                          {step.citationCodeId && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular text-[#184230] dark:text-[#66c295]">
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
          <section className="rounded-xl border border-[#e3dac8] bg-[#fffdf8] p-6 dark:border-[#24362c] dark:bg-[#14211a]">
            <div className="mb-4 flex items-center gap-2 border-b border-[#e3dac8] pb-3 dark:border-[#24362c]">
              <Scale className="h-4 w-4 text-[#184230] dark:text-[#c9a76a]" />
              <h2 className="text-base font-bold text-[#1a2620] dark:text-[#f3efe6]">
                {t('roadmap.citationsHeading')}
              </h2>
            </div>

            <div className="space-y-4">
              {roadmap.citations.map((cite) => (
                <div
                  key={cite.codeId}
                  className="border-b border-[#e3dac8] pb-4 last:border-b-0 last:pb-0 dark:border-[#24362c]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-[#184230] dark:text-[#66c295]">
                        {cite.sourceDatabase}
                      </span>
                      <span aria-hidden="true" className="text-[#c5bba7] dark:text-[#3b5245]">
                        ·
                      </span>
                      <span className="font-mono-tabular text-[#536158] dark:text-[#9eb0a5]">
                        {cite.codeId}
                      </span>
                      <span aria-hidden="true" className="text-[#c5bba7] dark:text-[#3b5245]">
                        ·
                      </span>
                      <span className="text-[#536158] dark:text-[#9eb0a5]">
                        {cite.jurisdiction}
                      </span>
                    </div>
                    <VerificationTag
                      status={cite.verificationStatus}
                      verifiedText={t('common.verified')}
                      unavailableText={t('common.unavailable')}
                    />
                  </div>

                  <h3 className="mt-1.5 text-sm font-bold text-[#1a2620] dark:text-[#f3efe6]">
                    {cite.actTitle}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-[#5c2f1e] dark:text-[#c9a76a]">
                    {cite.sectionRef}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#536158] dark:text-[#d8e1db]">
                    {cite.excerpt}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-xs text-[#536158] dark:text-[#9eb0a5]">
                    <span className="font-tabular">
                      {t('common.checked')}: {cite.verifiedDate}
                    </span>
                    <a
                      href={cite.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#184230] hover:underline dark:text-[#c9a76a]"
                    >
                      <span>{t('common.officialSource')}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Unavailable / Unverified Notice Panel */}
          {roadmap.unavailableClaims.length > 0 && (
            <section className="rounded-xl border border-[#dfd5c1] border-s-[3px] border-s-[#b79662] bg-[#f5ecd9]/55 p-5 dark:border-[#3c3422] dark:border-s-[#c9a76a] dark:bg-[#1b1a14]">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#b79662] dark:text-[#c9a76a]" />
                <h2 className="text-sm font-bold text-[#1a2620] dark:text-[#f3efe6]">
                  {t('roadmap.unavailableHeading')}
                </h2>
              </div>
              <ul className="space-y-2.5">
                {roadmap.unavailableClaims.map((item, idx) => (
                  <li
                    key={idx}
                    className="text-xs leading-relaxed text-[#33423a] dark:text-[#dce5df]"
                  >
                    <span className="font-bold text-[#5c2f1e] dark:text-[#c9a76a]">
                      [{item.status === 'Unavailable' ? t('common.unavailable') : item.status}] {item.topic}:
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
          <section className="rounded-xl border border-[#e3dac8] bg-[#fffdf8] p-6 dark:border-[#24362c] dark:bg-[#14211a]">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#e3dac8] pb-3 dark:border-[#24362c]">
              <h2 className="text-base font-bold text-[#1a2620] dark:text-[#f3efe6]">
                {t('roadmap.authorityHeading')}
              </h2>
              <VerificationTag
                status={roadmap.authority.verificationStatus}
                verifiedText={t('common.verified')}
                unavailableText={t('common.unavailable')}
              />
            </div>

            <h3 className="text-sm font-bold text-[#1a2620] dark:text-[#f3efe6]">
              {roadmap.authority.departmentName}
            </h3>

            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="font-semibold text-[#536158] dark:text-[#9eb0a5]">
                  {t('roadmap.officeLevel')}
                </dt>
                <dd className="mt-0.5 text-[#1a2620] dark:text-[#f3efe6]">
                  {roadmap.authority.officeLevel}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#536158] dark:text-[#9eb0a5]">
                  {t('roadmap.addressGuidance')}
                </dt>
                <dd className="mt-0.5 leading-relaxed text-[#1a2620] dark:text-[#e6ece8]">
                  {roadmap.authority.addressGuidance}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#536158] dark:text-[#9eb0a5]">
                  {t('roadmap.contactLabel')}
                </dt>
                <dd className="font-tabular mt-0.5 font-semibold text-[#184230] dark:text-[#c9a76a]">
                  {roadmap.authority.contactNumber}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#536158] dark:text-[#9eb0a5]">
                  {t('roadmap.hoursLabel')}
                </dt>
                <dd className="mt-0.5 text-[#1a2620] dark:text-[#e6ece8]">
                  {roadmap.authority.officeHours}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#536158] dark:text-[#9eb0a5]">
                  {t('roadmap.portalLabel')}
                </dt>
                <dd className="mt-0.5">
                  <a
                    href={roadmap.authority.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#184230] hover:underline dark:text-[#66c295]"
                  >
                    <span className="truncate">{roadmap.authority.portalUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          {/* Interactive Document Checklist */}
          <section className="rounded-xl border border-[#e3dac8] bg-[#fffdf8] p-6 dark:border-[#24362c] dark:bg-[#14211a]">
            <div className="mb-3 flex items-center justify-between border-b border-[#e3dac8] pb-3 dark:border-[#24362c]">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#b79662] dark:text-[#c9a76a]" />
                <h2 className="text-base font-bold text-[#1a2620] dark:text-[#f3efe6]">
                  {t('roadmap.documentsHeading')}
                </h2>
              </div>
              <span className="font-tabular text-xs font-semibold text-[#536158] dark:text-[#9eb0a5]">
                {checkedDocuments.length}/{roadmap.documents.length}
              </span>
            </div>
            <p className="mb-4 text-xs text-[#536158] dark:text-[#9eb0a5]">
              {t('roadmap.documentsNote')}
            </p>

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
                          ? 'border-[#184230]/40 bg-[#184230]/5 dark:border-[#2b7a57]/50 dark:bg-[#2b7a57]/10'
                          : 'border-[#e3dac8] bg-[#faf6ee]/50 hover:bg-[#f2ece0] dark:border-[#24362c] dark:bg-[#0c1611] dark:hover:bg-[#1c2e24]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-[#184230] bg-[#184230] text-white dark:border-[#2b7a57] dark:bg-[#2b7a57]'
                            : 'border-[#b7a98d] bg-white dark:border-[#496152] dark:bg-[#14211a]'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold ${
                              checked
                                ? 'text-[#78867d] line-through'
                                : 'text-[#1a2620] dark:text-[#f3efe6]'
                            }`}
                          >
                            {doc.name}
                          </span>
                          <span className="text-[11px] font-medium text-[#536158] dark:text-[#9eb0a5]">
                            {doc.mandatory ? t('roadmap.mandatoryTag') : t('roadmap.optionalTag')}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#536158] dark:text-[#9eb0a5]">
                          {doc.details}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Free Legal-Aid Contact Panel */}
          <section className="rounded-xl border border-[#e3dac8] bg-[#fffdf8] p-6 dark:border-[#24362c] dark:bg-[#14211a]">
            <h2 className="mb-4 border-b border-[#e3dac8] pb-3 text-base font-bold text-[#1a2620] dark:border-[#24362c] dark:text-[#f3efe6]">
              {t('roadmap.legalAidHeading')}
            </h2>

            <div className="space-y-3.5">
              {roadmap.legalAidContacts.map((aid) => {
                const isDialable = /^[0-9+\-\s]+$/.test(aid.phone);
                return (
                  <div
                    key={aid.id}
                    className="border-b border-[#e3dac8] pb-3.5 last:border-b-0 last:pb-0 dark:border-[#24362c]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#1a2620] dark:text-[#f3efe6]">
                          {aid.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#536158] dark:text-[#9eb0a5]">
                          {aid.coverage}
                        </p>
                      </div>

                      {isDialable ? (
                        <a
                          href={`tel:${aid.phone.replace(/\s+/g, '')}`}
                          className="font-tabular inline-flex shrink-0 items-center gap-1 rounded-md bg-[#184230] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#133627] dark:bg-[#2b7a57] dark:hover:bg-[#328c64]"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{aid.phone}</span>
                        </a>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#5c2f1e] dark:text-[#c9a76a]">
                          <MapPin className="h-3 w-3" />
                          <span>{t('common.inPerson')}</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-[#536158] dark:text-[#d8e1db]">
                      {aid.services}
                    </p>
                    {aid.address && (
                      <p className="mt-1 text-[11px] text-[#536158] dark:text-[#9eb0a5]">
                        {aid.address}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Next Action Prompt */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e3dac8] bg-[#fffdf8] px-6 py-4 dark:border-[#24362c] dark:bg-[#14211a]">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1a2620] dark:text-[#f3efe6]">
          <CheckCircle2 className="h-4 w-4 text-[#184230] dark:text-[#66c295]" />
          <span>{t('roadmap.newQueryPrompt')}</span>
        </div>
        <button
          type="button"
          onClick={onBackToIntake}
          className="rounded-md bg-[#184230] px-4 py-2 text-xs font-semibold text-white hover:bg-[#133627] dark:bg-[#2b7a57]"
        >
          {t('roadmap.backBtn')}
        </button>
      </div>
    </div>
  );
}
