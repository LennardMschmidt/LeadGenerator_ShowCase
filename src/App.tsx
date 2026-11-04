import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { LandingStyleHeader } from './components/LandingStyleHeader';
import { LandingStyleFooter } from './components/LandingStyleFooter';
import { ImpressumPage } from './components/ImpressumPage';
import { DatenschutzPage } from './components/DatenschutzPage';
import { CookiePolicyPage } from './components/CookiePolicyPage';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { LoginModal } from './components/LoginModal';
import { ResetPasswordPage } from './components/ResetPasswordPage';
import { StripeReturnPage } from './components/StripeReturnPage';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { BusinessProfilePage } from './components/dashboard/BusinessProfilePage';
import { SavedSearchesPage } from './components/dashboard/SavedSearchesPage';
import { BillingPage } from './components/dashboard/BillingPage';
import { AccountSettingsPage } from './components/dashboard/AccountSettingsPage';
import { LandingPageFrame } from './components/LandingPageFrame';
import { DashboardShellLayout } from './components/dashboard/DashboardShellLayout';
import {
  BackendApiError,
  createCheckoutSessionInBackend,
  fetchAccountDetailsFromBackend,
} from './components/dashboard/api';
import {
  capturePendingCheckoutFromUrl,
  clearPendingCheckout,
  getPendingCheckout,
} from './lib/pendingCheckout';
import {
  getSupabaseSessionUser,
  restoreSupabaseSession,
  signOutFromSupabase,
} from './lib/supabaseAuth';

const SHOWCASE_MODE = String(import.meta.env.VITE_SHOWCASE_MODE ?? '').toLowerCase() === 'true';

type AppRoute =
  | '/'
  | '/dashboard'
  | '/business-profile'
  | '/saved-searches'
  | '/billing'
  | '/billing/success'
  | '/billing/cancel'
  | '/billing/portal-return'
  | '/account-settings'
  | '/reset-password'
  | '/impressum'
  | '/datenschutz'
  | '/cookie-policy'
  | '__protected_unknown__';

type LandingSectionId = 'features' | 'workflow' | 'pricing' | 'faq';
type DashboardFocusTarget = 'search' | 'inbox';

const getRouteFromPathname = (pathname: string): AppRoute => {
  if (pathname === '/') {
    return '/';
  }

  if (pathname === '/dashboard') {
    return '/dashboard';
  }

  if (pathname === '/business-profile') {
    return '/business-profile';
  }

  if (pathname === '/saved-searches') {
    return '/saved-searches';
  }

  if (pathname === '/billing') {
    return '/billing';
  }

  if (pathname === '/billing/success') {
    return '/billing/success';
  }

  if (pathname === '/billing/cancel') {
    return '/billing/cancel';
  }

  if (pathname === '/billing/portal-return') {
    return '/billing/portal-return';
  }

  if (pathname === '/account-settings') {
    return '/account-settings';
  }

  if (pathname === '/reset-password') {
    return '/reset-password';
  }

  if (pathname === '/impressum') {
    return '/impressum';
  }

  if (pathname === '/datenschutz') {
    return '/datenschutz';
  }

  if (pathname === '/cookie-policy') {
    return '/cookie-policy';
  }

  return '__protected_unknown__';
};

const normalizeRecoveryRouteFromHash = (): string => {
  if (typeof window === 'undefined') {
    return '/';
  }

  const pathname = window.location.pathname;
  if (pathname !== '/') {
    return pathname;
  }

  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw);
  const recoveryType = hashParams.get('type');
  const hasAccessToken = typeof hashParams.get('access_token') === 'string';
  const hasRefreshToken = typeof hashParams.get('refresh_token') === 'string';

  if (recoveryType === 'recovery' && hasAccessToken && hasRefreshToken) {
    window.history.replaceState(
      {},
      '',
      `/reset-password${window.location.search}${window.location.hash}`,
    );
    return '/reset-password';
  }

  return pathname;
};

const FullScreenLoadingState = ({ title, description }: { title: string; description: string }) => (
  <div className="relative min-h-screen w-full overflow-x-clip bg-[#0a0a0f] text-white">
    <div
      className="fixed inset-0"
      style={{
        background:
          'radial-gradient(circle at 18% 12%, rgba(56, 189, 248, 0.18), transparent 45%), radial-gradient(circle at 82% 88%, rgba(139, 92, 246, 0.16), transparent 44%)',
      }}
    />
    <div className="fixed inset-0 opacity-[0.03] pointer-events-none">
      <div
        className="h-full w-full"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />
    </div>
    <div className="relative z-10 flex min-h-screen items-center justify-center px-6">
      <div
        className="w-full max-w-lg rounded-2xl border p-8 backdrop-blur-sm"
        style={{
          borderColor: 'rgba(255, 255, 255, 0.14)',
          background: 'linear-gradient(145deg, rgba(15, 23, 42, 0.78), rgba(2, 6, 23, 0.6))',
          boxShadow:
            '0 0 0 1px rgba(96, 165, 250, 0.22), 0 24px 70px rgba(2, 6, 23, 0.5), 0 0 54px rgba(59, 130, 246, 0.16)',
        }}
      >
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-400/35 bg-blue-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-blue-200">
          Loading
        </div>
        <h2 className="mb-2 text-2xl font-semibold text-white">{title}</h2>
        <p className="mb-6 text-sm leading-relaxed text-gray-300">{description}</p>
        <div
          className="relative h-2 w-full overflow-hidden rounded-full"
          style={{ background: 'rgba(148, 163, 184, 0.22)' }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              width: '44%',
              borderRadius: '9999px',
              background: 'linear-gradient(90deg, rgba(56, 189, 248, 0.95), rgba(139, 92, 246, 0.95))',
              boxShadow: '0 0 16px rgba(56, 189, 248, 0.5)',
              animation: 'leadgen-loading-bar 1.5s ease-in-out infinite',
            }}
          />
        </div>
      </div>
    </div>
    <style>{`
      @keyframes leadgen-loading-bar {
        0% { transform: translateX(-115%); opacity: 0.35; }
        50% { opacity: 1; }
        100% { transform: translateX(245%); opacity: 0.35; }
      }
    `}</style>
  </div>
);

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [authModalInitialView, setAuthModalInitialView] = useState<'login' | 'register'>('login');
  const [authModalInitialEmail, setAuthModalInitialEmail] = useState('');
  const [isResumingPendingCheckout, setIsResumingPendingCheckout] = useState(false);
  const [hasBillingAccess, setHasBillingAccess] = useState<boolean | null>(null);
  const [dashboardFocusRequest, setDashboardFocusRequest] = useState<{
    target: DashboardFocusTarget;
    nonce: number;
  } | null>(null);
  const [isDashboardNewSearchActive, setIsDashboardNewSearchActive] = useState(false);
  const [landingScrollRequest, setLandingScrollRequest] = useState<{
    sectionId: LandingSectionId;
    nonce: number;
  } | null>(null);
  const [route, setRoute] = useState<AppRoute>(() =>
    getRouteFromPathname(normalizeRecoveryRouteFromHash()),
  );

  useEffect(() => {
    let isMounted = true;

    const loadAuthState = async () => {
      if (SHOWCASE_MODE) {
        if (!isMounted) {
          return;
        }
        setIsAuthenticated(true);
        setHasBillingAccess(true);
        setIsAuthLoading(false);
        return;
      }

      try {
        capturePendingCheckoutFromUrl();
        const hasSession = await restoreSupabaseSession();
        if (!isMounted) {
          return;
        }

        if (hasSession && getPendingCheckout()) {
          setIsResumingPendingCheckout(true);
        }

        setIsAuthenticated(hasSession);
      } catch {
        if (!isMounted) {
          return;
        }
        setIsAuthenticated(false);
      }
      setIsAuthLoading(false);
    };

    void loadAuthState();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(getRouteFromPathname(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (nextRoute: AppRoute) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateDashboard = () => {
    setIsDashboardNewSearchActive(false);
    navigate('/dashboard');
  };

  const navigateDashboardToLeadInbox = () => {
    setIsDashboardNewSearchActive(false);
    setDashboardFocusRequest({
      target: 'inbox',
      nonce: Date.now(),
    });
    navigate('/dashboard');
  };

  const navigateDashboardToNewSearch = () => {
    setIsDashboardNewSearchActive(true);
    setDashboardFocusRequest({
      target: 'search',
      nonce: Date.now(),
    });
    navigate('/dashboard');
  };

  const navigateToLandingSection = (sectionId: LandingSectionId) => {
    setLandingScrollRequest({ sectionId, nonce: Date.now() });
    navigate('/');
  };

  useEffect(() => {
    if (route !== '/' || !landingScrollRequest) {
      return;
    }

    const resetTimer = window.setTimeout(() => {
      setLandingScrollRequest(null);
    }, 1800);

    return () => {
      window.clearTimeout(resetTimer);
    };
  }, [landingScrollRequest, route]);

  useEffect(() => {
    if (isAuthLoading || isAuthenticated) {
      return;
    }

    let isMounted = true;

    const refreshAuthFromStorage = async () => {
      try {
        const hasSession = await restoreSupabaseSession();
        if (!isMounted || !hasSession) {
          return;
        }

        if (getPendingCheckout()) {
          setIsResumingPendingCheckout(true);
        }
        setIsAuthenticated(true);
        setIsLoginOpen(false);
      } catch {
        // Ignore transient auth refresh errors and keep current UI state.
      }
    };

    const handleFocus = () => {
      void refreshAuthFromStorage();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void refreshAuthFromStorage();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthLoading, isAuthenticated]);

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated) {
      return;
    }

    const pendingCheckout = getPendingCheckout();
    if (!pendingCheckout) {
      setIsResumingPendingCheckout(false);
      return;
    }

    const sessionUser = getSupabaseSessionUser();
    if (
      sessionUser?.email &&
      sessionUser.email.trim().toLowerCase() !== pendingCheckout.email
    ) {
      clearPendingCheckout();
      setIsResumingPendingCheckout(false);
      return;
    }

    let isMounted = true;
    setIsResumingPendingCheckout(true);
    setIsLoginOpen(false);

    const resumeCheckout = async () => {
      try {
        const checkout = await createCheckoutSessionInBackend(pendingCheckout.plan);
        clearPendingCheckout();
        window.location.assign(checkout.url);
        return;
      } catch (error) {
        clearPendingCheckout();
        if (
          isMounted &&
          error instanceof BackendApiError &&
          error.code === 'SUBSCRIPTION_ALREADY_ACTIVE'
        ) {
          navigateDashboard();
        }
      } finally {
        if (isMounted) {
          setIsResumingPendingCheckout(false);
        }
      }
    };

    void resumeCheckout();

    return () => {
      isMounted = false;
    };
  }, [isAuthLoading, isAuthenticated]);

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated) {
      setHasBillingAccess(null);
      return;
    }

    let isMounted = true;

    const loadBillingAccess = async () => {
      try {
        const account = await fetchAccountDetailsFromBackend();
        if (!isMounted) {
          return;
        }

        const status = account.subscriptionStatus.toLowerCase();
        const periodEnd = account.currentPeriodEnd
          ? Date.parse(account.currentPeriodEnd)
          : Number.NaN;
        const hasFuturePeriodEnd = Number.isFinite(periodEnd) && periodEnd > Date.now();
        const canUseApp =
          status === 'active' ||
          status === 'trialing' ||
          status === 'past_due' ||
          (status === 'cancelled' && hasFuturePeriodEnd);
        setHasBillingAccess(canUseApp);
      } catch {
        if (!isMounted) {
          return;
        }
        setHasBillingAccess(null);
      }
    };

    void loadBillingAccess();

    return () => {
      isMounted = false;
    };
  }, [isAuthLoading, isAuthenticated, route]);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (isResumingPendingCheckout) {
      return;
    }

    const isPublicRoute =
      route === '/' ||
      route === '/reset-password' ||
      route === '/billing/success' ||
      route === '/billing/cancel' ||
      route === '/billing/portal-return' ||
      route === '/impressum' ||
      route === '/datenschutz' ||
      route === '/cookie-policy';
    const isProtectedRoute = !isPublicRoute;
    if (isProtectedRoute && !isAuthenticated) {
      setIsLoginOpen(true);
      navigate('/');
      return;
    }

    if (route === '__protected_unknown__' && isAuthenticated) {
      navigateDashboard();
      return;
    }

    if (
      isAuthenticated &&
      hasBillingAccess === false &&
      route !== '/billing' &&
      route !== '/billing/success' &&
      route !== '/billing/cancel' &&
      route !== '/billing/portal-return'
    ) {
      navigate('/billing');
    }
  }, [route, isAuthenticated, isAuthLoading, hasBillingAccess, isResumingPendingCheckout]);

  useEffect(() => {
    if (route !== '/dashboard' && isDashboardNewSearchActive) {
      setIsDashboardNewSearchActive(false);
    }
  }, [isDashboardNewSearchActive, route]);

  const openLoginModal = () => {
    setAuthModalInitialView('login');
    setAuthModalInitialEmail('');
    setIsLoginOpen(true);
  };

  const openRegisterModal = (prefilledEmail?: string) => {
    setAuthModalInitialView('register');
    setAuthModalInitialEmail(prefilledEmail?.trim() ?? '');
    setIsLoginOpen(true);
  };

  const handleAuthenticated = () => {
    if (getPendingCheckout()) {
      setIsResumingPendingCheckout(true);
    }
    setIsAuthenticated(true);
    setIsLoginOpen(false);
    navigateDashboard();
  };

  const handleLogout = async () => {
    if (SHOWCASE_MODE) {
      setIsAuthenticated(true);
      setHasBillingAccess(true);
      setIsResumingPendingCheckout(false);
      setIsLoginOpen(false);
      navigate('/');
      return;
    }

    await signOutFromSupabase();
    setIsAuthenticated(false);
    setIsResumingPendingCheckout(false);
    setIsLoginOpen(false);
    navigate('/');
  };

  const handleReturnToLoginFromReset = () => {
    navigate('/');
    setIsLoginOpen(true);
  };

  const hasFeatureAccess = hasBillingAccess === true;
  const showDashboard = route === '/dashboard' && isAuthenticated && hasFeatureAccess;
  const showBusinessProfile =
    route === '/business-profile' && isAuthenticated && hasFeatureAccess;
  const showSavedSearches =
    route === '/saved-searches' && isAuthenticated && hasFeatureAccess;
  const showBilling = route === '/billing' && isAuthenticated;
  const showBillingSuccess = route === '/billing/success';
  const showBillingCancel = route === '/billing/cancel';
  const showBillingPortalReturn = route === '/billing/portal-return';
  const showAccountSettings =
    route === '/account-settings' && isAuthenticated && hasFeatureAccess;
  const isDashboardShellRoute =
    showDashboard || showBusinessProfile || showSavedSearches || showBilling || showAccountSettings;
  const showResetPassword = route === '/reset-password';
  const showImpressum = route === '/impressum';
  const showDatenschutz = route === '/datenschutz';
  const showCookiePolicy = route === '/cookie-policy';

  if (isResumingPendingCheckout && isAuthenticated) {
    return (
      <FullScreenLoadingState
        title="Preparing your checkout"
        description="We are connecting your account to Stripe and syncing your subscription session."
      />
    );
  }

  if (
    isAuthenticated &&
    hasBillingAccess === null &&
    (route === '/dashboard' ||
      route === '/business-profile' ||
      route === '/saved-searches' ||
      route === '/account-settings')
  ) {
    return (
      <FullScreenLoadingState
        title="Loading your dashboard"
        description="We are validating your account access and fetching your current billing status."
      />
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#0a0a0f] text-white">
      {!isDashboardShellRoute ? (
        <>
          <div
            className="fixed inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 10% 8%, rgba(34, 211, 238, 0.16), transparent 40%), radial-gradient(circle at 86% 18%, rgba(59, 130, 246, 0.15), transparent 42%), radial-gradient(circle at 74% 84%, rgba(168, 85, 247, 0.14), transparent 44%)',
            }}
          />
          <div
            className="fixed inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}
          />
        </>
      ) : null}

      {isAuthLoading ? null : showDashboard ? (
        <DashboardShellLayout
          activeModule={isDashboardNewSearchActive ? 'new-search' : 'dashboard'}
          onNavigateHome={() => navigate('/')}
          onNavigateDashboard={navigateDashboardToLeadInbox}
          onNavigateNewSearch={navigateDashboardToNewSearch}
          onNavigateBusinessProfile={() => navigate('/business-profile')}
          onNavigateSavedSearches={() => navigate('/saved-searches')}
          onNavigateBilling={() => navigate('/billing')}
          onNavigateAccountSettings={() => navigate('/account-settings')}
          onLogout={() => {
            void handleLogout();
          }}
        >
          <DashboardPage
            onNavigateHome={() => navigate('/')}
            onNavigateDashboard={navigateDashboard}
            onNavigateBusinessProfile={() => navigate('/business-profile')}
            onNavigateSavedSearches={() => navigate('/saved-searches')}
            onNavigateBilling={() => navigate('/billing')}
            onNavigateAccountSettings={() => navigate('/account-settings')}
            onLogout={() => {
              void handleLogout();
            }}
            focusRequest={dashboardFocusRequest}
          />
        </DashboardShellLayout>
      ) : showBusinessProfile ? (
        <DashboardShellLayout
          activeModule="business-profile"
          onNavigateHome={() => navigate('/')}
          onNavigateDashboard={navigateDashboardToLeadInbox}
          onNavigateNewSearch={navigateDashboardToNewSearch}
          onNavigateBusinessProfile={() => navigate('/business-profile')}
          onNavigateSavedSearches={() => navigate('/saved-searches')}
          onNavigateBilling={() => navigate('/billing')}
          onNavigateAccountSettings={() => navigate('/account-settings')}
          onLogout={() => {
            void handleLogout();
          }}
        >
          <BusinessProfilePage
            onNavigateHome={() => navigate('/')}
            onNavigateDashboard={navigateDashboard}
            onNavigateBusinessProfile={() => navigate('/business-profile')}
            onNavigateSavedSearches={() => navigate('/saved-searches')}
            onNavigateBilling={() => navigate('/billing')}
            onNavigateAccountSettings={() => navigate('/account-settings')}
            onLogout={() => {
              void handleLogout();
            }}
          />
        </DashboardShellLayout>
      ) : showSavedSearches ? (
        <DashboardShellLayout
          activeModule="saved-searches"
          onNavigateHome={() => navigate('/')}
          onNavigateDashboard={navigateDashboardToLeadInbox}
          onNavigateNewSearch={navigateDashboardToNewSearch}
          onNavigateBusinessProfile={() => navigate('/business-profile')}
          onNavigateSavedSearches={() => navigate('/saved-searches')}
          onNavigateBilling={() => navigate('/billing')}
          onNavigateAccountSettings={() => navigate('/account-settings')}
          onLogout={() => {
            void handleLogout();
          }}
        >
          <SavedSearchesPage
            onNavigateHome={() => navigate('/')}
            onNavigateDashboard={navigateDashboard}
            onNavigateBusinessProfile={() => navigate('/business-profile')}
            onNavigateSavedSearches={() => navigate('/saved-searches')}
            onNavigateBilling={() => navigate('/billing')}
            onNavigateAccountSettings={() => navigate('/account-settings')}
            onLogout={() => {
              void handleLogout();
            }}
          />
        </DashboardShellLayout>
      ) : showBilling ? (
        <DashboardShellLayout
          activeModule="billing"
          hideAccountMenu={hasBillingAccess === false}
          onNavigateHome={() => navigate('/')}
          onNavigateDashboard={navigateDashboardToLeadInbox}
          onNavigateNewSearch={navigateDashboardToNewSearch}
          onNavigateBusinessProfile={() => navigate('/business-profile')}
          onNavigateSavedSearches={() => navigate('/saved-searches')}
          onNavigateBilling={() => navigate('/billing')}
          onNavigateAccountSettings={() => navigate('/account-settings')}
          onLogout={() => {
            void handleLogout();
          }}
        >
          <BillingPage
            onNavigateHome={() => navigate('/')}
            onNavigateDashboard={navigateDashboard}
            onNavigateBusinessProfile={() => navigate('/business-profile')}
            onNavigateSavedSearches={() => navigate('/saved-searches')}
            onNavigateBilling={() => navigate('/billing')}
            onNavigateAccountSettings={() => navigate('/account-settings')}
            onLogout={() => {
              void handleLogout();
            }}
            billingAccessStatus={hasBillingAccess}
          />
        </DashboardShellLayout>
      ) : showBillingSuccess ? (
        <>
          <Header
            onLoginClick={openLoginModal}
            showDashboardShortcut={isAuthenticated}
            onDashboardClick={navigateDashboard}
          />
          <StripeReturnPage
            variant="success"
            isAuthenticated={isAuthenticated}
            onNavigateHome={() => navigate('/')}
            onNavigateDashboard={navigateDashboard}
            onNavigateBilling={() => navigate('/billing')}
            onOpenLogin={openLoginModal}
          />
          <Footer
            onNavigateDatenschutz={() => navigate('/datenschutz')}
            onNavigateImpressum={() => navigate('/impressum')}
          />
        </>
      ) : showBillingCancel ? (
        <>
          <Header
            onLoginClick={openLoginModal}
            showDashboardShortcut={isAuthenticated}
            onDashboardClick={navigateDashboard}
          />
          <StripeReturnPage
            variant="cancel"
            isAuthenticated={isAuthenticated}
            onNavigateHome={() => navigate('/')}
            onNavigateDashboard={navigateDashboard}
            onNavigateBilling={() => navigate('/billing')}
            onOpenLogin={openLoginModal}
          />
          <Footer
            onNavigateDatenschutz={() => navigate('/datenschutz')}
            onNavigateImpressum={() => navigate('/impressum')}
          />
        </>
      ) : showBillingPortalReturn ? (
        <>
          <Header
            onLoginClick={openLoginModal}
            showDashboardShortcut={isAuthenticated}
            onDashboardClick={navigateDashboard}
          />
          <StripeReturnPage
            variant="portal"
            isAuthenticated={isAuthenticated}
            onNavigateHome={() => navigate('/')}
            onNavigateDashboard={navigateDashboard}
            onNavigateBilling={() => navigate('/billing')}
            onOpenLogin={openLoginModal}
          />
          <Footer
            onNavigateDatenschutz={() => navigate('/datenschutz')}
            onNavigateImpressum={() => navigate('/impressum')}
          />
        </>
      ) : showAccountSettings ? (
        <DashboardShellLayout
          activeModule="account-settings"
          onNavigateHome={() => navigate('/')}
          onNavigateDashboard={navigateDashboardToLeadInbox}
          onNavigateNewSearch={navigateDashboardToNewSearch}
          onNavigateBusinessProfile={() => navigate('/business-profile')}
          onNavigateSavedSearches={() => navigate('/saved-searches')}
          onNavigateBilling={() => navigate('/billing')}
          onNavigateAccountSettings={() => navigate('/account-settings')}
          onLogout={() => {
            void handleLogout();
          }}
        >
          <AccountSettingsPage
            onNavigateHome={() => navigate('/')}
            onNavigateDashboard={navigateDashboard}
            onNavigateBusinessProfile={() => navigate('/business-profile')}
            onNavigateSavedSearches={() => navigate('/saved-searches')}
            onNavigateBilling={() => navigate('/billing')}
            onNavigateAccountSettings={() => navigate('/account-settings')}
            onLogout={() => {
              void handleLogout();
            }}
          />
        </DashboardShellLayout>
      ) : showResetPassword ? (
        <ResetPasswordPage
          onBackHome={() => navigate('/')}
          onBackToLogin={handleReturnToLoginFromReset}
        />
      ) : showImpressum ? (
        <div className="flex min-h-screen flex-col">
          <LandingStyleHeader
            isAuthenticated={isAuthenticated}
            onLoginClick={openLoginModal}
            onStartTrialClick={() => openRegisterModal()}
            onDashboardClick={navigateDashboard}
            onNavigateFeatures={() => navigateToLandingSection('features')}
            onNavigateWorkflow={() => navigateToLandingSection('workflow')}
            onNavigatePricing={() => navigateToLandingSection('pricing')}
            onNavigateFaq={() => navigateToLandingSection('faq')}
          />
          <div className="flex-1">
            <ImpressumPage />
          </div>
          <LandingStyleFooter
            onNavigateDatenschutz={() => navigate('/datenschutz')}
            onNavigateImpressum={() => navigate('/impressum')}
            onNavigateCookiePolicy={() => navigate('/cookie-policy')}
            onNavigateFeatures={() => navigateToLandingSection('features')}
            onNavigateWorkflow={() => navigateToLandingSection('workflow')}
            onNavigatePricing={() => navigateToLandingSection('pricing')}
            onNavigateFaq={() => navigateToLandingSection('faq')}
          />
        </div>
      ) : showDatenschutz ? (
        <>
          <LandingStyleHeader
            isAuthenticated={isAuthenticated}
            onLoginClick={openLoginModal}
            onStartTrialClick={() => openRegisterModal()}
            onDashboardClick={navigateDashboard}
            onNavigateFeatures={() => navigateToLandingSection('features')}
            onNavigateWorkflow={() => navigateToLandingSection('workflow')}
            onNavigatePricing={() => navigateToLandingSection('pricing')}
            onNavigateFaq={() => navigateToLandingSection('faq')}
          />
          <DatenschutzPage />
          <LandingStyleFooter
            onNavigateDatenschutz={() => navigate('/datenschutz')}
            onNavigateImpressum={() => navigate('/impressum')}
            onNavigateCookiePolicy={() => navigate('/cookie-policy')}
            onNavigateFeatures={() => navigateToLandingSection('features')}
            onNavigateWorkflow={() => navigateToLandingSection('workflow')}
            onNavigatePricing={() => navigateToLandingSection('pricing')}
            onNavigateFaq={() => navigateToLandingSection('faq')}
          />
        </>
      ) : showCookiePolicy ? (
        <>
          <LandingStyleHeader
            isAuthenticated={isAuthenticated}
            onLoginClick={openLoginModal}
            onStartTrialClick={() => openRegisterModal()}
            onDashboardClick={navigateDashboard}
            onNavigateFeatures={() => navigateToLandingSection('features')}
            onNavigateWorkflow={() => navigateToLandingSection('workflow')}
            onNavigatePricing={() => navigateToLandingSection('pricing')}
            onNavigateFaq={() => navigateToLandingSection('faq')}
          />
          <CookiePolicyPage />
          <LandingStyleFooter
            onNavigateDatenschutz={() => navigate('/datenschutz')}
            onNavigateImpressum={() => navigate('/impressum')}
            onNavigateCookiePolicy={() => navigate('/cookie-policy')}
            onNavigateFeatures={() => navigateToLandingSection('features')}
            onNavigateWorkflow={() => navigateToLandingSection('workflow')}
            onNavigatePricing={() => navigateToLandingSection('pricing')}
            onNavigateFaq={() => navigateToLandingSection('faq')}
          />
        </>
      ) : (
        <LandingPageFrame
          isAuthenticated={isAuthenticated}
          onLoginClick={openLoginModal}
          onStartTrial={openRegisterModal}
          onDashboardClick={navigateDashboard}
          onNavigateDatenschutz={() => navigate('/datenschutz')}
          onNavigateImpressum={() => navigate('/impressum')}
          onNavigateCookiePolicy={() => navigate('/cookie-policy')}
          scrollRequest={landingScrollRequest}
        />
      )}

      <LoginModal
        open={isLoginOpen && !showResetPassword}
        onClose={() => setIsLoginOpen(false)}
        onAuthenticated={handleAuthenticated}
        initialView={authModalInitialView}
        initialEmail={authModalInitialEmail}
      />
      <CookieConsentBanner onOpenDatenschutz={() => navigate('/datenschutz')} />
    </div>
  );
}
