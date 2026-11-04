import { Loader2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../i18n';
import {
  BackendApiError,
  deleteFilteredSavedLeadsFromBackend,
  removeWebsiteAnalysisForSavedLead,
  deleteSavedLeadFromBackend,
  fetchBillingUsageFromBackend,
  fetchSavedLeadsFromBackend,
  generateAiContactSuggestionForSavedLead,
  generateAiSummaryForSavedLead,
  runWebsiteAnalysisForSavedLead,
  updateSavedLeadStatusInBackend,
} from './api';
import type { AiContactSuggestionChannel } from './api';
import { exportRowsToExcel } from './exportUtils';
import { SavedLeadDetailModal } from './SavedLeadDetailModal';
import { STATUS_VISUALS } from './leadVisuals';
import { STATUS_OPTIONS } from './mockData';
import { LeadStatus, LeadTier, SavedLead } from './types';
import { toFriendlyErrorFromUnknown, toFriendlyErrorMessage } from '../../lib/errorMessaging';
import { AppAlertToast } from '../ui/AppAlertToast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';

interface SavedSearchesPageProps {
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onNavigateBusinessProfile: () => void;
  onNavigateSavedSearches: () => void;
  onNavigateBilling: () => void;
  onNavigateAccountSettings: () => void;
  onLogout: () => void;
}

const PAGE_SIZE = 25;

const formatSavedAt = (value: string): string => {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString();
};

const formatSavedAtRelative = (value: string): string => {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) {
    return value;
  }
  const diffMs = Date.now() - parsed.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMinutes < 60) {
    return `Added ${Math.max(1, diffMinutes)}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `Added ${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `Added ${diffDays}d ago`;
  }
  return formatSavedAt(value);
};

const getBusinessInitials = (name: string): string => {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length === 0) {
    return 'NA';
  }
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
};

const getTierCardTitle = (tier: LeadTier): string => {
  if (tier === 'Tier 1') {
    return 'Tier 1 Leads';
  }
  if (tier === 'Tier 2') {
    return 'Tier 2 Leads';
  }
  return 'Tier 3 Leads';
};

const getTierTrend = (tier: LeadTier): { value: string; positive: boolean } => {
  if (tier === 'Tier 1') {
    return { value: '+12%', positive: true };
  }
  if (tier === 'Tier 2') {
    return { value: '+5%', positive: true };
  }
  return { value: '-2%', positive: false };
};

const SAVED_ACTION_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed';

const SAVED_LEADS_LOADING_KEYFRAMES = `
  @keyframes savedLeadsLoadingSlide {
    0% { left: -42%; }
    100% { left: 100%; }
  }
  .saved-lead-row {
    position: relative;
    transition: transform 180ms ease, filter 220ms ease;
  }
  .saved-lead-row .saved-lead-row-cell {
    transition: background-color 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
  }
  .saved-lead-row:hover {
    transform: translateY(-2px) scale(1.001);
    filter: drop-shadow(0 12px 24px rgba(2, 6, 23, 0.38));
    z-index: 2;
  }
  .saved-lead-row:hover .saved-lead-row-cell {
    background: linear-gradient(90deg, rgba(60, 131, 246, 0.12) 0%, rgba(60, 131, 246, 0.04) 100%);
    box-shadow: inset 0 1px 0 rgba(147, 197, 253, 0.32), inset 0 -1px 0 rgba(147, 197, 253, 0.24);
  }
  .saved-lead-row:hover .saved-lead-row-cell:first-child {
    border-left: 1px solid rgba(96, 165, 250, 0.4);
    border-top-left-radius: 12px;
    border-bottom-left-radius: 12px;
  }
  .saved-lead-row:hover .saved-lead-row-cell:last-child {
    border-right: 1px solid rgba(96, 165, 250, 0.4);
    border-top-right-radius: 12px;
    border-bottom-right-radius: 12px;
  }
  .saved-leads-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem;
    flex-wrap: nowrap;
  }
  .saved-leads-header-copy {
    min-width: 0;
    flex: 1 1 auto;
  }
  .saved-leads-header-actions {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: nowrap;
    flex-shrink: 0;
  }
  .saved-leads-filter-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: nowrap;
  }
  .saved-leads-search-wrap {
    min-width: 0;
    flex: 1 1 auto;
  }
  .saved-col-business,
  .saved-col-actions {
    display: table-cell;
  }
  @media (max-width: 1200px) {
    .saved-col-location {
      display: none !important;
    }
  }
  @media (max-width: 992px) {
    .saved-col-score {
      display: none !important;
    }
    .saved-leads-header-row {
      flex-wrap: wrap;
      align-items: flex-start;
    }
    .saved-leads-header-copy {
      width: 100%;
      flex-basis: 100%;
    }
    .saved-leads-header-actions {
      width: 100%;
    }
  }
  @media (max-width: 860px) {
    .saved-col-category,
    .saved-col-status {
      display: none !important;
    }
  }
  @media (max-width: 640px) {
    .saved-col-tier {
      display: none !important;
    }
    .saved-leads-header-actions {
      flex-wrap: wrap;
      gap: 0.625rem;
    }
    .saved-leads-header-actions .saved-status-filter-wrap,
    .saved-leads-header-actions .saved-export-btn {
      width: 100%;
    }
    .saved-leads-header-actions .saved-export-btn {
      justify-content: center;
    }
    .saved-leads-filter-row {
      flex-wrap: wrap;
    }
    .saved-leads-search-wrap {
      width: 100%;
      flex-basis: 100%;
    }
    .saved-leads-filter-row .saved-bulk-delete-btn {
      width: 100%;
      min-width: 0 !important;
      justify-content: center;
    }
    .saved-col-business,
    .saved-col-actions {
      font-size: 0.75rem;
    }
  }
`;

const SAVED_TIER_CARD_STYLES: Record<
  LeadTier,
  {
    icon: string;
    iconColor: string;
    iconBackground: string;
    borderColor: string;
  }
> = {
  'Tier 1': {
    icon: 'star',
    iconColor: '#3c83f6',
    iconBackground: 'rgba(60, 131, 246, 0.12)',
    borderColor: 'rgba(60, 131, 246, 0.35)',
  },
  'Tier 2': {
    icon: 'verified',
    iconColor: '#60a5fa',
    iconBackground: 'rgba(96, 165, 250, 0.12)',
    borderColor: 'rgba(96, 165, 250, 0.35)',
  },
  'Tier 3': {
    icon: 'person',
    iconColor: '#94a3b8',
    iconBackground: 'rgba(148, 163, 184, 0.12)',
    borderColor: 'rgba(148, 163, 184, 0.35)',
  },
};

export function SavedSearchesPage({
  onNavigateHome,
  onNavigateDashboard,
  onNavigateBusinessProfile,
  onNavigateSavedSearches,
  onNavigateBilling,
  onNavigateAccountSettings,
  onLogout,
}: SavedSearchesPageProps) {
  const { t, tm } = useI18n();
  const [savedLeads, setSavedLeads] = useState<SavedLead[]>([]);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'All'>('All');
  const [tierFilter, setTierFilter] = useState<LeadTier | 'All'>('All');
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [tierCounts, setTierCounts] = useState<Record<LeadTier, number>>({
    'Tier 1': 0,
    'Tier 2': 0,
    'Tier 3': 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [statusUpdatingIds, setStatusUpdatingIds] = useState<Record<string, boolean>>({});
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});
  const [websiteAnalysisLoadingIds, setWebsiteAnalysisLoadingIds] = useState<Record<string, boolean>>({});
  const [aiSummaryLoadingIds, setAiSummaryLoadingIds] = useState<Record<string, boolean>>({});
  const [aiContactLoadingByLead, setAiContactLoadingByLead] = useState<
    Record<string, Partial<Record<AiContactSuggestionChannel, boolean>>>
  >({});
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<SavedLead | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [isWebsiteBlockedDialogOpen, setIsWebsiteBlockedDialogOpen] = useState(false);
  const [websiteBlockedDialogMessage, setWebsiteBlockedDialogMessage] = useState('');
  const [queryDraft, setQueryDraft] = useState('');
  const [queryApplied, setQueryApplied] = useState('');
  const [problemAny, setProblemAny] = useState<string[]>([]);
  const [problemCounts, setProblemCounts] = useState<Record<string, number>>({});
  const [canUseAiEvaluations, setCanUseAiEvaluations] = useState(false);

  const canGoPrevious = offset > 0;
  const canGoNext = offset + savedLeads.length < total;
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const scoreDenominator = useMemo(
    () => Math.max(1, savedLeads.reduce((currentMax, lead) => Math.max(currentMax, lead.score), 0)),
    [savedLeads],
  );
  const sortedProblemOptions = useMemo(
    () =>
      Object.entries(problemCounts)
        .filter(([problem]) => problem.trim().length > 0)
        .sort((a, b) => {
          if (b[1] !== a[1]) {
            return b[1] - a[1];
          }
          return a[0].localeCompare(b[0]);
        }),
    [problemCounts],
  );

  const tierFilterLabel =
    tierFilter === 'All'
      ? null
      : `${tm('leadTierLabels', tierFilter)} (${tm('leadTiers', tierFilter)})`;

  const bulkDeleteScopeLabel =
    statusFilter === 'All' && tierFilter === 'All'
      ? t('dashboard.savedLeads.bulkDeleteScopeAll')
      : statusFilter !== 'All' && tierFilter === 'All'
        ? t('dashboard.savedLeads.bulkDeleteScopeStatus', {
            status: tm('leadStatuses', statusFilter),
          })
        : statusFilter === 'All' && tierFilter !== 'All'
          ? t('dashboard.savedLeads.bulkDeleteScopeTier', {
              tier: tierFilterLabel ?? '',
            })
          : t('dashboard.savedLeads.bulkDeleteScopeStatusTier', {
              status: tm('leadStatuses', statusFilter),
              tier: tierFilterLabel ?? '',
            });

  const bulkDeleteButtonLabel =
    statusFilter === 'All' && tierFilter === 'All'
      ? t('dashboard.savedLeads.bulkDeleteLabelAll')
      : statusFilter !== 'All' && tierFilter === 'All'
        ? t('dashboard.savedLeads.bulkDeleteLabelStatus', {
            status: tm('leadStatuses', statusFilter),
          })
        : statusFilter === 'All' && tierFilter !== 'All'
          ? t('dashboard.savedLeads.bulkDeleteLabelTier', {
              tier: tierFilterLabel ?? '',
            })
          : t('dashboard.savedLeads.bulkDeleteLabelStatusTier', {
              status: tm('leadStatuses', statusFilter),
              tier: tierFilterLabel ?? '',
            });

  const loadSavedLeads = async (
    nextOffset: number,
    nextStatus: LeadStatus | 'All',
    nextTier: LeadTier | 'All',
    nextQuery: string,
    nextProblemAny: string[],
  ) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetchSavedLeadsFromBackend({
        limit: PAGE_SIZE,
        offset: nextOffset,
        status: nextStatus,
        tier: nextTier,
        query: nextQuery,
        problemAny: nextProblemAny,
      });

      setSavedLeads(response.items);
      setTotal(response.total);
      setTierCounts(response.tierCounts);
      setProblemCounts(response.problemCounts);
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(toFriendlyErrorFromUnknown(error));
      } else {
        setErrorMessage(t('dashboard.savedLeads.loadError'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSavedLeads(offset, statusFilter, tierFilter, queryApplied, problemAny);
  }, [offset, statusFilter, tierFilter, queryApplied, problemAny]);

  useEffect(() => {
    let isMounted = true;

    const loadEntitlements = async () => {
      try {
        const usage = await fetchBillingUsageFromBackend();
        if (!isMounted) {
          return;
        }
        setCanUseAiEvaluations(usage.entitlements.canUseAiEvaluations);
      } catch {
        if (!isMounted) {
          return;
        }
        setCanUseAiEvaluations(false);
      }
    };

    void loadEntitlements();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const debounceId = window.setTimeout(() => {
      const normalized = queryDraft.trim();
      setOffset(0);
      setQueryApplied(normalized);
    }, 300);

    return () => window.clearTimeout(debounceId);
  }, [queryDraft]);

  const statusOptions = useMemo(
    () => [
      { value: 'All', label: t('common.all') },
      ...STATUS_OPTIONS.map((status) => ({
        value: status,
        label: tm('leadStatuses', status),
      })),
    ],
    [t, tm],
  );

  const closeLeadDetail = () => {
    setIsDetailOpen(false);
    setSelectedLead(null);
  };

  const selectedLeadIndex = useMemo(() => {
    if (!selectedLead) {
      return -1;
    }
    return savedLeads.findIndex((item) => item.savedLeadId === selectedLead.savedLeadId);
  }, [savedLeads, selectedLead]);

  const hasPreviousLead = selectedLeadIndex > 0;
  const hasNextLead = selectedLeadIndex !== -1 && selectedLeadIndex < savedLeads.length - 1;

  const openPreviousLead = () => {
    if (!hasPreviousLead) {
      return;
    }
    setSelectedLead(savedLeads[selectedLeadIndex - 1]);
  };

  const openNextLead = () => {
    if (!hasNextLead) {
      return;
    }
    setSelectedLead(savedLeads[selectedLeadIndex + 1]);
  };

  const toggleProblemFilter = (problem: string) => {
    setOffset(0);
    setProblemAny((current) =>
      current.includes(problem)
        ? current.filter((item) => item !== problem)
        : [...current, problem],
    );
  };

  const clearProblemFilters = () => {
    setOffset(0);
    setProblemAny([]);
  };

  const mergeUpdatedLead = (updatedLead: SavedLead) => {
    setSavedLeads((current) =>
      current.map((item) => (item.savedLeadId === updatedLead.savedLeadId ? updatedLead : item)),
    );
    setSelectedLead((current) =>
      current && current.savedLeadId === updatedLead.savedLeadId ? updatedLead : current,
    );
  };

  const changeStatus = async (savedLead: SavedLead, status: LeadStatus) => {
    const savedLeadId = savedLead.savedLeadId;
    if (!savedLeadId || statusUpdatingIds[savedLeadId]) {
      return;
    }

    setStatusUpdatingIds((current) => ({ ...current, [savedLeadId]: true }));
    try {
      const updated = await updateSavedLeadStatusInBackend(savedLeadId, status);
      const shouldRemoveFromList = statusFilter !== 'All' && updated.status !== statusFilter;
      const wasLastRowOnPage = savedLeads.length === 1;

      setSavedLeads((current) => {
        if (shouldRemoveFromList) {
          return current.filter((item) => item.savedLeadId !== savedLeadId);
        }
        return current.map((item) => (item.savedLeadId === savedLeadId ? updated : item));
      });

      if (shouldRemoveFromList) {
        setTotal((current) => Math.max(0, current - 1));
        if (selectedLead?.savedLeadId === savedLeadId) {
          closeLeadDetail();
        }
        if (wasLastRowOnPage && offset > 0) {
          setOffset((current) => Math.max(0, current - PAGE_SIZE));
        }
      } else if (selectedLead?.savedLeadId === savedLeadId) {
        setSelectedLead(updated);
      }

      setNoticeMessage(t('dashboard.savedLeads.statusUpdated'));
      setErrorMessage(null);
    } catch (error) {
      setNoticeMessage(null);
      if (error instanceof Error) {
        setErrorMessage(toFriendlyErrorFromUnknown(error));
      } else {
        setErrorMessage(t('dashboard.savedLeads.statusUpdateError'));
      }
    } finally {
      setStatusUpdatingIds((current) => {
        const next = { ...current };
        delete next[savedLeadId];
        return next;
      });
    }
  };

  const deleteSavedLead = async (savedLeadId: string) => {
    if (!savedLeadId || deletingIds[savedLeadId]) {
      return;
    }

    setDeletingIds((current) => ({ ...current, [savedLeadId]: true }));
    try {
      await deleteSavedLeadFromBackend(savedLeadId);
      const wasLastRowOnPage = savedLeads.length === 1;
      const removedLead = savedLeads.find((item) => item.savedLeadId === savedLeadId) ?? null;

      setSavedLeads((current) => current.filter((item) => item.savedLeadId !== savedLeadId));
      setTotal((current) => Math.max(0, current - 1));
      if (removedLead) {
        setTierCounts((current) => ({
          ...current,
          [removedLead.tier]: Math.max(0, current[removedLead.tier] - 1),
        }));
      }

      if (selectedLead?.savedLeadId === savedLeadId) {
        closeLeadDetail();
      }

      if (wasLastRowOnPage && offset > 0) {
        setOffset((current) => Math.max(0, current - PAGE_SIZE));
      }

      setNoticeMessage(t('dashboard.savedLeads.deletedSuccess'));
      setErrorMessage(null);
    } catch (error) {
      setNoticeMessage(null);
      if (error instanceof Error) {
        setErrorMessage(toFriendlyErrorFromUnknown(error));
      } else {
        setErrorMessage(t('dashboard.savedLeads.deleteError'));
      }
    } finally {
      setDeletingIds((current) => {
        const next = { ...current };
        delete next[savedLeadId];
        return next;
      });
    }
  };

  const runWebsiteAnalysis = async (lead: SavedLead) => {
    const savedLeadId = lead.savedLeadId;
    if (!savedLeadId || websiteAnalysisLoadingIds[savedLeadId]) {
      return;
    }

    setWebsiteAnalysisLoadingIds((current) => ({ ...current, [savedLeadId]: true }));
    try {
      const updated = await runWebsiteAnalysisForSavedLead(savedLeadId);
      setSavedLeads((current) =>
        current.map((item) => (item.savedLeadId === savedLeadId ? updated : item)),
      );
      if (selectedLead?.savedLeadId === savedLeadId) {
        setSelectedLead(updated);
      }
      setNoticeMessage(t('dashboard.websiteAnalysis.completed'));
      setErrorMessage(null);
    } catch (error) {
      setNoticeMessage(null);
      if (error instanceof Error) {
        setErrorMessage(toFriendlyErrorFromUnknown(error));
      } else {
        setErrorMessage(t('dashboard.websiteAnalysis.failed'));
      }
    } finally {
      setWebsiteAnalysisLoadingIds((current) => {
        const next = { ...current };
        delete next[savedLeadId];
        return next;
      });
    }
  };

  const removeWebsiteAnalysis = async (lead: SavedLead) => {
    const savedLeadId = lead.savedLeadId;
    if (!savedLeadId || websiteAnalysisLoadingIds[savedLeadId]) {
      return;
    }

    setWebsiteAnalysisLoadingIds((current) => ({ ...current, [savedLeadId]: true }));
    try {
      const updated = await removeWebsiteAnalysisForSavedLead(savedLeadId);
      setSavedLeads((current) =>
        current.map((item) => (item.savedLeadId === savedLeadId ? updated : item)),
      );
      if (selectedLead?.savedLeadId === savedLeadId) {
        setSelectedLead(updated);
      }
      setNoticeMessage(t('dashboard.websiteAnalysis.removed'));
      setErrorMessage(null);
    } catch (error) {
      setNoticeMessage(null);
      if (error instanceof Error) {
        setErrorMessage(toFriendlyErrorFromUnknown(error));
      } else {
        setErrorMessage(t('dashboard.websiteAnalysis.removeFailed'));
      }
    } finally {
      setWebsiteAnalysisLoadingIds((current) => {
        const next = { ...current };
        delete next[savedLeadId];
        return next;
      });
    }
  };

  const generateAiSummary = async (lead: SavedLead) => {
    const savedLeadId = lead.savedLeadId;
    if (!savedLeadId || aiSummaryLoadingIds[savedLeadId]) {
      return;
    }

    if (!canUseAiEvaluations) {
      setNoticeMessage(null);
      setErrorMessage(t('dashboard.savedLeads.aiUpgradeRequired'));
      throw new Error(t('dashboard.savedLeads.aiUpgradeRequired'));
    }

    setAiSummaryLoadingIds((current) => ({ ...current, [savedLeadId]: true }));
    try {
      const updated = await generateAiSummaryForSavedLead(savedLeadId);
      mergeUpdatedLead(updated);
      setNoticeMessage(t('dashboard.savedLeads.aiSummary.success'));
      setErrorMessage(null);
    } catch (error) {
      setNoticeMessage(null);
      if (error instanceof BackendApiError && error.code === 'FEATURE_NOT_IN_PLAN') {
        const message = t('dashboard.savedLeads.aiUpgradeRequired');
        setErrorMessage(toFriendlyErrorMessage(message));
        throw new Error(message);
      }
      const message = toFriendlyErrorFromUnknown(
        error,
        t('dashboard.savedLeads.aiSummary.failed'),
      );
      const friendlyMessage = toFriendlyErrorMessage(message);
      setErrorMessage(friendlyMessage);
      throw new Error(friendlyMessage);
    } finally {
      setAiSummaryLoadingIds((current) => {
        const next = { ...current };
        delete next[savedLeadId];
        return next;
      });
    }
  };

  const generateAiContactSuggestion = async (
    lead: SavedLead,
    channel: AiContactSuggestionChannel,
  ) => {
    const savedLeadId = lead.savedLeadId;
    if (!savedLeadId || aiContactLoadingByLead[savedLeadId]?.[channel]) {
      return;
    }

    if (!canUseAiEvaluations) {
      setNoticeMessage(null);
      setErrorMessage(t('dashboard.savedLeads.aiUpgradeRequired'));
      throw new Error(t('dashboard.savedLeads.aiUpgradeRequired'));
    }

    setAiContactLoadingByLead((current) => ({
      ...current,
      [savedLeadId]: {
        ...(current[savedLeadId] ?? {}),
        [channel]: true,
      },
    }));

    try {
      const updated = await generateAiContactSuggestionForSavedLead(savedLeadId, channel);
      mergeUpdatedLead(updated);
      setNoticeMessage(t('dashboard.savedLeads.aiContact.success'));
      setErrorMessage(null);
    } catch (error) {
      setNoticeMessage(null);
      if (error instanceof BackendApiError && error.code === 'FEATURE_NOT_IN_PLAN') {
        const message = t('dashboard.savedLeads.aiUpgradeRequired');
        setErrorMessage(toFriendlyErrorMessage(message));
        throw new Error(message);
      }
      const message = toFriendlyErrorFromUnknown(
        error,
        t('dashboard.savedLeads.aiContact.failed'),
      );
      const friendlyMessage = toFriendlyErrorMessage(message);
      setErrorMessage(friendlyMessage);
      throw new Error(friendlyMessage);
    } finally {
      setAiContactLoadingByLead((current) => {
        const existing = current[savedLeadId];
        if (!existing) {
          return current;
        }
        const nextForLead = { ...existing };
        delete nextForLead[channel];
        const next = { ...current };
        if (Object.keys(nextForLead).length === 0) {
          delete next[savedLeadId];
        } else {
          next[savedLeadId] = nextForLead;
        }
        return next;
      });
    }
  };

  const deleteFilteredLeads = async () => {
    if (isBulkDeleting || total === 0) {
      return;
    }

    setIsBulkDeleting(true);
    try {
      const response = await deleteFilteredSavedLeadsFromBackend({
        status: statusFilter,
        tier: tierFilter,
        query: queryApplied,
        problemAny,
      });
      const nextOffset = 0;
      setOffset(nextOffset);
      await loadSavedLeads(nextOffset, statusFilter, tierFilter, queryApplied, problemAny);
      if (selectedLead) {
        closeLeadDetail();
      }
      setNoticeMessage(
        t('dashboard.savedLeads.bulkDeleteSuccess', {
          deleted: response.deleted,
          scope: bulkDeleteScopeLabel,
        }),
      );
      setErrorMessage(null);
    } catch (error) {
      setNoticeMessage(null);
      if (error instanceof Error) {
        setErrorMessage(toFriendlyErrorFromUnknown(error));
      } else {
        setErrorMessage(t('dashboard.savedLeads.bulkDeleteError'));
      }
    } finally {
      setIsBulkDeleting(false);
      setIsBulkDeleteConfirmOpen(false);
    }
  };

  const exportSavedLeadsExcel = () => {
    if (savedLeads.length === 0) {
      return;
    }

    const headers = [
      t('dashboard.savedLeads.columns.business'),
      t('dashboard.savedLeads.columns.category'),
      t('dashboard.savedLeads.columns.location'),
      t('dashboard.savedLeads.columns.source'),
      t('dashboard.savedLeads.columns.tier'),
      t('dashboard.savedLeads.columns.score'),
      t('dashboard.savedLeads.columns.status'),
      t('dashboard.savedLeads.columns.contactChannels'),
      t('dashboard.savedLeads.columns.savedAt'),
    ];

    const rows = savedLeads.map((lead) => [
      lead.businessName,
      lead.category,
      lead.location,
      lead.source || t('dashboard.leadTable.defaultSource'),
      `${tm('leadTierLabels', lead.tier)} (${tm('leadTiers', lead.tier)})`,
      String(lead.score),
      tm('leadStatuses', lead.status),
      lead.contactChannels.join(' ; '),
      formatSavedAt(lead.savedAt),
    ]);

    exportRowsToExcel(headers, rows, 'saved-leads-current-view.xlsx');
  };

  return (
    <>
      <style>{SAVED_LEADS_LOADING_KEYFRAMES}</style>
      <main
        className="relative w-full overflow-x-clip px-4 py-8 sm:px-8"
        style={{ paddingBottom: 'calc(4rem + 20px)', fontFamily: 'Inter, sans-serif' }}
      >
        <section
          className="mb-8 overflow-hidden rounded-2xl border p-6 shadow-xl"
          style={{
            position: 'relative',
            borderColor: 'rgba(34, 49, 73, 0.95)',
            background: 'rgba(24, 35, 52, 0.78)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-128px',
              right: '-128px',
              width: '256px',
              height: '256px',
              borderRadius: '9999px',
              background: 'rgba(60, 131, 246, 0.05)',
              filter: 'blur(48px)',
              pointerEvents: 'none',
            }}
          />
          <div className="saved-leads-header-row relative z-10">
            <div className="saved-leads-header-copy">
              <h3 className="mb-1 text-2xl font-bold text-slate-100">{t('dashboard.savedLeads.title')}</h3>
              <p className="text-sm text-slate-400">{t('dashboard.savedLeads.subtitle')}</p>
            </div>

            <div className="saved-leads-header-actions">
              <div className="saved-status-filter-wrap relative">
                <select
                  id="saved-lead-status-filter"
                  value={statusFilter}
                  onChange={(event) => {
                    setOffset(0);
                    setStatusFilter(event.target.value as LeadStatus | 'All');
                  }}
                    className="appearance-none rounded-xl border-none px-4 py-2 pr-10 text-sm font-medium text-slate-100 outline-none"
                    style={{
                      minHeight: '40px',
                      minWidth: '184px',
                      width: '100%',
                      background: '#223149',
                      cursor: 'pointer',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {String(option.label)}
                    </option>
                  ))}
                </select>
                <span
                  className="material-symbols-outlined pointer-events-none absolute right-3"
                  style={{
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: 20,
                    color: '#94a3b8',
                  }}
                >
                  expand_more
                </span>
              </div>

              <button
                type="button"
                onClick={exportSavedLeadsExcel}
                disabled={isLoading || total === 0}
                className={`${SAVED_ACTION_BUTTON_CLASS} saved-export-btn`}
                style={{
                  border: '1px solid rgba(60, 131, 246, 0.2)',
                  borderRadius: '12px',
                  backgroundColor: '#3c83f6',
                  color: '#ffffff',
                  boxShadow: '0 10px 24px rgba(60, 131, 246, 0.26)',
                  lineHeight: 1.2,
                  opacity: isLoading || total === 0 ? 0.55 : 1,
                }}
                onMouseEnter={(event) => {
                  if (isLoading || total === 0) {
                    return;
                  }
                  event.currentTarget.style.backgroundColor = '#2f76e8';
                  event.currentTarget.style.borderColor = 'rgba(60, 131, 246, 0.35)';
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.backgroundColor = '#3c83f6';
                  event.currentTarget.style.borderColor = 'rgba(60, 131, 246, 0.2)';
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{
                    fontSize: 18,
                    fontVariationSettings: '"FILL" 1, "wght" 600, "GRAD" 0, "opsz" 24',
                  }}
                >
                  download
                </span>
                {t('dashboard.savedLeads.exportExcel')}
              </button>

            </div>
          </div>
        </section>

        <section
          className="mb-8 grid gap-6"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}
        >
          {(['Tier 1', 'Tier 2', 'Tier 3'] as LeadTier[]).map((tier) => {
            const isActive = tierFilter === tier;
            const tierStyle = SAVED_TIER_CARD_STYLES[tier];
            const trend = getTierTrend(tier);

            return (
              <button
                key={tier}
                type="button"
                onClick={() => {
                  setOffset(0);
                  setTierFilter(isActive ? 'All' : tier);
                }}
                className="group flex flex-col gap-4 rounded-2xl border p-6 transition-all"
                style={{
                  borderColor: isActive ? tierStyle.borderColor : 'rgba(34, 49, 73, 0.95)',
                  background: 'rgba(24, 35, 52, 0.78)',
                  textAlign: 'left',
                }}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{
                      width: '40px',
                      height: '40px',
                      background: tierStyle.iconBackground,
                      color: tierStyle.iconColor,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 24, lineHeight: 1 }}>
                      {tierStyle.icon}
                    </span>
                  </div>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold"
                    style={{
                      color: trend.positive ? '#34d399' : '#fb923c',
                      background: trend.positive ? 'rgba(16, 185, 129, 0.12)' : 'rgba(251, 146, 60, 0.12)',
                    }}
                  >
                    <span
                      className="material-symbols-outlined text-sm"
                      style={{
                        fontSize: 14,
                        fontVariationSettings: '"FILL" 1, "wght" 700, "GRAD" 0, "opsz" 20',
                      }}
                    >
                      {trend.positive ? 'trending_up' : 'trending_down'}
                    </span>
                    {trend.value}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-400">{getTierCardTitle(tier)}</p>
                  <h4
                    className="text-3xl font-bold text-slate-100"
                    style={{ fontSize: '48px', lineHeight: 1.05, marginTop: '4px' }}
                  >
                    {tierCounts[tier].toLocaleString()}
                  </h4>
                </div>
              </button>
            );
          })}
        </section>

        <section className="mb-8 flex flex-col gap-6">
          <div className="saved-leads-filter-row">
            <div className="saved-leads-search-wrap relative">
              <span
                className="material-symbols-outlined pointer-events-none absolute left-4 text-slate-500"
                style={{ top: '50%', transform: 'translateY(-50%)', fontSize: 22 }}
              >
                search
              </span>
              <input
                id="saved-lead-search"
                value={queryDraft}
                onChange={(event) => setQueryDraft(event.target.value)}
                placeholder={t('dashboard.savedLeads.searchPlaceholder')}
                className="w-full border py-3 pl-12 pr-4 text-sm text-slate-100 outline-none"
                style={{
                  minHeight: '48px',
                  borderRadius: '9999px',
                  borderColor: 'rgba(34, 49, 73, 1)',
                  background: '#182334',
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => setIsBulkDeleteConfirmOpen(true)}
              disabled={isLoading || isBulkDeleting || total === 0}
              className="saved-bulk-delete-btn flex items-center gap-2 rounded-xl border px-6 py-3 text-sm font-semibold transition-all disabled:cursor-not-allowed"
              style={{
                minHeight: '48px',
                minWidth: '210px',
                flexShrink: 0,
                borderColor: 'rgba(239, 68, 68, 0.3)',
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                color: 'rgb(252, 165, 165)',
                opacity: isLoading || isBulkDeleting || total === 0 ? 0.55 : 1,
              }}
              title={bulkDeleteButtonLabel}
              onMouseEnter={(event) => {
                if (isLoading || isBulkDeleting || total === 0) {
                  return;
                }
                event.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)';
                event.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.45)';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.12)';
                event.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
              }}
            >
              <span
                className="material-symbols-outlined text-lg"
                style={{
                  fontVariationSettings: '"FILL" 1, "wght" 600, "GRAD" 0, "opsz" 24',
                  fontSize: 18,
                }}
              >
                delete_sweep
              </span>
              {isBulkDeleting ? t('dashboard.savedLeads.bulkDeleting') : bulkDeleteButtonLabel}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              {t('dashboard.savedLeads.problemFilterLabel')}:
            </span>
            <div className="flex flex-wrap gap-2">
              {sortedProblemOptions.map(([problem, count]) => {
                const isSelected = problemAny.includes(problem);
                return (
                  <button
                    key={problem}
                    type="button"
                    onClick={() => toggleProblemFilter(problem)}
                    className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition-all"
                    style={{
                      borderColor: 'rgba(239, 68, 68, 0.3)',
                      backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.2)' : 'rgba(239, 68, 68, 0.1)',
                      color: isSelected ? '#fca5a5' : '#f87171',
                    }}
                  >
                    {tm('problemCategories', problem)}
                    <span className="flex size-5 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={clearProblemFilters}
              className="ml-2 text-xs font-bold text-primary transition-colors hover:underline"
              style={{ opacity: problemAny.length > 0 ? 1 : 0.72 }}
            >
              {t('dashboard.savedLeads.problemFilterClear')}
            </button>
          </div>
          {sortedProblemOptions.length === 0 ? (
            <p className="text-xs text-slate-400">{t('dashboard.savedLeads.problemFilterEmpty')}</p>
          ) : null}
        </section>

        <section
          className="overflow-hidden rounded-2xl border shadow-2xl"
          style={{
            borderColor: 'rgba(34, 49, 73, 0.95)',
            background: 'rgba(24, 35, 52, 0.75)',
          }}
        >
          {isLoading ? (
            <div
              style={{
                padding: '24px',
                borderBottom: '1px solid rgba(34, 49, 73, 1)',
                background: 'rgba(34, 49, 73, 0.2)',
              }}
            >
              <p
                className="text-sm text-slate-200"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  margin: 0,
                  marginBottom: 12,
                  fontSize: 14,
                  lineHeight: 1.25,
                }}
              >
                <Loader2 className="spin-loader h-5 w-5" />
                {t('dashboard.savedLeads.loading')}
              </p>
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: 8,
                  borderRadius: 9999,
                  overflow: 'hidden',
                  background: '#223149',
                  border: '1px solid rgba(60, 131, 246, 0.25)',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '-42%',
                    width: '42%',
                    height: '100%',
                    borderRadius: 9999,
                    background:
                      'linear-gradient(90deg, rgba(14, 165, 233, 0.95) 0%, rgba(60, 131, 246, 1) 62%, rgba(147, 197, 253, 0.95) 100%)',
                    boxShadow: '0 0 10px rgba(60, 131, 246, 0.45)',
                    animation: 'savedLeadsLoadingSlide 1.35s ease-in-out infinite',
                  }}
                />
              </div>
            </div>
          ) : savedLeads.length === 0 ? (
            <div className="m-6 rounded-xl border border-slate-300/20 bg-slate-900/40 p-8 text-center">
              <p className="text-base text-slate-100">{t('dashboard.savedLeads.emptyTitle')}</p>
              <p className="mt-2 text-sm text-slate-300">{t('dashboard.savedLeads.emptySubtitle')}</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'rgba(34, 49, 73, 1)', background: 'rgba(34, 49, 73, 0.3)' }}>
                      <th
                        className="saved-col-business px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-400"
                        style={{ textAlign: 'left', padding: '16px 24px' }}
                      >
                        {t('dashboard.savedLeads.columns.business')}
                      </th>
                      <th
                        className="saved-col-category px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-400"
                        style={{ textAlign: 'left', padding: '16px 24px' }}
                      >
                        {t('dashboard.savedLeads.columns.category')}
                      </th>
                      <th
                        className="saved-col-location px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-400"
                        style={{ textAlign: 'left', padding: '16px 24px' }}
                      >
                        {t('dashboard.savedLeads.columns.location')}
                      </th>
                      <th
                        className="saved-col-tier px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-400"
                        style={{ textAlign: 'left', padding: '16px 24px' }}
                      >
                        {t('dashboard.savedLeads.columns.tier')}
                      </th>
                      <th
                        className="saved-col-score px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-400"
                        style={{ textAlign: 'left', padding: '16px 24px' }}
                      >
                        {t('dashboard.savedLeads.columns.score')}
                      </th>
                      <th
                        className="saved-col-status px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-400"
                        style={{ textAlign: 'left', padding: '16px 24px' }}
                      >
                        {t('dashboard.savedLeads.columns.status')}
                      </th>
                      <th
                        className="saved-col-actions px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-400"
                        style={{ padding: '16px 24px' }}
                      >
                        {t('dashboard.savedLeads.columns.actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'rgba(34, 49, 73, 1)' }}>
                    {savedLeads.map((lead) => {
                      const normalizedScore = Math.max(0, Math.min(100, Math.round(lead.score)));
                      const scorePercent = Math.max(
                        8,
                        Math.min(100, Math.round((lead.score / Math.max(1, scoreDenominator)) * 100)),
                      );
                      const tierBadgeStyle =
                        lead.tier === 'Tier 1'
                          ? { background: 'rgba(60, 131, 246, 0.2)', color: '#3c83f6' }
                          : lead.tier === 'Tier 2'
                            ? { background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa' }
                            : { background: 'rgba(100, 116, 139, 0.2)', color: '#94a3b8' };
                      const scoreColor =
                        lead.tier === 'Tier 1'
                          ? '#10b981'
                          : lead.tier === 'Tier 2'
                            ? '#eab308'
                            : '#ef4444';

                      return (
                        <tr
                          key={lead.savedLeadId}
                          className="saved-lead-row group cursor-pointer"
                          style={{ borderTop: '1px solid rgba(34, 49, 73, 1)' }}
                          onClick={() => {
                            setSelectedLead(lead);
                            setIsDetailOpen(true);
                          }}
                        >
                          <td className="saved-col-business saved-lead-row-cell px-6 py-5 align-top" style={{ padding: '20px 24px', verticalAlign: 'top' }}>
                            <div className="flex items-center gap-3">
                              <div className="flex size-8 items-center justify-center rounded-lg bg-slate-700 text-xs font-bold text-white">
                                {getBusinessInitials(lead.businessName)}
                              </div>
                              <div className="leading-tight" style={{ marginLeft: '0px' }}>
                                <p className="text-sm font-bold text-slate-100" style={{ lineHeight: 1.35 }}>
                                  {lead.businessName}
                                </p>
                                <p className="mt-1 text-[11px] text-slate-500" style={{ lineHeight: 1.35 }}>
                                  {formatSavedAtRelative(lead.savedAt)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="saved-col-category saved-lead-row-cell px-6 py-5 align-top text-sm text-slate-400" style={{ padding: '20px 24px', verticalAlign: 'top' }}>{lead.category}</td>
                          <td className="saved-col-location saved-lead-row-cell px-6 py-5 align-top text-sm text-slate-400" style={{ padding: '20px 24px', verticalAlign: 'top' }}>{lead.location}</td>
                          <td className="saved-col-tier saved-lead-row-cell px-6 py-5 align-top" style={{ padding: '20px 24px', verticalAlign: 'top' }}>
                            <span
                              className="inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-bold uppercase tracking-tight"
                              style={tierBadgeStyle}
                            >
                              {lead.tier.toUpperCase()}
                            </span>
                          </td>
                          <td className="saved-col-score saved-lead-row-cell px-6 py-5 align-top" style={{ padding: '20px 24px', verticalAlign: 'top' }}>
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 overflow-hidden rounded-full" style={{ background: '#223149' }}>
                                <div style={{ width: `${scorePercent}%`, height: '100%', background: scoreColor }} />
                              </div>
                              <span className="text-xs font-bold text-slate-100">{lead.score}</span>
                            </div>
                          </td>
                          <td
                            className="saved-col-status saved-lead-row-cell px-6 py-5 align-top text-sm text-slate-300"
                            style={{ padding: '20px 24px', verticalAlign: 'top' }}
                            onClick={(event) => event.stopPropagation()}
                            onMouseDown={(event) => event.stopPropagation()}
                          >
                            <select
                              value={lead.status}
                              onChange={(event) => {
                                void changeStatus(lead, event.target.value as LeadStatus);
                              }}
                              disabled={!!statusUpdatingIds[lead.savedLeadId]}
                              className="rounded-lg border-none px-3 py-1.5 text-xs font-medium outline-none"
                              style={{
                                minHeight: '32px',
                                minWidth: '128px',
                                cursor: 'pointer',
                                fontFamily: 'Inter, sans-serif',
                                ...STATUS_VISUALS[lead.status].triggerStyle,
                              }}
                            >
                              {STATUS_OPTIONS.map((status) => (
                                <option key={status} value={status}>
                                  {tm('leadStatuses', status)}
                                </option>
                              ))}
                            </select>
                            {statusUpdatingIds[lead.savedLeadId] ? (
                              <div className="mt-1 text-xs text-gray-500">
                                {t('dashboard.savedLeads.updatingStatus')}
                              </div>
                            ) : null}
                          </td>
                          <td
                            className="saved-col-actions saved-lead-row-cell px-6 py-5 align-top text-right"
                            style={{ padding: '20px 24px', verticalAlign: 'top', textAlign: 'right' }}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => deleteSavedLead(lead.savedLeadId)}
                              disabled={!!deletingIds[lead.savedLeadId]}
                              aria-label="Remove lead"
                              title="Remove lead"
                              className="inline-flex items-center justify-center rounded-lg text-slate-500 transition-colors hover:text-red-400 disabled:cursor-not-allowed"
                              style={{ opacity: deletingIds[lead.savedLeadId] ? 0.6 : 1 }}
                            >
                              {deletingIds[lead.savedLeadId] ? (
                                <Loader2 className="spin-loader h-4 w-4" />
                              ) : (
                                <span className="material-symbols-outlined" style={{ fontSize: 22 }}>
                                  delete
                                </span>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
                style={{ background: 'rgba(34, 49, 73, 0.2)' }}
              >
                <p className="text-xs text-slate-400">
                  {t('dashboard.savedLeads.paginationSummary', {
                    total,
                    page: currentPage,
                    totalPages,
                  })}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOffset((current) => Math.max(0, current - PAGE_SIZE))}
                    disabled={!canGoPrevious || isLoading}
                    className="rounded-lg bg-[#223149] p-2 text-slate-400 transition-all hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-xl">chevron_left</span>
                  </button>
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                    {currentPage}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOffset((current) => current + PAGE_SIZE)}
                    disabled={!canGoNext || isLoading}
                    className="rounded-lg bg-[#223149] p-2 text-slate-400 transition-all hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-xl">chevron_right</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      <SavedLeadDetailModal
        lead={selectedLead}
        open={isDetailOpen}
        scoreDenominator={scoreDenominator}
        statusUpdating={!!(selectedLead && statusUpdatingIds[selectedLead.savedLeadId])}
        deleting={!!(selectedLead && deletingIds[selectedLead.savedLeadId])}
        websiteAnalysisLoading={!!(selectedLead && websiteAnalysisLoadingIds[selectedLead.savedLeadId])}
        aiSummaryLoading={!!(selectedLead && aiSummaryLoadingIds[selectedLead.savedLeadId])}
        aiContactSuggestionLoadingByChannel={
          selectedLead ? aiContactLoadingByLead[selectedLead.savedLeadId] : undefined
        }
        onClose={closeLeadDetail}
        onStatusChange={changeStatus}
        onDelete={deleteSavedLead}
        onRunWebsiteAnalysis={runWebsiteAnalysis}
        onRemoveWebsiteAnalysis={removeWebsiteAnalysis}
        onGenerateAiSummary={generateAiSummary}
        onGenerateAiContactSuggestion={generateAiContactSuggestion}
        hasPreviousLead={hasPreviousLead}
        hasNextLead={hasNextLead}
        onPreviousLead={openPreviousLead}
        onNextLead={openNextLead}
        canUseAiEvaluations={canUseAiEvaluations}
        onNavigateBilling={onNavigateBilling}
      />

      <AlertDialog open={isBulkDeleteConfirmOpen} onOpenChange={setIsBulkDeleteConfirmOpen}>
        <AlertDialogContent className="border border-red-400/35 bg-[#151219] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('dashboard.savedLeads.bulkDeleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-300">
              {t('dashboard.savedLeads.bulkDeleteConfirmDescription', {
                count: total,
                scope: bulkDeleteScopeLabel,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter
            className="!flex !flex-row !items-center !justify-center gap-3"
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              width: '100%',
              marginTop: '0.25rem',
            }}
          >
            <AlertDialogCancel
              className="min-w-[140px]"
              style={{
                minWidth: '140px',
                borderRadius: '0.65rem',
                border: '1px solid rgba(148, 163, 184, 0.42)',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                color: 'rgb(226, 232, 240)',
                padding: '0.55rem 1rem',
                textAlign: 'center',
                fontWeight: 600,
              }}
            >
              {t('dashboard.savedLeads.bulkDeleteCancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteFilteredLeads}
              className="inline-flex min-w-[170px] items-center justify-center gap-2"
              style={{
                minWidth: '170px',
                borderRadius: '0.65rem',
                border: '1px solid rgba(248, 113, 113, 0.62)',
                backgroundColor: 'rgba(239, 68, 68, 0.22)',
                color: 'rgb(254, 226, 226)',
                padding: '0.55rem 1rem',
                fontWeight: 600,
                textAlign: 'center',
              }}
            >
              {isBulkDeleting ? (
                <>
                  <Loader2 className="spin-loader h-4 w-4" />
                  {t('dashboard.savedLeads.bulkDeleting')}
                </>
              ) : (
                t('dashboard.savedLeads.bulkDeleteConfirmAction')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isWebsiteBlockedDialogOpen} onOpenChange={setIsWebsiteBlockedDialogOpen}>
        <DialogContent
          hideCloseButton
          overlayStyle={{
            zIndex: 500,
            backgroundColor: 'rgba(2, 6, 23, 0.72)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
          }}
          style={{
            zIndex: 510,
            width: 'min(420px, calc(100% - 2rem))',
            maxHeight: '260px',
            borderRadius: '1rem',
            border: 'none',
            padding: '0.75rem',
            background: 'rgba(3, 8, 23, 0.94)',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
          }}
          className="overflow-hidden text-white sm:max-w-[420px]"
        >
          <button
            type="button"
            onClick={() => setIsWebsiteBlockedDialogOpen(false)}
            aria-label="Close blocked modal"
            className="absolute text-cyan-100/90 transition-colors hover:text-cyan-50"
            style={{ right: '10px', top: '10px', marginRight: '10px', marginTop: '10px' }}
          >
            <X
              className="h-6 w-6 transition-transform duration-300 ease-out"
              onMouseEnter={(event) => {
                event.currentTarget.style.transform = 'rotate(90deg) scale(1.08)';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = 'rotate(0deg) scale(1)';
              }}
            />
          </button>
          <div className="mx-auto flex w-full flex-col items-center justify-center gap-2 text-center">
            <DialogHeader className="space-y-4 text-center">
              <DialogTitle className="pr-8 text-xl font-semibold text-cyan-100">
                Oops. Website blocked me.
              </DialogTitle>
              <p className="text-sm text-slate-300">{websiteBlockedDialogMessage}</p>
            </DialogHeader>

            <img
              src="/images/website-blocked-neon-face.png"
              alt="Sad neon face"
              className="rounded-2xl"
            />
          </div>
        </DialogContent>
      </Dialog>
      <AppAlertToast
        message={errorMessage}
        onClose={() => setErrorMessage(null)}
        variant="error"
      />
      <AppAlertToast
        message={noticeMessage}
        onClose={() => setNoticeMessage(null)}
        variant="info"
      />
    </>
  );
}
