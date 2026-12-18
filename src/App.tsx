import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ClarificationModal } from './components/ClarificationModal.tsx';
import { Header, type AppView } from './components/Header.tsx';
import { HistoryDashboard } from './components/HistoryDashboard.tsx';
import { IntakeHub } from './components/IntakeHub.tsx';
import { LegalAidDirectoryModal } from './components/LegalAidDirectoryModal.tsx';
import { RoadmapDashboard } from './components/RoadmapDashboard.tsx';
import { UtilityBar } from './components/UtilityBar.tsx';
import { applyLanguageDirection } from './i18n/config.ts';
import { auth, authFetch, getOptionalIdToken, logOut, signInWithGoogle } from './lib/firebase.ts';
import type {
  AppLanguage,
  ClarificationQuestion,
  LegalAidContact,
  LegalDomainId,
  NavigateResponse,
  RoadmapPayload,
  SavedRoadmapRecord,
} from './types/legal.ts';

export default function App() {
  const { t } = useTranslation();

  const [language, setLanguage] = useState<AppLanguage>('en');
  const [activeView, setActiveView] = useState<AppView>('navigate');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Intake state
  const [queryText, setQueryText] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<LegalDomainId | undefined>(undefined);
  const [province, setProvince] = useState('Khyber Pakhtunkhwa');
  const [district, setDistrict] = useState('Chitral (Lower & Upper)');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);

  // Clarification modal state
  const [clarificationQuestions, setClarificationQuestions] = useState<
    ClarificationQuestion[] | null
  >(null);

  // Active Roadmap state
  const [activeRoadmap, setActiveRoadmap] = useState<RoadmapPayload | null>(null);
  const [activeSavedId, setActiveSavedId] = useState<number | null>(null);
  const [checkedDocuments, setCheckedDocuments] = useState<string[]>([]);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isSavingRoadmap, setIsSavingRoadmap] = useState(false);

  // Saved Roadmaps History state
  const [savedRoadmaps, setSavedRoadmaps] = useState<SavedRoadmapRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Directory Modal state
  const [showDirectory, setShowDirectory] = useState(false);
  const [directoryContacts, setDirectoryContacts] = useState<LegalAidContact[]>([]);

  const handleLanguageChange = (lang: AppLanguage) => {
    setLanguage(lang);
    applyLanguageDirection(lang);
  };

  const fetchSavedRoadmaps = useCallback(async () => {
    if (!auth.currentUser) {
      setSavedRoadmaps([]);
      return;
    }
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await authFetch('/api/roadmaps');
      if (!res.ok) throw new Error('Failed to load saved roadmaps');
      const data = (await res.json()) as { roadmaps: SavedRoadmapRecord[] };
      setSavedRoadmaps(data.roadmaps ?? []);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : 'Unable to fetch saved roadmaps.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        try {
          await authFetch('/api/auth/sync', { method: 'POST' });
          await fetchSavedRoadmaps();
        } catch (err) {
          console.error('User sync error:', err);
        }
      } else {
        setSavedRoadmaps([]);
      }
    });
    return () => unsubscribe();
  }, [fetchSavedRoadmaps]);

  useEffect(() => {
    fetch('/api/directory')
      .then((r) => r.json())
      .then((data: { legalAid?: LegalAidContact[] }) => {
        if (Array.isArray(data.legalAid)) {
          setDirectoryContacts(data.legalAid);
        }
      })
      .catch(() => {
        // Directory loads lazily on retry if needed
      });
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google Sign-In error:', err);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setActiveSavedId(null);
  };

  const runNavigationRequest = async (opts: {
    clarifications?: Record<string, string>;
    skipClarifications?: boolean;
  }) => {
    setIsSubmitting(true);
    setIntakeError(null);
    try {
      const token = await getOptionalIdToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/navigate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          queryText,
          selectedDomain,
          language,
          province,
          district,
          clarifications: opts.clarifications,
          skipClarifications: opts.skipClarifications ?? false,
        }),
      });

      const data = (await res.json()) as NavigateResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate legal roadmap.');
      }

      if (data.status === 'clarification_needed' && data.clarifications) {
        setClarificationQuestions(data.clarifications);
        return;
      }

      if (data.status === 'roadmap_ready' && data.roadmap) {
        setClarificationQuestions(null);
        setActiveRoadmap(data.roadmap);
        setActiveSavedId(data.savedRoadmapId ?? null);
        setCheckedDocuments([]);
        setCompletedSteps([]);
        if (data.savedRoadmapId) {
          fetchSavedRoadmaps();
        }
      }
    } catch (err) {
      setIntakeError(err instanceof Error ? err.message : 'Unexpected error occurred.');
      setClarificationQuestions(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const persistProgress = async (nextDocs: string[], nextSteps: number[]) => {
    if (!activeSavedId || !auth.currentUser) return;
    try {
      await authFetch(`/api/roadmaps/${activeSavedId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({
          checkedDocuments: nextDocs,
          completedSteps: nextSteps,
        }),
      });
      setSavedRoadmaps((prev) =>
        prev.map((item) =>
          item.id === activeSavedId
            ? { ...item, checkedDocuments: nextDocs, completedSteps: nextSteps }
            : item,
        ),
      );
    } catch (err) {
      console.error('Failed to sync progress:', err);
    }
  };

  const handleToggleDocument = (docId: string) => {
    const nextDocs = checkedDocuments.includes(docId)
      ? checkedDocuments.filter((id) => id !== docId)
      : [...checkedDocuments, docId];
    setCheckedDocuments(nextDocs);
    persistProgress(nextDocs, completedSteps);
  };

  const handleToggleStep = (stepNumber: number) => {
    const nextSteps = completedSteps.includes(stepNumber)
      ? completedSteps.filter((n) => n !== stepNumber)
      : [...completedSteps, stepNumber];
    setCompletedSteps(nextSteps);
    persistProgress(checkedDocuments, nextSteps);
  };

  const handleSaveCurrentRoadmap = async () => {
    if (!activeRoadmap) return;
    if (!user) {
      await handleSignIn();
      if (!auth.currentUser) return;
    }

    setIsSavingRoadmap(true);
    try {
      const res = await authFetch('/api/roadmaps', {
        method: 'POST',
        body: JSON.stringify({
          queryText: queryText || activeRoadmap.summaryTitle,
          language,
          province: activeRoadmap.jurisdiction,
          district: activeRoadmap.district,
          roadmap: activeRoadmap,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { roadmap: SavedRoadmapRecord };
        setActiveSavedId(data.roadmap.id);
        await fetchSavedRoadmaps();
      }
    } catch (err) {
      console.error('Save roadmap failed:', err);
    } finally {
      setIsSavingRoadmap(false);
    }
  };

  const handleOpenSavedRoadmap = (record: SavedRoadmapRecord) => {
    setActiveRoadmap(record.roadmapJson);
    setActiveSavedId(record.id);
    setCheckedDocuments(record.checkedDocuments ?? []);
    setCompletedSteps(record.completedSteps ?? []);
    setActiveView('navigate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSavedRoadmap = async (id: number) => {
    try {
      const res = await authFetch(`/api/roadmaps/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSavedRoadmaps((prev) => prev.filter((r) => r.id !== id));
        if (activeSavedId === id) {
          setActiveSavedId(null);
        }
      }
    } catch (err) {
      console.error('Delete roadmap failed:', err);
    }
  };

  const handleNavigateView = (view: AppView, anchorId?: string) => {
    setActiveView(view);
    if (view === 'navigate' && anchorId) {
      setActiveRoadmap(null);
      setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      <Header
        activeView={activeView}
        onNavigateView={handleNavigateView}
        onOpenLegalAid={() => setShowDirectory(true)}
        user={user}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <UtilityBar
        language={language}
        onChangeLanguage={handleLanguageChange}
        onOpenLegalAid={() => setShowDirectory(true)}
        onSelectSavedMobile={() => setActiveView('saved')}
      />

      <main className="flex-1">
        {activeView === 'saved' ? (
          <HistoryDashboard
            user={user}
            roadmaps={savedRoadmaps}
            loading={historyLoading}
            errorMsg={historyError}
            language={language}
            onSignIn={handleSignIn}
            onOpenRoadmap={handleOpenSavedRoadmap}
            onDeleteRoadmap={handleDeleteSavedRoadmap}
            onStartNew={() => {
              setActiveRoadmap(null);
              setActiveView('navigate');
            }}
          />
        ) : activeRoadmap ? (
          <RoadmapDashboard
            roadmap={activeRoadmap}
            language={language}
            checkedDocuments={checkedDocuments}
            completedSteps={completedSteps}
            onToggleDocument={handleToggleDocument}
            onToggleStep={handleToggleStep}
            onBackToIntake={() => {
              setActiveRoadmap(null);
              setActiveSavedId(null);
            }}
            isSaved={activeSavedId !== null}
            isSaving={isSavingRoadmap}
            onSaveRoadmap={handleSaveCurrentRoadmap}
          />
        ) : (
          <IntakeHub
            language={language}
            queryText={queryText}
            onChangeQuery={setQueryText}
            selectedDomain={selectedDomain}
            onSelectDomain={setSelectedDomain}
            province={province}
            onChangeProvince={setProvince}
            district={district}
            onChangeDistrict={setDistrict}
            isSubmitting={isSubmitting}
            errorMsg={intakeError}
            onSubmit={() => runNavigationRequest({})}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-slate-500 sm:px-6">
          <p>
            {t('brand')} · Khyber Pakhtunkhwa &amp; Pakistan Civic Legal Navigation
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowDirectory(true)}
              className="hover:text-slate-900"
            >
              {t('nav.legalAid')}
            </button>
            <span aria-hidden="true">·</span>
            <span>Legal Information Only (Not Legal Advice)</span>
          </div>
        </div>
      </footer>

      {clarificationQuestions && (
        <ClarificationModal
          questions={clarificationQuestions}
          isSubmitting={isSubmitting}
          onSubmitAnswers={(answers) => runNavigationRequest({ clarifications: answers })}
          onSkip={() => runNavigationRequest({ skipClarifications: true })}
          onClose={() => setClarificationQuestions(null)}
        />
      )}

      {showDirectory && (
        <LegalAidDirectoryModal
          contacts={
            directoryContacts.length > 0
              ? directoryContacts
              : activeRoadmap?.legalAidContacts ?? []
          }
          onClose={() => setShowDirectory(false)}
        />
      )}
    </div>
  );
}
