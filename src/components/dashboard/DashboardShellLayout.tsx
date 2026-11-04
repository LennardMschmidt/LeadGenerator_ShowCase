import {
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { useI18n } from '../../i18n';
import { BillingUsage, fetchBillingUsageFromBackend } from './api';

export type DashboardModuleKey =
  | 'dashboard'
  | 'new-search'
  | 'business-profile'
  | 'saved-searches'
  | 'billing'
  | 'account-settings';

type SidebarIconName =
  | 'check_circle'
  | 'search'
  | 'business_center'
  | 'bookmarks'
  | 'payments'
  | 'manage_accounts';

interface DashboardShellLayoutProps {
  activeModule: DashboardModuleKey;
  children: ReactNode;
  hideAccountMenu?: boolean;
  hideDashboardButton?: boolean;
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onNavigateNewSearch: () => void;
  onNavigateBusinessProfile: () => void;
  onNavigateSavedSearches: () => void;
  onNavigateBilling: () => void;
  onNavigateAccountSettings: () => void;
  onLogout: () => void;
}

interface SidebarItem {
  key: DashboardModuleKey;
  label: string;
  icon: SidebarIconName;
  onClick: () => void;
}

export function DashboardShellLayout({
  activeModule,
  children,
  onNavigateHome,
  onNavigateDashboard,
  onNavigateNewSearch,
  onNavigateBusinessProfile,
  onNavigateSavedSearches,
  onNavigateBilling,
  onNavigateAccountSettings,
}: DashboardShellLayoutProps) {
  const { language, t } = useI18n();
  const [usage, setUsage] = useState<BillingUsage | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 992 : false,
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const newSearchLabel = language === 'de' ? 'Neue Suche' : 'Search Setup';

  const primaryItems: SidebarItem[] = [
    {
      key: 'dashboard',
      label: language === 'de' ? 'Lead Inbox' : 'Lead Inbox',
      icon: 'check_circle',
      onClick: onNavigateDashboard,
    },
    {
      key: 'new-search',
      label: newSearchLabel,
      icon: 'search',
      onClick: onNavigateNewSearch,
    },
    {
      key: 'business-profile',
      label: t('dashboardHeader.businessProfile'),
      icon: 'business_center',
      onClick: onNavigateBusinessProfile,
    },
    {
      key: 'saved-searches',
      label: t('dashboardHeader.savedSearches'),
      icon: 'bookmarks',
      onClick: onNavigateSavedSearches,
    },
  ];

  const secondaryItems: SidebarItem[] = [
    {
      key: 'billing',
      label: t('dashboardHeader.billing'),
      icon: 'payments',
      onClick: onNavigateBilling,
    },
    {
      key: 'account-settings',
      label: t('dashboardHeader.accountSettings'),
      icon: 'manage_accounts',
      onClick: onNavigateAccountSettings,
    },
  ];

  useEffect(() => {
    let isMounted = true;

    const loadUsage = async () => {
      try {
        const nextUsage = await fetchBillingUsageFromBackend();
        if (!isMounted) {
          return;
        }
        setUsage(nextUsage);
      } catch {
        if (!isMounted) {
          return;
        }
        setUsage(null);
      }
    };

    void loadUsage();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const onResize = () => {
      const nextIsMobile = window.innerWidth < 992;
      setIsMobile(nextIsMobile);
      if (!nextIsMobile) {
        setIsMobileMenuOpen(false);
      }
    };

    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const dailyTokenLimit = usage?.dailyTokenLimit ?? 0;
  const tokensUsedToday = usage?.tokensUsedToday ?? 0;
  const leadCreditsPercent =
    dailyTokenLimit > 0 ? Math.max(0, Math.min(100, (tokensUsedToday / dailyTokenLimit) * 100)) : 0;

  const aiTokensTotal = usage?.aiTokensTotal ?? 0;
  const aiTokensUsed = usage?.aiTokensUsed ?? 0;
  const aiTokensPercent =
    aiTokensTotal > 0 ? Math.max(0, Math.min(100, (aiTokensUsed / aiTokensTotal) * 100)) : 0;

  const leadCreditsPercentLabel = useMemo(
    () => `${leadCreditsPercent.toFixed(0)}%`,
    [leadCreditsPercent],
  );
  const aiTokensPercentLabel = useMemo(
    () => `${aiTokensPercent.toFixed(0)}%`,
    [aiTokensPercent],
  );

  const renderSidebarItem = (item: SidebarItem, closeMobileMenuOnClick = false) => {
    const isActive = activeModule === item.key;

    return (
      <button
        key={item.key}
        type="button"
        onClick={() => {
          item.onClick();
          if (closeMobileMenuOnClick) {
            setIsMobileMenuOpen(false);
          }
        }}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          borderRadius: 8,
          padding: '10px 16px',
          textAlign: 'left',
          transition: 'all 150ms ease',
          border: 'none',
          borderLeft: isActive ? '2px solid #3c83f6' : '2px solid transparent',
          background: isActive
            ? 'linear-gradient(90deg, rgba(60, 131, 246, 0.15) 0%, rgba(60, 131, 246, 0) 100%)'
            : 'transparent',
          color: isActive ? '#3c83f6' : '#94a3b8',
          cursor: 'pointer',
          marginBottom: 2,
        }}
      >
        <span
          className="material-symbols-outlined"
          style={{
            fontSize: 22,
            lineHeight: 1,
            fontVariationSettings: '"FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24',
          }}
        >
          {item.icon}
        </span>
        <span
          style={{
            fontSize: 36 / 2,
            lineHeight: 1.25,
            fontWeight: isActive ? 600 : 500,
            whiteSpace: 'nowrap',
            letterSpacing: 0,
          }}
        >
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#0a0f18',
        color: '#e2e8f0',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          height: 56,
          borderBottom: '1px solid #1e293b',
          background: 'rgba(17, 24, 39, 0.5)',
          backdropFilter: 'blur(12px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
        }}
      >
        <button
          type="button"
          onClick={onNavigateHome}
          aria-label={t('common.appName')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 0,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <span style={{ width: 12, height: 12, borderRadius: 9999, background: 'rgba(239, 68, 68, 0.8)' }} />
        </button>

        {!isMobile ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              transform: 'translateX(-50%)',
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                fontSize: 14,
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#94a3b8',
                whiteSpace: 'nowrap',
              }}
            >
              {t('common.appName')} Dashboard
            </span>
          </div>
        ) : null}

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          {isMobile ? (
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setIsMobileMenuOpen((current) => !current)}
              style={{
                height: 34,
                width: 34,
                borderRadius: 8,
                border: '1px solid rgba(148, 163, 184, 0.35)',
                background: 'rgba(15, 23, 42, 0.6)',
                color: '#cbd5e1',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                menu
              </span>
            </button>
          ) : null}
          <LanguageSwitcher compact />
        </div>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {!isMobile ? (
        <aside
          style={{
            width: 288,
            minWidth: 288,
            height: 'calc(100vh - 56px)',
            borderRight: '1px solid #1e293b',
            background: '#111827',
            boxShadow: '0 0 20px rgba(60, 131, 246, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            padding: 16,
          }}
        >
          <div style={{ flex: 1, overflowY: 'auto', paddingTop: 16, paddingRight: 8 }}>
            {primaryItems.map((item) => renderSidebarItem(item))}

            <div style={{ margin: '16px 0', borderTop: '1px solid rgba(30, 41, 59, 0.7)' }} />

            {secondaryItems.map((item) => renderSidebarItem(item))}
          </div>

          <div style={{ marginTop: 'auto', borderTop: '1px solid #1e293b', paddingTop: 24, display: 'grid', gap: 16 }}>
            <div
              style={{
                borderRadius: 16,
                border: '1px solid #1e293b',
                background: 'rgba(255, 255, 255, 0.05)',
                padding: 16,
              }}
            >
              <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#94a3b8',
                  }}
                >
                  Lead Credits
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#3c83f6' }}>
                  {leadCreditsPercentLabel}
                </span>
              </div>
              <div style={{ marginBottom: 8, width: '100%', height: 6, borderRadius: 9999, overflow: 'hidden', background: '#1e293b' }}>
                <div
                  style={{
                    width: `${leadCreditsPercent.toFixed(2)}%`,
                    height: '100%',
                    borderRadius: 9999,
                    background: '#3c83f6',
                    boxShadow: '0 0 8px rgba(60, 131, 246, 0.5)',
                  }}
                />
              </div>
              <p style={{ fontSize: 11, fontWeight: 500, color: '#64748b' }}>
                {tokensUsedToday.toLocaleString()} / {dailyTokenLimit.toLocaleString()} used
              </p>
            </div>

            <div
              style={{
                borderRadius: 16,
                border: '1px solid #1e293b',
                background: 'rgba(255, 255, 255, 0.05)',
                padding: 16,
              }}
            >
              <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#94a3b8',
                  }}
                >
                  AI Tokens
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#0ea5e9' }}>
                  {aiTokensPercentLabel}
                </span>
              </div>
              <div style={{ marginBottom: 8, width: '100%', height: 6, borderRadius: 9999, overflow: 'hidden', background: '#1e293b' }}>
                <div
                  style={{
                    width: `${aiTokensPercent.toFixed(2)}%`,
                    height: '100%',
                    borderRadius: 9999,
                    background: '#0ea5e9',
                    boxShadow: '0 0 8px rgba(14, 165, 233, 0.5)',
                  }}
                />
              </div>
              <p style={{ fontSize: 11, fontWeight: 500, color: '#64748b' }}>
                {aiTokensUsed.toLocaleString()} / {aiTokensTotal.toLocaleString()} used
              </p>
            </div>
          </div>
        </aside>
        ) : null}

        {isMobile && isMobileMenuOpen ? (
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 30,
              background: 'rgba(2, 6, 23, 0.55)',
            }}
          >
            <aside
              onClick={(event) => event.stopPropagation()}
              style={{
                position: 'absolute',
                top: 56,
                left: 0,
                width: 'min(88vw, 320px)',
                height: 'calc(100vh - 56px)',
                borderRight: '1px solid #1e293b',
                background: '#111827',
                boxShadow: '0 0 20px rgba(60, 131, 246, 0.12)',
                display: 'flex',
                flexDirection: 'column',
                padding: 16,
                overflowY: 'auto',
              }}
            >
              <div style={{ paddingTop: 12 }}>
                {primaryItems.map((item) => renderSidebarItem(item, true))}
                <div style={{ margin: '16px 0', borderTop: '1px solid rgba(30, 41, 59, 0.7)' }} />
                {secondaryItems.map((item) => renderSidebarItem(item, true))}
              </div>
            </aside>
          </div>
        ) : null}

        <main
          id="dashboard-shell-scroll-container"
          data-dashboard-scroll-container="true"
          style={{
            position: 'relative',
            flex: 1,
            height: 'calc(100vh - 56px)',
            overflow: 'auto',
            background: '#0a0f18',
          }}
        >
          <div
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              inset: 0,
              opacity: 0.5,
              background:
                'radial-gradient(circle at top right, rgba(60, 131, 246, 0.05), transparent 45%)',
            }}
          />
          <div
            style={{
              position: 'relative',
              paddingTop: 10,
            }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
