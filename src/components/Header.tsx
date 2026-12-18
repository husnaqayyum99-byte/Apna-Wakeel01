import type { User } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from './BrandLogo.tsx';

export type AppView = 'navigate' | 'saved';

interface HeaderProps {
  activeView: AppView;
  onNavigateView: (view: AppView, anchorId?: string) => void;
  onOpenLegalAid: () => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  activeView,
  onNavigateView,
  onOpenLegalAid,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
        {/* Zone 1: Brand Title (single line, no descriptor/badges attached) */}
        <button
          type="button"
          onClick={() => onNavigateView('navigate')}
          className="flex shrink-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <BrandLogo className="h-8 w-8 shrink-0" />
          <span className="whitespace-nowrap text-lg font-bold tracking-tight text-slate-900">
            {t('brand')}
          </span>
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <button
            type="button"
            onClick={() => onNavigateView('navigate', 'intake-hub')}
            className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors ${
              activeView === 'navigate'
                ? 'border-amber-600 text-slate-900'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            {t('nav.navigate')}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('navigate', 'domain-categories')}
            className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 transition-colors hover:text-slate-900"
          >
            {t('nav.categories')}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('saved')}
            className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors ${
              activeView === 'saved'
                ? 'border-amber-600 text-slate-900'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            {t('nav.saved')}
          </button>
          <button
            type="button"
            onClick={onOpenLegalAid}
            className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 transition-colors hover:text-slate-900"
          >
            {t('nav.legalAid')}
          </button>
        </nav>

        {/* Zone 3: 1 primary auth action */}
        <div className="flex shrink-0 items-center gap-3">
          {authLoading ? (
            <span className="h-9 w-24 animate-pulse rounded-lg bg-slate-100" />
          ) : user ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateView('saved')}
                className="max-w-[140px] truncate text-xs font-medium text-slate-700 hover:text-slate-900"
                title={user.email ?? undefined}
              >
                {user.displayName?.split(' ')[0] || user.email?.split('@')[0]}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t('auth.signOut')}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              {t('auth.signIn')}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
