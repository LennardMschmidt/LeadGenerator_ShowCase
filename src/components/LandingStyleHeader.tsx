import { useI18n } from '../i18n';

interface LandingStyleHeaderProps {
  isAuthenticated: boolean;
  onLoginClick: () => void;
  onStartTrialClick: () => void;
  onDashboardClick: () => void;
  onNavigateFeatures: () => void;
  onNavigateWorkflow: () => void;
  onNavigatePricing: () => void;
  onNavigateFaq: () => void;
}

export function LandingStyleHeader({
  isAuthenticated,
  onLoginClick,
  onStartTrialClick,
  onDashboardClick,
  onNavigateFeatures,
  onNavigateWorkflow,
  onNavigatePricing,
  onNavigateFaq,
}: LandingStyleHeaderProps) {
  const { language, setLanguage, t } = useI18n();

  const labels =
    language === 'de'
      ? {
          features: 'Funktionen',
          faq: 'FAQ',
          login: 'Login',
          dashboard: 'Dashboard',
          cta: 'Kostenlos starten',
        }
      : {
          features: 'Features',
          faq: 'FAQ',
          login: t('header.logIn'),
          dashboard: t('header.dashboard'),
          cta: t('header.tryFree'),
        };

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-[#0B0E14]/80 backdrop-blur-lg">
      <div className="mx-auto flex h-20 w-full max-w-[1200px] items-center justify-between px-6 md:px-8">
        <a className="flex items-center gap-3" href="/">
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/20">
            <span className="text-sm font-bold">⚡</span>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">{t('common.appName')}</span>
        </a>

        <nav className="hidden items-center gap-8 md:flex">
          <button
            type="button"
            onClick={onNavigateFeatures}
            className="text-sm font-medium text-slate-400 transition-colors hover:text-white"
          >
            {labels.features}
          </button>
          <button
            type="button"
            onClick={onNavigateWorkflow}
            className="text-sm font-medium text-slate-400 transition-colors hover:text-white"
          >
            {t('header.howItWorks')}
          </button>
          <button
            type="button"
            onClick={onNavigatePricing}
            className="text-sm font-medium text-slate-400 transition-colors hover:text-white"
          >
            {t('header.pricing')}
          </button>
          <button
            type="button"
            onClick={onNavigateFaq}
            className="text-sm font-medium text-slate-400 transition-colors hover:text-white"
          >
            {labels.faq}
          </button>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center rounded-lg border border-white/10 bg-[#151921]/70 p-1 backdrop-blur-md sm:inline-flex">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`h-7 min-w-[2.2rem] rounded-md px-2 text-[11px] font-semibold transition-colors ${
                language === 'en'
                  ? 'bg-blue-500 text-white shadow-[0_0_12px_rgba(59,130,246,0.25)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('de')}
              className={`h-7 min-w-[2.2rem] rounded-md px-2 text-[11px] font-semibold transition-colors ${
                language === 'de'
                  ? 'bg-blue-500 text-white shadow-[0_0_12px_rgba(59,130,246,0.25)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              DE
            </button>
          </div>

          <button
            type="button"
            onClick={isAuthenticated ? onDashboardClick : onLoginClick}
            className="hidden text-sm font-medium text-slate-400 transition-colors hover:text-white sm:inline"
          >
            {isAuthenticated ? labels.dashboard : labels.login}
          </button>

          <button
            type="button"
            onClick={isAuthenticated ? onDashboardClick : onStartTrialClick}
            className="h-10 rounded-lg bg-blue-500 px-5 text-sm font-semibold text-white shadow-[0_0_15px_rgba(59,130,246,0.2)] transition-colors hover:bg-blue-600"
          >
            {labels.cta}
          </button>
        </div>
      </div>
    </header>
  );
}
