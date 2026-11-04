import {
  ChevronDown,
  Globe,
  Link as LinkIcon,
  Linkedin,
  Loader2,
  Mail,
  MapPinned,
  Phone,
  Search,
  Star,
} from 'lucide-react';
import {
  type CSSProperties,
  type ComponentType,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useI18n } from '../../i18n';
import { DashboardSelect } from './DashboardSelect';
import { STATUS_VISUALS } from './leadVisuals';
import { STATUS_OPTIONS, TIER_OPTIONS } from './mockData';
import { Lead, LeadFilters, LeadStatus } from './types';

interface LeadManagementTableProps {
  leads: Lead[];
  scoreDenominator: number;
  isLoading?: boolean;
  filters: LeadFilters;
  onTierFilterChange: (tier: LeadFilters['tier']) => void;
  onStatusFilterChange: (status: LeadFilters['status']) => void;
  onLeadStatusChange: (leadId: string, status: LeadStatus) => void;
  onExportExcel: () => void;
  onSaveVisibleLeads: () => void;
  onSaveLead: (leadId: string) => void;
  onViewWebsiteAnalysis: (leadId: string) => void;
  isSavingVisibleLeads?: boolean;
  savingLeadIds?: Record<string, boolean>;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  problemCategoryOptions: string[];
  selectedProblemCategories: string[];
  onToggleProblemCategory: (problem: string) => void;
  onClearProblemCategories: () => void;
}

interface ParsedContactChannel {
  type: string;
  value: string;
}

const parseContactChannel = (channel: string): ParsedContactChannel => {
  const separatorIndex = channel.indexOf(':');

  if (separatorIndex === -1) {
    return {
      type: channel.trim().toLowerCase(),
      value: '',
    };
  }

  return {
    type: channel.slice(0, separatorIndex).trim().toLowerCase(),
    value: channel.slice(separatorIndex + 1).trim(),
  };
};

const ensureUrlProtocol = (value: string): string => {
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `https://${value}`;
};

const truncateDisplayValue = (value: string, maxLength: number): string => {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength)}...`;
};

const truncateMapsDisplayValue = (value: string): string => {
  const lower = value.toLowerCase();
  const marker = 'google.com';
  const idx = lower.indexOf(marker);
  if (idx === -1) {
    return truncateDisplayValue(value, 42);
  }
  return `${value.slice(0, idx + marker.length)}...`;
};

const toDisplayScore = (score: number, maxScore: number): number => {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 0;
  }
  const normalized = Math.max(0, Math.min(100, (score / maxScore) * 100));
  return Math.round(normalized);
};

const LOADER_KEYFRAMES = `
  @keyframes leadLoaderSpin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  @keyframes leadLoadingBar {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  @keyframes leadCardFlash {
    0%, 100% { opacity: 0.45; }
    50% { opacity: 1; }
  }
`;

export function LeadManagementTable({
  leads,
  scoreDenominator,
  isLoading = false,
  filters,
  onTierFilterChange,
  onStatusFilterChange,
  onLeadStatusChange,
  onExportExcel,
  onSaveVisibleLeads,
  onSaveLead,
  onViewWebsiteAnalysis,
  isSavingVisibleLeads = false,
  savingLeadIds = {},
  searchQuery,
  onSearchQueryChange,
  problemCategoryOptions,
  selectedProblemCategories,
  onToggleProblemCategory,
  onClearProblemCategories,
}: LeadManagementTableProps) {
  const { t, tm, language } = useI18n();
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [leadExpandedStates, setLeadExpandedStates] = useState<Record<string, boolean>>({});
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const exportDropdownItemClass =
    'block w-full cursor-pointer whitespace-nowrap px-5 py-3 text-left text-sm text-gray-300 transition-all duration-150';

  const isLeadExpanded = (leadId: string) => leadExpandedStates[leadId] ?? true;
  const hasAnyExpandedLead = leads.some((lead) => isLeadExpanded(lead.id));
  const canExpandOrCollapse = !isLoading && leads.length > 0;
  const sortedProblemCategoryOptions = useMemo(
    () => [...problemCategoryOptions].sort((left, right) => left.localeCompare(right)),
    [problemCategoryOptions],
  );

  const contactMeta = (
    channel: ParsedContactChannel,
  ): { label: string; href?: string; icon: ComponentType<{ className?: string }> } => {
    if (channel.type === 'email') {
      return { label: t('leadCard.email'), href: `mailto:${channel.value}`, icon: Mail };
    }

    if (channel.type === 'phone') {
      return {
        label: t('leadCard.phone'),
        href: `tel:${channel.value.replace(/\s+/g, '')}`,
        icon: Phone,
      };
    }

    if (channel.type === 'website') {
      return {
        label: t('leadCard.website'),
        href: ensureUrlProtocol(channel.value),
        icon: Globe,
      };
    }

    if (channel.type === 'maps') {
      return { label: 'Maps', href: ensureUrlProtocol(channel.value), icon: MapPinned };
    }

    if (channel.type === 'linkedin') {
      return { label: 'LinkedIn', href: ensureUrlProtocol(channel.value), icon: Linkedin };
    }

    return {
      label: channel.type ? channel.type[0].toUpperCase() + channel.type.slice(1) : t('dashboard.leadTable.contactFallback'),
      href: channel.value ? ensureUrlProtocol(channel.value) : undefined,
      icon: LinkIcon,
    };
  };

  const toggleAllLeads = () => {
    if (!canExpandOrCollapse) {
      return;
    }

    const expandAll = !hasAnyExpandedLead;
    setLeadExpandedStates((currentState) => {
      const nextState = { ...currentState };
      leads.forEach((lead) => {
        nextState[lead.id] = expandAll;
      });
      return nextState;
    });
  };

  const toggleLead = (leadId: string) => {
    setLeadExpandedStates((currentState) => ({
      ...currentState,
      [leadId]: !(currentState[leadId] ?? true),
    }));
  };

  const handleLeadCardClick = (leadId: string, event: ReactMouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-no-toggle="true"]')) {
      return;
    }
    toggleLead(leadId);
  };

  const handleExportItemMouseEnter = (event: ReactMouseEvent<HTMLElement>) => {
    event.currentTarget.style.transform = 'scale(1.02)';
    event.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
  };

  const handleExportItemMouseLeave = (event: ReactMouseEvent<HTMLElement>) => {
    event.currentTarget.style.transform = 'scale(1)';
    event.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.025)';
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (!exportMenuRef.current) {
        return;
      }

      if (!exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const evaluatedSubtitle =
    language === 'de'
      ? 'Hochrelevante Leads, identifiziert durch KI-Analyse.'
      : 'High-intent business opportunities identified by AI analysis.';
  const evaluatedTitle = language === 'de' ? 'Bewertete Leads' : 'Evaluated Leads';

  return (
    <section
      style={{
        borderRadius: 24,
        border: '1px solid rgba(60, 131, 246, 0.18)',
        background: 'rgba(16, 23, 34, 0.6)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 16px 36px rgba(2, 6, 23, 0.28)',
        padding: 24,
        display: 'grid',
        gap: 20,
      }}
    >
      <style>{LOADER_KEYFRAMES}</style>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div>
          <h2 style={{ margin: 0, marginBottom: 6, color: '#f8fafc', fontSize: 44, lineHeight: 1.08, fontWeight: 900 }}>
            {evaluatedTitle}
          </h2>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: 14 }}>{evaluatedSubtitle}</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            onClick={toggleAllLeads}
            disabled={!canExpandOrCollapse}
            style={{
              height: 40,
              borderRadius: 10,
              border: '1px solid rgba(125, 211, 252, 0.35)',
              background: 'rgba(14, 116, 144, 0.2)',
              color: '#e0f2fe',
              padding: '0 14px',
              fontSize: 13,
              fontWeight: 600,
              cursor: !canExpandOrCollapse ? 'not-allowed' : 'pointer',
              opacity: !canExpandOrCollapse ? 0.55 : 1,
            }}
          >
            {hasAnyExpandedLead ? t('dashboard.leadTable.collapseAll') : t('dashboard.leadTable.expandAll')}
          </button>

          <button
            type="button"
            onClick={onSaveVisibleLeads}
            disabled={isLoading || isSavingVisibleLeads || leads.length === 0}
            style={{
              height: 40,
              borderRadius: 10,
              border: '1px solid rgba(60, 131, 246, 0.4)',
              background: '#3c83f6',
              color: '#fff',
              padding: '0 16px',
              fontSize: 13,
              fontWeight: 700,
              cursor: isLoading || isSavingVisibleLeads || leads.length === 0 ? 'not-allowed' : 'pointer',
              opacity: isLoading || isSavingVisibleLeads || leads.length === 0 ? 0.6 : 1,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {isSavingVisibleLeads ? <Loader2 className="spin-loader" style={{ width: 14, height: 14 }} /> : null}
            <span>{isSavingVisibleLeads ? t('dashboard.leadTable.savingLeads') : t('dashboard.leadTable.saveLeads')}</span>
          </button>

          <div ref={exportMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setIsExportMenuOpen((current) => !current)}
              aria-expanded={isExportMenuOpen}
              style={{
                height: 40,
                borderRadius: 10,
                border: '1px solid rgba(255, 255, 255, 0.2)',
                background: 'rgba(255, 255, 255, 0.06)',
                color: '#e5e7eb',
                padding: '0 14px',
                fontSize: 13,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              {t('dashboard.leadTable.export')}
              <ChevronDown style={{ width: 15, height: 15, transform: isExportMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>

            {isExportMenuOpen ? (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  minWidth: 190,
                  borderRadius: 12,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  background: 'rgba(25, 25, 28, 1)',
                  overflow: 'hidden',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.45)',
                  zIndex: 30,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onExportExcel();
                    setIsExportMenuOpen(false);
                  }}
                  onMouseEnter={handleExportItemMouseEnter}
                  onMouseLeave={handleExportItemMouseLeave}
                  className={exportDropdownItemClass}
                  style={{
                    cursor: 'pointer',
                    backgroundColor: 'rgba(255, 255, 255, 0.025)',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.14)',
                  }}
                >
                  {t('dashboard.leadTable.exportExcel')}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12,
          alignItems: 'end',
        }}
      >
        <div>
          <label htmlFor="filter-tier" style={{ display: 'block', marginBottom: 6, color: '#94a3b8', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700 }}>
            {t('dashboard.leadTable.filterByTier')}
          </label>
          <DashboardSelect
            id="filter-tier"
            value={filters.tier}
            onValueChange={(value) => onTierFilterChange(value as LeadFilters['tier'])}
            options={TIER_OPTIONS.map((tier) => ({
              value: tier,
              label: tier === 'All' ? t('common.all') : tm('leadTiers', tier),
            }))}
            triggerClassName="rounded-lg py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="filter-status" style={{ display: 'block', marginBottom: 6, color: '#94a3b8', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700 }}>
            {t('dashboard.leadTable.filterByStatus')}
          </label>
          <DashboardSelect
            id="filter-status"
            value={filters.status}
            onValueChange={(value) => onStatusFilterChange(value as LeadFilters['status'])}
            options={[
              { value: 'All', label: t('common.all') },
              ...STATUS_OPTIONS.map((status) => ({
                value: status,
                label: tm('leadStatuses', status),
              })),
            ]}
            triggerClassName="rounded-lg py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="dashboard-lead-search" style={{ display: 'block', marginBottom: 6, color: '#94a3b8', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700 }}>
            {t('dashboard.leadTable.searchLabel')}
          </label>
          <div
            style={{
              height: 40,
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.18)',
              background: 'rgba(15, 23, 42, 0.55)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '0 12px',
            }}
          >
            <Search style={{ width: 14, height: 14, color: '#94a3b8', flexShrink: 0 }} />
            <input
              id="dashboard-lead-search"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              placeholder={t('dashboard.leadTable.searchPlaceholder')}
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: '#fff',
                fontSize: 13,
              }}
            />
          </div>
        </div>
      </div>

      <div
        style={{
          borderRadius: 14,
          border: '1px solid rgba(255, 255, 255, 0.14)',
          background: 'rgba(15, 23, 42, 0.45)',
          padding: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
          <p style={{ margin: 0, color: '#cbd5e1', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700 }}>
            {t('dashboard.leadTable.problemFilterLabel')}
          </p>
          {selectedProblemCategories.length > 0 ? (
            <button
              type="button"
              onClick={onClearProblemCategories}
              style={{ border: 'none', background: 'transparent', color: '#7dd3fc', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
            >
              {t('dashboard.leadTable.problemFilterClear')}
            </button>
          ) : null}
        </div>

        {sortedProblemCategoryOptions.length === 0 ? (
          <p style={{ margin: 0, color: '#94a3b8', fontSize: 12 }}>{t('dashboard.leadTable.problemFilterEmpty')}</p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {sortedProblemCategoryOptions.map((problem) => {
              const isSelected = selectedProblemCategories.includes(problem);
              return (
                <button
                  key={problem}
                  type="button"
                  onClick={() => onToggleProblemCategory(problem)}
                  style={{
                    borderRadius: 9999,
                    border: isSelected ? '1px solid rgba(34, 211, 238, 0.68)' : '1px solid rgba(255, 255, 255, 0.18)',
                    background: isSelected ? 'rgba(34, 211, 238, 0.16)' : 'rgba(255, 255, 255, 0.05)',
                    color: isSelected ? 'rgba(165, 243, 252, 0.96)' : 'rgba(209, 213, 219, 1)',
                    padding: '4px 10px',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  {tm('problemCategories', problem)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gap: 18 }}>
        {isLoading ? (
          <div
            style={{
              borderRadius: 16,
              border: '1px solid rgba(96, 165, 250, 0.3)',
              background: 'rgba(59, 130, 246, 0.08)',
              padding: 20,
            }}
          >
            <p style={{ margin: 0, marginBottom: 14, color: '#bfdbfe', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Loader2 className="spin-loader" style={{ width: 14, height: 14 }} />
              {t('dashboard.leadTable.runningSearchLoader')}
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {[0, 1].map((placeholderIndex) => (
                <div
                  key={`lead-loading-${placeholderIndex}`}
                  style={{
                    borderRadius: 12,
                    padding: 16,
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    backgroundColor: 'rgba(148, 163, 184, 0.18)',
                    animation: 'leadCardFlash 1.8s ease-in-out infinite',
                    animationDelay: `${placeholderIndex * 220}ms`,
                  }}
                />
              ))}
            </div>
          </div>
        ) : leads.length === 0 ? (
          <div
            style={{
              borderRadius: 16,
              border: '1px solid rgba(148, 163, 184, 0.25)',
              background: 'rgba(15, 23, 42, 0.55)',
              padding: 24,
              textAlign: 'center',
            }}
          >
            <p style={{ margin: 0, color: '#e2e8f0', fontSize: 16 }}>{t('dashboard.leadTable.noLeadsTitle')}</p>
            <p style={{ margin: 0, marginTop: 6, color: '#94a3b8', fontSize: 13 }}>{t('dashboard.leadTable.noLeadsSubtitle')}</p>
          </div>
        ) : (
          leads.map((lead) => {
            const isExpanded = isLeadExpanded(lead.id);
            const initials = lead.businessName
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase() ?? '')
              .join('');
            const tierBadgeStyle =
              lead.tier === 'Tier 1'
                ? { border: '1px solid rgba(59, 130, 246, 0.35)', background: 'rgba(59, 130, 246, 0.12)', color: '#60a5fa' }
                : lead.tier === 'Tier 2'
                  ? { border: '1px solid rgba(6, 182, 212, 0.35)', background: 'rgba(6, 182, 212, 0.12)', color: '#22d3ee' }
                  : { border: '1px solid rgba(148, 163, 184, 0.35)', background: 'rgba(148, 163, 184, 0.12)', color: '#cbd5e1' };

            return (
              <div
                key={lead.id}
                onClick={(event) => handleLeadCardClick(lead.id, event)}
                style={{
                  borderRadius: 16,
                  border: '1px solid rgba(34, 49, 73, 0.95)',
                  background: 'rgba(16, 23, 34, 0.65)',
                  backdropFilter: 'blur(12px)',
                  padding: 20,
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.borderColor = 'rgba(60, 131, 246, 0.45)';
                  event.currentTarget.style.boxShadow = '0 0 20px rgba(60, 131, 246, 0.12)';
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.borderColor = 'rgba(34, 49, 73, 0.95)';
                  event.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: isExpanded ? 14 : 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background: 'linear-gradient(135deg, #3c83f6, #2563eb)',
                        color: '#fff',
                        fontSize: 22,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {initials}
                    </div>
                    <div>
                      <h3 style={{ margin: 0, marginBottom: 4, color: '#fff', fontSize: 30 / 2, fontWeight: 700 }}>{lead.businessName}</h3>
                      <p style={{ margin: 0, color: '#94a3b8', fontSize: 12 }}>
                        {lead.category} • {lead.location}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        borderRadius: 9999,
                        padding: '4px 10px',
                        fontSize: 10,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        fontWeight: 700,
                        ...tierBadgeStyle,
                      }}
                    >
                      {tm('leadTierLabels', lead.tier)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSaveLead(lead.id)}
                      data-no-toggle="true"
                      disabled={!!savingLeadIds[lead.id]}
                      style={{
                        height: 32,
                        borderRadius: 8,
                        border: '1px solid rgba(110, 231, 183, 0.75)',
                        background: 'rgba(16, 185, 129, 0.22)',
                        color: '#d1fae5',
                        padding: '0 10px',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: savingLeadIds[lead.id] ? 'not-allowed' : 'pointer',
                        opacity: savingLeadIds[lead.id] ? 0.6 : 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {savingLeadIds[lead.id] ? <Loader2 className="spin-loader" style={{ width: 12, height: 12 }} /> : null}
                      {savingLeadIds[lead.id] ? t('dashboard.leadTable.savingLead') : t('dashboard.leadTable.saveLead')}
                    </button>
                    {lead.websiteUrl && lead.websiteAnalysis ? (
                      <button
                        type="button"
                        onClick={() => onViewWebsiteAnalysis(lead.id)}
                        data-no-toggle="true"
                        style={{
                          height: 32,
                          borderRadius: 8,
                          border: '1px solid rgba(34, 211, 238, 0.45)',
                          background: 'rgba(34, 211, 238, 0.14)',
                          color: '#a5f3fc',
                          padding: '0 10px',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {t('dashboard.websiteAnalysis.view')}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => toggleLead(lead.id)}
                      aria-expanded={isExpanded}
                      data-no-toggle="true"
                      style={{
                        height: 32,
                        borderRadius: 9999,
                        border: isExpanded ? '1px solid rgba(96, 165, 250, 0.8)' : '1px solid rgba(148, 163, 184, 0.7)',
                        background: isExpanded ? 'rgba(59, 130, 246, 0.2)' : 'rgba(51, 65, 85, 0.55)',
                        color: isExpanded ? '#bfdbfe' : '#cbd5e1',
                        padding: '0 10px',
                        fontSize: 11,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                      }}
                    >
                      <ChevronDown style={{ width: 13, height: 13, transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                      <span>{isExpanded ? t('dashboard.leadTable.collapse') : t('dashboard.leadTable.expand')}</span>
                    </button>
                  </div>
                </div>

                {isExpanded ? (
                  <>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                      {lead.problems.map((problem) => (
                        <span
                          key={`${lead.id}-${problem}`}
                          style={{
                            borderRadius: 9999,
                            border: '1px solid rgba(239, 68, 68, 0.35)',
                            background: 'rgba(239, 68, 68, 0.12)',
                            color: '#fca5a5',
                            padding: '4px 10px',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          {tm('problemCategories', problem)}
                        </span>
                      ))}
                    </div>

                    <div
                      style={{
                        marginBottom: 12,
                        borderRadius: 12,
                        border: '1px solid rgba(51, 65, 85, 0.8)',
                        background: 'rgba(15, 23, 42, 0.5)',
                        padding: 14,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <Star style={{ width: 15, height: 15, color: '#3c83f6' }} />
                        <span style={{ color: '#60a5fa', fontSize: 13, fontWeight: 700 }}>{t('leadCard.reasonTitle')}</span>
                      </div>
                      <p style={{ margin: 0, color: '#cbd5e1', fontSize: 14, lineHeight: 1.55 }}>{lead.explanation}</p>
                    </div>

                    <div style={{ borderTop: '1px solid rgba(51, 65, 85, 0.8)', paddingTop: 12, display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                        <div style={{ color: '#e2e8f0', fontSize: 13 }}>
                          <span style={{ color: '#94a3b8', marginRight: 6 }}>{t('dashboard.leadTable.score')}</span>
                          <span style={{ fontWeight: 700 }}>{toDisplayScore(lead.score, scoreDenominator)}</span>
                        </div>

                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ color: '#94a3b8', fontSize: 13 }}>{t('dashboard.leadTable.status')}</span>
                          <div data-no-toggle="true">
                            <DashboardSelect
                              value={lead.status}
                              onValueChange={(value) => onLeadStatusChange(lead.id, value as LeadStatus)}
                              options={STATUS_OPTIONS.map((status) => ({
                                value: status,
                                label: tm('leadStatuses', status),
                              }))}
                              size="compact"
                              triggerClassName="min-w-[124px]"
                              contentClassName="min-w-[164px]"
                              triggerStyleOverride={STATUS_VISUALS[lead.status].triggerStyle}
                              getOptionClassName={(status) =>
                                STATUS_VISUALS[status as LeadStatus]?.optionClassName ?? ''
                              }
                            />
                          </div>
                        </div>

                        <div style={{ color: '#e2e8f0', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ color: '#94a3b8' }}>{t('dashboard.leadTable.rating')}</span>
                          {typeof lead.rating === 'number' ? (
                            <>
                              <span style={{ fontWeight: 700 }}>{lead.rating.toFixed(1)}/5</span>
                              <Star style={{ width: 14, height: 14, color: '#fcd34d' }} />
                              {typeof lead.reviewCount === 'number' ? (
                                <span style={{ color: '#94a3b8', fontSize: 12 }}>({lead.reviewCount})</span>
                              ) : null}
                            </>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>{t('common.notAvailable')}</span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {lead.contactChannels.map((rawChannel) => {
                          const parsedChannel = parseContactChannel(rawChannel);
                          const { label, href, icon: Icon } = contactMeta(parsedChannel);
                          const key = `${lead.id}-channel-${rawChannel}`;
                          const valueText =
                            parsedChannel.value.trim().length > 0
                              ? parsedChannel.value
                              : t('dashboard.leadTable.noValueProvided');
                          const displayValue =
                            parsedChannel.type === 'maps'
                              ? truncateMapsDisplayValue(valueText)
                              : valueText;

                          const channelStyle: CSSProperties = {
                            border: '1px solid rgba(125, 211, 252, 0.45)',
                            background: 'rgba(15, 23, 42, 0.58)',
                            borderRadius: 10,
                            padding: '8px 10px',
                            minWidth: 220,
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            color: '#e2e8f0',
                            textDecoration: 'none',
                          };

                          if (!href) {
                            return (
                              <button key={key} type="button" data-no-toggle="true" style={channelStyle}>
                                <Icon style={{ width: 15, height: 15, marginTop: 1, flexShrink: 0 }} />
                                <span style={{ minWidth: 0, textAlign: 'left' }}>
                                  <span style={{ display: 'block', fontSize: 12 }}>{label}</span>
                                  <span style={{ display: 'block', marginTop: 4, fontSize: 11, color: '#94a3b8' }} title={valueText}>
                                    {displayValue}
                                  </span>
                                </span>
                              </button>
                            );
                          }

                          return (
                            <a key={key} href={href} target="_blank" rel="noreferrer noopener" data-no-toggle="true" style={channelStyle}>
                              <Icon style={{ width: 15, height: 15, marginTop: 1, flexShrink: 0 }} />
                              <span style={{ minWidth: 0, textAlign: 'left' }}>
                                <span style={{ display: 'block', fontSize: 12 }}>{label}</span>
                                <span style={{ display: 'block', marginTop: 4, fontSize: 11, color: '#94a3b8' }} title={valueText}>
                                  {displayValue}
                                </span>
                              </span>
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
