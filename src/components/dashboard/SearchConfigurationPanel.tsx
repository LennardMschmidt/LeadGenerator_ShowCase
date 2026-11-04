import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  getProblemCategoriesForBusinessType,
} from './businessTypeProblemCatalog';
import { SEARCH_SOURCE_OPTIONS } from './searchSources';
import { DashboardSelect } from './DashboardSelect';
import { SavedSearch, SearchConfiguration } from './types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';

interface SearchConfigurationPanelProps {
  searchConfig: SearchConfiguration;
  savedSearches: SavedSearch[];
  selectedSavedSearchId: string;
  deletingSavedSearchId: string | null;
  isRunningSearch: boolean;
  isSavingSearch: boolean;
  isTrialingLeadSearch?: boolean;
  canUseLinkedInSearch?: boolean;
  isGuideModalOpen?: boolean;
  onGuideModalOpenChange?: (open: boolean) => void;
  onOpenGuide?: () => void;
  onOpenProblemGuide?: () => void;
  onNavigateBilling?: () => void;
  onSelectSavedSearch: (savedSearchId: string) => void;
  onDeleteSavedSearch: (savedSearchId: string) => void;
  onUpdateSearchConfig: (nextConfig: SearchConfiguration) => void;
  onSaveSearch: () => void;
  onRunSearch: () => void;
  onCancelSearch: () => void;
}

export function SearchConfigurationPanel({
  searchConfig,
  savedSearches,
  selectedSavedSearchId,
  deletingSavedSearchId,
  isRunningSearch,
  isSavingSearch,
  isTrialingLeadSearch = false,
  canUseLinkedInSearch = false,
  isGuideModalOpen = false,
  onGuideModalOpenChange,
  onOpenGuide,
  onOpenProblemGuide,
  onNavigateBilling,
  onSelectSavedSearch,
  onDeleteSavedSearch,
  onUpdateSearchConfig,
  onSaveSearch,
  onRunSearch,
  onCancelSearch,
}: SearchConfigurationPanelProps) {
  const { raw, t, tm } = useI18n();
  const AVAILABLE_BUSINESS_TYPE = 'Web Agencies';
  const [isOpen, setIsOpen] = useState(true);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [isProblemGuideModalOpen, setIsProblemGuideModalOpen] = useState(false);
  const noSavedSearchValue = '__none__';
  const noBusinessTypeValue = '__none_business_type__';
  const noSearchSourceValue = '__none_search_source__';
  const [maxResultsDraft, setMaxResultsDraft] = useState(String(searchConfig.maxResults));
  const loadingSteps = raw<string[]>('dashboard.searchPanel.loadingSteps');
  const maxResultsUpperBound = isTrialingLeadSearch ? 20 : 120;
  const isLinkedInSource = searchConfig.searchSource === 'linkedin';
  const isLinkedInLocked = !canUseLinkedInSearch;
  const normalizedBusinessTypeValue =
    searchConfig.businessType === AVAILABLE_BUSINESS_TYPE
      ? searchConfig.businessType
      : noBusinessTypeValue;
  const searchSourceLabelByValue = useMemo(
    () =>
      Object.fromEntries(
        SEARCH_SOURCE_OPTIONS.map((option) => [option.value, t(option.labelKey)]),
      ) as Record<'google_maps' | 'linkedin', string>,
    [t],
  );
  const savedSearchDropdownOptions = useMemo(
    () => [
      { value: noSavedSearchValue, label: t('dashboard.searchPanel.chooseSavedSearch') },
      ...savedSearches.map((savedSearch) => {
        const source = savedSearch.config.searchSource
          ? searchSourceLabelByValue[savedSearch.config.searchSource]
          : t('dashboard.searchPanel.selectSearchSource');
        const businessType = savedSearch.config.businessType
          ? tm('businessTypes', savedSearch.config.businessType)
          : t('dashboard.searchPanel.selectBusinessType');
        return {
          value: savedSearch.id,
          label: `${savedSearch.name} · ${source} · ${businessType}`,
        };
      }),
    ],
    [savedSearches, searchSourceLabelByValue, t, tm],
  );

  useEffect(() => {
    setMaxResultsDraft(String(searchConfig.maxResults));
  }, [searchConfig.maxResults]);

  useEffect(() => {
    if (!isLinkedInLocked || searchConfig.searchSource !== 'linkedin') {
      return;
    }

    onUpdateSearchConfig({
      ...searchConfig,
      searchSource: 'google_maps',
    });
  }, [isLinkedInLocked, onUpdateSearchConfig, searchConfig]);

  useEffect(() => {
    if (!isRunningSearch) {
      setLoadingStepIndex(0);
      return;
    }

    const intervalId = window.setInterval(() => {
      setLoadingStepIndex((currentIndex) => (currentIndex + 1) % loadingSteps.length);
    }, 4200);

    return () => window.clearInterval(intervalId);
  }, [isRunningSearch, loadingSteps.length]);

  const activeProblemCategories = getProblemCategoriesForBusinessType(searchConfig.businessType);
  const canRunSearch = !isRunningSearch;
  const isDeletingSelectedSavedSearch =
    !!selectedSavedSearchId && deletingSavedSearchId === selectedSavedSearchId;
  const missingSelectionWarning =
    !searchConfig.searchSource
      ? t('dashboard.searchPanel.selectSearchSourceWarning')
      : !isLinkedInSource && !searchConfig.businessType
      ? t('dashboard.searchPanel.selectBusinessTypeWarning')
      : null;
  const searchGuideSteps = [
    {
      step: '1',
      title: t('dashboard.searchPanel.searchGuideStep1Title'),
      description: t('dashboard.searchPanel.searchGuideStep1Description'),
      borderColor: 'rgba(59, 130, 246, 0.35)',
      badgeBackground: 'linear-gradient(135deg, rgba(59, 130, 246, 0.95), rgba(96, 165, 250, 0.95))',
      accentBackground: 'linear-gradient(155deg, rgba(59, 130, 246, 0.18), rgba(15, 23, 42, 0.55))',
    },
    {
      step: '2',
      title: t('dashboard.searchPanel.searchGuideStep2Title'),
      description: t('dashboard.searchPanel.searchGuideStep2Description'),
      borderColor: 'rgba(168, 85, 247, 0.35)',
      badgeBackground:
        'linear-gradient(135deg, rgba(168, 85, 247, 0.95), rgba(139, 92, 246, 0.95))',
      accentBackground: 'linear-gradient(155deg, rgba(168, 85, 247, 0.18), rgba(15, 23, 42, 0.55))',
    },
    {
      step: '3',
      title: t('dashboard.searchPanel.searchGuideStep3Title'),
      description: t('dashboard.searchPanel.searchGuideStep3Description'),
      borderColor: 'rgba(34, 211, 238, 0.35)',
      badgeBackground: 'linear-gradient(135deg, rgba(34, 211, 238, 0.95), rgba(59, 130, 246, 0.95))',
      accentBackground: 'linear-gradient(155deg, rgba(34, 211, 238, 0.18), rgba(15, 23, 42, 0.55))',
    },
  ];
  const isGoogleMapsSource = searchConfig.searchSource === 'google_maps';
  const shouldShowReliabilityTips = searchConfig.searchSource === 'linkedin' || isGoogleMapsSource;

  const openProblemGuideModal = () => {
    setIsProblemGuideModalOpen(true);
    onOpenProblemGuide?.();
  };

  const setProblemCategoriesSelected = (nextProblemCategories: string[]) => {
    onUpdateSearchConfig({
      ...searchConfig,
      problemCategoriesSelected: nextProblemCategories,
      problemFilters: nextProblemCategories,
    });
  };

  const toggleProblemCategory = (problemCategory: string) => {
    const exists = searchConfig.problemCategoriesSelected.includes(problemCategory);
    const nextProblemCategories = exists
      ? searchConfig.problemCategoriesSelected.filter((item) => item !== problemCategory)
      : [...searchConfig.problemCategoriesSelected, problemCategory];

    setProblemCategoriesSelected(nextProblemCategories);
  };

  const setBusinessType = (nextBusinessType: string) => {
    const normalizedBusinessType =
      nextBusinessType === noBusinessTypeValue ? '' : nextBusinessType;

    if (normalizedBusinessType && normalizedBusinessType !== AVAILABLE_BUSINESS_TYPE) {
      return;
    }

    if (normalizedBusinessType === searchConfig.businessType) {
      return;
    }

    onUpdateSearchConfig({
      ...searchConfig,
      businessType: normalizedBusinessType,
      problemCategoriesSelected: [],
      problemFilters: [],
    });
  };

  const selectAllProblemCategories = () => {
    if (!searchConfig.businessType) {
      return;
    }

    setProblemCategoriesSelected(activeProblemCategories);
  };

  const unselectAllProblemCategories = () => {
    setProblemCategoriesSelected([]);
  };

  const setMaxResults = (nextValue: string) => {
    const digitsOnly = nextValue.replace(/[^\d]/g, '');
    if (digitsOnly.length === 0) {
      setMaxResultsDraft('');
      return;
    }

    const parsed = Number.parseInt(digitsOnly, 10);
    const normalized = Number.isFinite(parsed)
      ? Math.min(maxResultsUpperBound, Math.max(20, parsed))
      : 20;
    setMaxResultsDraft(String(normalized));
    onUpdateSearchConfig({
      ...searchConfig,
      maxResults: normalized,
    });
  };

  const commitMaxResults = () => {
    const parsed = Number.parseInt(maxResultsDraft, 10);
    const normalized = Number.isFinite(parsed)
      ? Math.max(20, Math.min(maxResultsUpperBound, parsed))
      : 20;
    setMaxResultsDraft(String(normalized));
    onUpdateSearchConfig({
      ...searchConfig,
      maxResults: normalized,
    });
  };

  const loadingAnimationStyles = `
    @keyframes searchLoaderSpin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    @keyframes searchDotPulse {
      0%, 100% { transform: translateY(0); opacity: 0.6; }
      50% { transform: translateY(-2px); opacity: 1; }
    }
  `;

  return (
    <section
      className="overflow-hidden rounded-xl border"
      style={{
        borderColor: 'rgba(30, 41, 59, 0.95)',
        background: 'rgba(15, 23, 42, 0.45)',
        boxShadow: '0 0 20px rgba(60, 131, 246, 0.05)',
      }}
    >
      <style>{loadingAnimationStyles}</style>

      <div
        className="flex items-center justify-between border-b px-6 py-4"
        style={{
          borderColor: 'rgba(30, 41, 59, 0.9)',
          background: 'rgba(30, 41, 59, 0.16)',
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="material-symbols-outlined"
            style={{
              fontSize: 20,
              color: '#3c83f6',
              fontVariationSettings: '"FILL" 0, "wght" 450, "GRAD" 0, "opsz" 24',
            }}
          >
            settings_suggest
          </span>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#cbd5e1',
            }}
          >
            {t('dashboard.searchPanel.title')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenGuide?.();
              onGuideModalOpenChange?.(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={{
              color: '#94a3b8',
              background: 'transparent',
              border: '1px solid transparent',
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.color = '#e2e8f0';
              event.currentTarget.style.background = 'rgba(30, 41, 59, 0.55)';
              event.currentTarget.style.borderColor = 'rgba(51, 65, 85, 0.9)';
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.color = '#94a3b8';
              event.currentTarget.style.background = 'transparent';
              event.currentTarget.style.borderColor = 'transparent';
            }}
          >
            <span
              className="material-symbols-outlined"
              style={{
                fontSize: 18,
                fontVariationSettings: '"FILL" 0, "wght" 420, "GRAD" 0, "opsz" 24',
              }}
            >
              help_outline
            </span>
            {t('dashboard.searchPanel.guideOpenButton')}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((current) => !current)}
            aria-label={isOpen ? t('dashboard.searchPanel.collapse') : t('dashboard.searchPanel.expand')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors"
            style={{
              borderColor: 'rgba(51, 65, 85, 0.9)',
              background: 'transparent',
              color: '#94a3b8',
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.background = 'rgba(30, 41, 59, 0.65)';
              event.currentTarget.style.borderColor = 'rgba(71, 85, 105, 1)';
              event.currentTarget.style.color = '#e2e8f0';
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.background = 'transparent';
              event.currentTarget.style.borderColor = 'rgba(51, 65, 85, 0.9)';
              event.currentTarget.style.color = '#94a3b8';
            }}
          >
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {isOpen ? (
        <>
          <div className="space-y-8 p-8" style={{ paddingTop: '34px' }}>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="saved-searches"
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: '#94a3b8' }}
                >
                  {t('dashboard.searchPanel.savedSearchesLabel')}
                </label>
                <div style={{ position: 'relative' }}>
                  <DashboardSelect
                    id="saved-searches"
                    value={selectedSavedSearchId || noSavedSearchValue}
                    onValueChange={(nextSavedSearchId) =>
                      onSelectSavedSearch(nextSavedSearchId === noSavedSearchValue ? '' : nextSavedSearchId)
                    }
                    triggerClassName="border-none px-4 py-3 text-sm"
                    triggerStyleOverride={{
                      border: 'none',
                      borderRadius: '10px',
                      backgroundColor: '#1e293b',
                      color: '#e2e8f0',
                      minHeight: '44px',
                      paddingRight: selectedSavedSearchId ? '76px' : '44px',
                    }}
                    contentStyleOverride={{
                      border: '1px solid rgba(30, 41, 59, 0.95)',
                      backgroundColor: '#0f172a',
                    }}
                    options={savedSearchDropdownOptions}
                  />
                  {selectedSavedSearchId ? (
                    <button
                      type="button"
                      onClick={() => onDeleteSavedSearch(selectedSavedSearchId)}
                      disabled={!!deletingSavedSearchId}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                      style={{
                        position: 'absolute',
                        right: '40px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        borderColor: 'rgba(239, 68, 68, 0.4)',
                        background: 'rgba(239, 68, 68, 0.08)',
                        color: '#fca5a5',
                      }}
                      title={
                        isDeletingSelectedSavedSearch
                          ? t('dashboard.searchPanel.removingSavedSearch')
                          : t('dashboard.searchPanel.removeSavedSearch')
                      }
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{
                          fontSize: 16,
                          fontVariationSettings: '"FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24',
                        }}
                      >
                        close
                      </span>
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="search-location"
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: '#94a3b8' }}
                >
                  {t('dashboard.searchPanel.locationLabel')}
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined pointer-events-none absolute"
                    style={{
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: 18,
                      color: '#64748b',
                      fontVariationSettings: '"FILL" 0, "wght" 450, "GRAD" 0, "opsz" 24',
                    }}
                  >
                    location_on
                  </span>
                  <input
                    id="search-location"
                    value={searchConfig.location}
                    onChange={(event) =>
                      onUpdateSearchConfig({
                        ...searchConfig,
                        location: event.target.value,
                      })
                    }
                    placeholder={t('dashboard.searchPanel.locationPlaceholder')}
                    className="w-full border-none outline-none"
                    style={{
                      width: '100%',
                      borderRadius: '10px',
                      border: 'none',
                      background: '#1e293b',
                      color: '#e2e8f0',
                      minHeight: '44px',
                      padding: '12px 14px 12px 40px',
                      fontSize: '16px',
                      lineHeight: '20px',
                    }}
                  />
                </div>
                <p
                  className="italic text-slate-500"
                  style={{ marginTop: '8px', fontSize: '11px', lineHeight: 1.35 }}
                >
                  {t('dashboard.searchPanel.locationHint')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="search-category"
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: '#94a3b8' }}
                >
                  {t('dashboard.searchPanel.businessCategoryLabel')}
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined pointer-events-none absolute"
                    style={{
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: 18,
                      color: '#64748b',
                      fontVariationSettings: '"FILL" 0, "wght" 450, "GRAD" 0, "opsz" 24',
                    }}
                  >
                    category
                  </span>
                  <input
                    id="search-category"
                    value={searchConfig.category}
                    onChange={(event) =>
                      onUpdateSearchConfig({
                        ...searchConfig,
                        category: event.target.value,
                      })
                    }
                    placeholder={t('dashboard.searchPanel.businessCategoryPlaceholder')}
                    className="w-full border-none outline-none"
                    style={{
                      width: '100%',
                      borderRadius: '10px',
                      border: 'none',
                      background: '#1e293b',
                      color: '#e2e8f0',
                      minHeight: '44px',
                      padding: '12px 14px 12px 40px',
                      fontSize: '16px',
                      lineHeight: '20px',
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="business-type"
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: '#94a3b8' }}
                >
                  {t('dashboard.searchPanel.businessTypeLabel')}
                </label>
                <DashboardSelect
                  id="business-type"
                  value={normalizedBusinessTypeValue}
                  onValueChange={setBusinessType}
                  triggerClassName="border-none px-4 py-3 text-sm"
                  triggerStyleOverride={{
                    border: 'none',
                    borderRadius: '10px',
                    backgroundColor: '#1e293b',
                    color: '#e2e8f0',
                    minHeight: '44px',
                  }}
                  contentStyleOverride={{
                    maxHeight: '196px',
                    overflowY: 'auto',
                    border: '1px solid rgba(30, 41, 59, 0.95)',
                    backgroundColor: '#0f172a',
                  }}
                  options={[
                    { value: noBusinessTypeValue, label: t('dashboard.searchPanel.selectBusinessType') },
                    { value: AVAILABLE_BUSINESS_TYPE, label: 'Web Agency' },
                    { value: '__more_to_come__', label: 'More to come', disabled: true },
                  ]}
                />
                <p
                  className="italic text-slate-500"
                  style={{ marginTop: '8px', fontSize: '11px', lineHeight: 1.35 }}
                >
                  {t('dashboard.searchPanel.businessTypeHint')}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="max-w-md space-y-2">
                <label
                  htmlFor="search-source"
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: '#94a3b8' }}
                >
                  {t('dashboard.searchPanel.searchSourceLabel')}
                </label>
                <DashboardSelect
                  id="search-source"
                  value={searchConfig.searchSource || noSearchSourceValue}
                  onValueChange={(nextValue) => {
                    if (nextValue === 'linkedin' && isLinkedInLocked) {
                      return;
                    }

                    onUpdateSearchConfig({
                      ...searchConfig,
                      searchSource:
                        nextValue === noSearchSourceValue
                          ? ''
                          : (nextValue as Exclude<SearchConfiguration['searchSource'], ''>),
                    });
                  }}
                  triggerClassName="border-none px-4 py-3 text-sm"
                  triggerStyleOverride={{
                    border: 'none',
                    borderRadius: '10px',
                    backgroundColor: '#1e293b',
                    color: '#e2e8f0',
                    minHeight: '44px',
                  }}
                  contentStyleOverride={{
                    border: '1px solid rgba(30, 41, 59, 0.95)',
                    backgroundColor: '#0f172a',
                  }}
                  options={[
                    {
                      value: noSearchSourceValue,
                      label: t('dashboard.searchPanel.selectSearchSource'),
                    },
                    ...SEARCH_SOURCE_OPTIONS.map((option) => ({
                      value: option.value,
                      label: t(option.labelKey),
                      disabled: option.value === 'linkedin' && isLinkedInLocked,
                    })),
                  ]}
                />
              </div>

              {isLinkedInLocked ? (
                <div
                  className="rounded-xl border p-4"
                  style={{
                    borderColor: 'rgba(60, 131, 246, 0.25)',
                    background: 'rgba(60, 131, 246, 0.06)',
                  }}
                >
                  <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                    <div className="flex items-center gap-4">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-full"
                        style={{ background: 'rgba(60, 131, 246, 0.2)', color: '#3c83f6' }}
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{
                            fontSize: 20,
                            fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 24',
                          }}
                        >
                          lock
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-100">{t('dashboard.searchPanel.premiumFeatureTitle')}</p>
                        <p className="text-xs text-slate-400">{t('dashboard.searchPanel.linkedinRequiresPro')}</p>
                      </div>
                    </div>
                    {onNavigateBilling ? (
                      <button
                        type="button"
                        onClick={onNavigateBilling}
                        className="w-full rounded-lg px-4 py-2 text-xs font-bold text-white transition-all md:w-auto"
                        style={{
                          background: '#3c83f6',
                          boxShadow: '0 8px 24px rgba(60, 131, 246, 0.22)',
                        }}
                        onMouseEnter={(event) => {
                          event.currentTarget.style.background = '#2d74e5';
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.background = '#3c83f6';
                        }}
                      >
                        {t('dashboard.searchPanel.upgradeCta')}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-4 border-t pt-4" style={{ borderColor: 'rgba(30, 41, 59, 0.9)' }}>
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {t('dashboard.searchPanel.problemCategoriesLabel')}
                  </p>
                  <button
                    type="button"
                    onClick={openProblemGuideModal}
                    className="text-[10px] font-bold uppercase transition-colors"
                    style={{ color: '#3c83f6' }}
                  >
                    {t('dashboard.searchPanel.problemCategoriesMoreInfo')}
                  </button>
                </div>

                {!isLinkedInSource ? (
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={selectAllProblemCategories}
                      disabled={!searchConfig.businessType || activeProblemCategories.length === 0}
                      className="text-[10px] font-bold uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                      style={{ color: '#94a3b8' }}
                    >
                      {t('dashboard.searchPanel.selectAll')}
                    </button>
                    <button
                      type="button"
                      onClick={unselectAllProblemCategories}
                      disabled={!searchConfig.businessType || searchConfig.problemCategoriesSelected.length === 0}
                      className="text-[10px] font-bold uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                      style={{ color: '#94a3b8' }}
                    >
                      {t('dashboard.searchPanel.unselectAll')}
                    </button>
                  </div>
                ) : null}
              </div>

              <p className="text-xs text-slate-500">{t('dashboard.searchPanel.problemCategoriesOneLine')}</p>

              {isLinkedInSource ? (
                <div
                  className="flex items-center justify-center rounded-lg border border-dashed p-6 text-center"
                  style={{
                    borderColor: 'rgba(71, 85, 105, 0.9)',
                    background: 'rgba(15, 23, 42, 0.45)',
                  }}
                >
                  <div className="max-w-xs">
                    <span
                      className="material-symbols-outlined mb-2 block"
                      style={{
                        fontSize: 20,
                        color: '#94a3b8',
                        fontVariationSettings: '"FILL" 0, "wght" 450, "GRAD" 0, "opsz" 24',
                      }}
                    >
                      info
                    </span>
                    <p className="text-sm text-slate-400">
                      {t('dashboard.searchPanel.linkedinProblemCategoriesUnavailable')}
                    </p>
                  </div>
                </div>
              ) : searchConfig.businessType ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeProblemCategories.map((problemCategory) => {
                    const isSelected = searchConfig.problemCategoriesSelected.includes(problemCategory);

                    return (
                      <label
                        key={problemCategory}
                        className="group relative flex cursor-pointer items-start gap-3 rounded-lg p-3 transition-colors"
                        style={{
                          border: isSelected
                            ? '1px solid rgba(60, 131, 246, 0.4)'
                            : '1px solid rgba(30, 41, 59, 0.9)',
                          background: isSelected ? 'rgba(60, 131, 246, 0.12)' : 'rgba(15, 23, 42, 0.36)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleProblemCategory(problemCategory)}
                          className="peer"
                          style={{
                            position: 'absolute',
                            opacity: 0,
                            width: 0,
                            height: 0,
                            pointerEvents: 'none',
                          }}
                        />

                        <span
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border"
                          style={{
                            borderColor: isSelected ? 'rgba(96, 165, 250, 0.75)' : 'rgba(148, 163, 184, 0.35)',
                            background: isSelected ? 'rgba(60, 131, 246, 0.22)' : 'rgba(15, 23, 42, 0.55)',
                            color: isSelected ? '#bfdbfe' : 'transparent',
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>

                        <span className="text-sm text-slate-200">{tm('problemCategories', problemCategory)}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="flex items-center justify-center rounded-lg border border-dashed p-6 text-center"
                  style={{
                    borderColor: 'rgba(71, 85, 105, 0.9)',
                    background: 'rgba(15, 23, 42, 0.45)',
                  }}
                >
                  <div className="max-w-xs">
                    <span
                      className="material-symbols-outlined mb-2 block"
                      style={{
                        fontSize: 20,
                        color: '#94a3b8',
                        fontVariationSettings: '"FILL" 0, "wght" 450, "GRAD" 0, "opsz" 24',
                      }}
                    >
                      info
                    </span>
                    <p className="text-sm text-slate-400">{t('dashboard.searchPanel.selectBusinessTypeFirst')}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="max-w-xs space-y-2">
              <label
                htmlFor="search-max-results"
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: '#94a3b8' }}
              >
                {t('dashboard.searchPanel.expectedResultsLabel')}
              </label>
              <input
                id="search-max-results"
                type="number"
                min={20}
                max={maxResultsUpperBound}
                value={maxResultsDraft}
                onChange={(event) => setMaxResults(event.target.value)}
                onBlur={commitMaxResults}
                disabled={isTrialingLeadSearch}
                className="w-full border-none outline-none"
                style={{
                  width: '100%',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#1e293b',
                  color: '#e2e8f0',
                  minHeight: '44px',
                  padding: '12px 14px',
                  fontSize: '16px',
                  lineHeight: '20px',
                }}
              />
              <p
                className="italic text-slate-500"
                style={{ marginTop: '8px', fontSize: '11px', lineHeight: 1.35 }}
              >
                {isTrialingLeadSearch
                  ? t('dashboard.searchPanel.expectedResultsRangeTrial')
                  : t('dashboard.searchPanel.expectedResultsRange')}
              </p>
            </div>

            {shouldShowReliabilityTips ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div
                  className="rounded-xl border p-6"
                  style={{
                    borderColor: 'rgba(30, 41, 59, 0.95)',
                    background: 'rgba(30, 41, 59, 0.35)',
                  }}
                >
                  <div className="mb-4 flex items-center gap-2">
                    <span
                      className="material-symbols-outlined"
                      style={{
                        fontSize: 18,
                        color: '#3c83f6',
                        fontVariationSettings: '"FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24',
                      }}
                    >
                      {isGoogleMapsSource ? 'tips_and_updates' : 'groups'}
                    </span>
                    <h4
                      className="text-sm font-bold uppercase tracking-wide"
                      style={{ color: '#cbd5e1' }}
                    >
                      {t('dashboard.searchPanel.googleMapsTipsTitle')}
                    </h4>
                  </div>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                      <span
                        className="material-symbols-outlined mt-0.5"
                        style={{
                          fontSize: 14,
                          color: '#22c55e',
                          fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 20',
                        }}
                      >
                        check_circle
                      </span>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {t('dashboard.searchPanel.reliabilityTipsGoogleMapsLine1')}
                      </p>
                    </li>
                    <li className="flex items-start gap-3">
                      <span
                        className="material-symbols-outlined mt-0.5"
                        style={{
                          fontSize: 14,
                          color: '#22c55e',
                          fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 20',
                        }}
                      >
                        check_circle
                      </span>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {t('dashboard.searchPanel.reliabilityTipsGoogleMapsLine2')}
                      </p>
                    </li>
                    <li className="flex items-start gap-3">
                      <span
                        className="material-symbols-outlined mt-0.5"
                        style={{
                          fontSize: 14,
                          color: '#22c55e',
                          fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 20',
                        }}
                      >
                        check_circle
                      </span>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {t('dashboard.searchPanel.reliabilityTipsGoogleMapsLine3')}
                      </p>
                    </li>
                  </ul>
                </div>

                <div
                  className="rounded-xl border p-6"
                  style={{
                    borderColor: 'rgba(30, 41, 59, 0.95)',
                    background: 'rgba(30, 41, 59, 0.35)',
                  }}
                >
                  <div className="mb-4 flex items-center gap-2">
                    <span
                      className="material-symbols-outlined"
                      style={{
                        fontSize: 18,
                        color: '#3c83f6',
                        fontVariationSettings: '"FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24',
                      }}
                    >
                      groups
                    </span>
                    <h4
                      className="text-sm font-bold uppercase tracking-wide"
                      style={{ color: '#cbd5e1' }}
                    >
                      {t('dashboard.searchPanel.linkedinTipsTitle')}
                    </h4>
                  </div>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                      <span
                        className="material-symbols-outlined mt-0.5"
                        style={{
                          fontSize: 14,
                          color: '#22c55e',
                          fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 20',
                        }}
                      >
                        check_circle
                      </span>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {t('dashboard.searchPanel.reliabilityTipsLinkedInLine1')}
                      </p>
                    </li>
                    <li className="flex items-start gap-3">
                      <span
                        className="material-symbols-outlined mt-0.5"
                        style={{
                          fontSize: 14,
                          color: '#22c55e',
                          fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 20',
                        }}
                      >
                        check_circle
                      </span>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {t('dashboard.searchPanel.reliabilityTipsLinkedInLine2')}
                      </p>
                    </li>
                    <li className="flex items-start gap-3">
                      <span
                        className="material-symbols-outlined mt-0.5"
                        style={{
                          fontSize: 14,
                          color: '#22c55e',
                          fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 20',
                        }}
                      >
                        check_circle
                      </span>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {t('dashboard.searchPanel.reliabilityTipsLinkedInLine3')}
                      </p>
                    </li>
                  </ul>
                </div>
              </div>
            ) : null}
          </div>

          <div
            className="border-t px-8 py-6"
            style={{
              borderColor: 'rgba(30, 41, 59, 0.95)',
              background: 'rgba(30, 41, 59, 0.16)',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div style={{ minHeight: '18px' }}>
                {missingSelectionWarning && !isRunningSearch ? (
                  <p className="text-xs text-amber-300">{missingSelectionWarning}</p>
                ) : null}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginLeft: 'auto' }}>
                {!isRunningSearch ? (
                  <button
                    type="button"
                    onClick={onSaveSearch}
                    disabled={isSavingSearch}
                    className="inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-70"
                    style={{ color: '#cbd5e1', minHeight: '44px' }}
                    onMouseEnter={(event) => {
                      event.currentTarget.style.background = 'rgba(51, 65, 85, 0.6)';
                    }}
                    onMouseLeave={(event) => {
                      event.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{
                        fontSize: 18,
                        fontVariationSettings: '"FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24',
                      }}
                    >
                      save
                    </span>
                    {isSavingSearch ? 'Saving...' : t('dashboard.searchPanel.saveSearch')}
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => onRunSearch()}
                  disabled={!canRunSearch}
                  className="inline-flex items-center justify-center gap-2 rounded-lg px-8 py-2.5 text-sm font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-70"
                  style={{
                    minHeight: '48px',
                    minWidth: '168px',
                    borderRadius: '14px',
                    background: '#3c83f6',
                    boxShadow: '0 8px 24px rgba(60, 131, 246, 0.22)',
                  }}
                  onMouseEnter={(event) => {
                    if (!canRunSearch) {
                      return;
                    }
                    event.currentTarget.style.background = '#2d74e5';
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.background = '#3c83f6';
                  }}
                >
                  {isRunningSearch ? (
                    <>
                      <Loader2
                        className="h-4 w-4"
                        style={{ animation: 'searchLoaderSpin 900ms linear infinite' }}
                      />
                      <span>{t('dashboard.searchPanel.runningSearch')}</span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-white/90"
                          style={{ animation: 'searchDotPulse 900ms ease-in-out infinite', animationDelay: '-180ms' }}
                        />
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-white/90"
                          style={{ animation: 'searchDotPulse 900ms ease-in-out infinite', animationDelay: '-90ms' }}
                        />
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-white/90"
                          style={{ animation: 'searchDotPulse 900ms ease-in-out infinite' }}
                        />
                      </span>
                    </>
                  ) : (
                    <>
                      <span
                        className="material-symbols-outlined"
                        style={{
                          fontSize: 18,
                          fontVariationSettings: '"FILL" 0, "wght" 500, "GRAD" 0, "opsz" 24',
                        }}
                      >
                        rocket_launch
                      </span>
                      <span>{t('dashboard.searchPanel.runSearch')}</span>
                    </>
                  )}
                </button>

                {isRunningSearch ? (
                  <button
                    type="button"
                    onClick={onCancelSearch}
                    className="inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium transition-colors"
                    style={{
                      minHeight: '44px',
                      borderColor: 'rgba(252, 165, 165, 0.45)',
                      backgroundColor: 'rgba(239, 68, 68, 0.18)',
                      color: 'rgb(254, 226, 226)',
                    }}
                  >
                    <span
                      className="inline-block h-2 w-2 rounded-full bg-red-300"
                      style={{ animation: 'searchDotPulse 900ms ease-in-out infinite' }}
                    />
                    {t('dashboard.searchPanel.cancelSearch')}
                  </button>
                ) : null}
              </div>
            </div>

            {isRunningSearch ? (
              <div className="mt-3 flex items-center justify-end gap-2 text-sm text-blue-200">
                <span
                  className="h-2 w-2 rounded-full bg-blue-400"
                  style={{ animation: 'searchDotPulse 1s ease-in-out infinite' }}
                />
                <span>{loadingSteps[loadingStepIndex]}</span>
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      <Dialog open={isGuideModalOpen} onOpenChange={onGuideModalOpenChange}>
        <DialogContent
          className="border border-blue-300/25 bg-slate-950 p-0 text-white"
          style={{
            maxWidth: '820px',
            background:
              'linear-gradient(145deg, rgba(29, 78, 216, 0.20), rgba(15, 23, 42, 0.96) 42%, rgba(76, 29, 149, 0.20))',
            boxShadow:
              '0 0 0 1px rgba(56, 189, 248, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 24px 56px rgba(2, 6, 23, 0.45)',
          }}
        >
          <DialogHeader className="border-b border-white/10 px-6 pb-5 pt-5">
            <DialogTitle className="text-2xl text-white" style={{ marginTop: '20px', fontSize: '1.95rem' }}>
              {t('dashboard.searchPanel.guideModalTitle')}
            </DialogTitle>
            <p className="text-sm text-gray-300" style={{ marginTop: '8px' }}>
              {t('dashboard.searchPanel.guideModalSubtitle')}
            </p>
          </DialogHeader>
          <div className="overflow-y-auto p-6" style={{ maxHeight: '62vh' }}>
            <div className="space-y-4">
              {searchGuideSteps.map((guideStep) => (
                <div
                  key={guideStep.step}
                  className="rounded-xl border"
                  style={{
                    borderColor: guideStep.borderColor,
                    background: guideStep.accentBackground,
                    boxShadow:
                      'inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 12px 28px rgba(2, 6, 23, 0.28)',
                  }}
                >
                  <div className="p-4">
                    <div
                      className="inline-flex h-8 min-w-8 items-center justify-center rounded-full px-3 text-xs font-semibold text-white"
                      style={{
                        background: guideStep.badgeBackground,
                        boxShadow: '0 0 20px rgba(59, 130, 246, 0.22)',
                      }}
                    >
                      {guideStep.step}
                    </div>
                    <p className="text-base font-semibold text-white" style={{ marginTop: '10px' }}>
                      {guideStep.title}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-gray-200">{guideStep.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isProblemGuideModalOpen} onOpenChange={setIsProblemGuideModalOpen}>
        <DialogContent
          className="border border-blue-300/25 bg-slate-950 p-0 text-white"
          style={{
            maxWidth: '820px',
            background:
              'linear-gradient(145deg, rgba(29, 78, 216, 0.20), rgba(15, 23, 42, 0.96) 42%, rgba(76, 29, 149, 0.20))',
            boxShadow:
              '0 0 0 1px rgba(56, 189, 248, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 24px 56px rgba(2, 6, 23, 0.45)',
          }}
        >
          <DialogHeader className="border-b border-white/10 px-6 pb-5 pt-5">
            <DialogTitle className="text-2xl text-white" style={{ marginTop: '20px', fontSize: '1.95rem' }}>
              {t('dashboard.searchPanel.problemGuideModalTitle')}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto p-6" style={{ maxHeight: '62vh' }}>
            <div className="space-y-4">
              {[
                {
                  step: '1',
                  title: t('dashboard.searchPanel.problemGuideStep1Title'),
                  description: t('dashboard.searchPanel.problemGuideStep1Description'),
                  borderColor: 'rgba(59, 130, 246, 0.35)',
                  badgeBackground:
                    'linear-gradient(135deg, rgba(59, 130, 246, 0.95), rgba(96, 165, 250, 0.95))',
                  accentBackground:
                    'linear-gradient(155deg, rgba(59, 130, 246, 0.18), rgba(15, 23, 42, 0.55))',
                },
                {
                  step: '2',
                  title: t('dashboard.searchPanel.problemGuideStep2Title'),
                  description: t('dashboard.searchPanel.problemGuideStep2Description'),
                  borderColor: 'rgba(168, 85, 247, 0.35)',
                  badgeBackground:
                    'linear-gradient(135deg, rgba(168, 85, 247, 0.95), rgba(139, 92, 246, 0.95))',
                  accentBackground:
                    'linear-gradient(155deg, rgba(168, 85, 247, 0.18), rgba(15, 23, 42, 0.55))',
                },
                {
                  step: '3',
                  title: t('dashboard.searchPanel.problemGuideStep3Title'),
                  description: t('dashboard.searchPanel.problemGuideStep3Description'),
                  borderColor: 'rgba(34, 211, 238, 0.35)',
                  badgeBackground:
                    'linear-gradient(135deg, rgba(34, 211, 238, 0.95), rgba(59, 130, 246, 0.95))',
                  accentBackground:
                    'linear-gradient(155deg, rgba(34, 211, 238, 0.18), rgba(15, 23, 42, 0.55))',
                },
              ].map((guideStep) => (
                <div
                  key={guideStep.step}
                  className="rounded-xl border"
                  style={{
                    borderColor: guideStep.borderColor,
                    background: guideStep.accentBackground,
                    boxShadow:
                      'inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 12px 28px rgba(2, 6, 23, 0.28)',
                  }}
                >
                  <div className="p-4">
                    <div
                      className="inline-flex h-8 min-w-8 items-center justify-center rounded-full px-3 text-xs font-semibold text-white"
                      style={{
                        background: guideStep.badgeBackground,
                        boxShadow: '0 0 20px rgba(59, 130, 246, 0.22)',
                      }}
                    >
                      {guideStep.step}
                    </div>
                    <p className="text-base font-semibold text-white" style={{ marginTop: '10px' }}>
                      {guideStep.title}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-gray-200">{guideStep.description}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-sm leading-relaxed text-cyan-100" style={{ marginTop: '10px' }}>
              {t('dashboard.searchPanel.guideConclusion')}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
