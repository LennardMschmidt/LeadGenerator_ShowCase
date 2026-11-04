import { useI18n } from '../../i18n';
import { LeadTier } from './types';

interface TierOverviewCardsProps {
  counts: Record<LeadTier, number>;
  totalLeads: number;
  activeTier: LeadTier | 'All';
  onSelectTier: (tier: LeadTier | 'All') => void;
  maxFoundNotice?: string | null;
}

const getTierTitleKey = (tier: LeadTier): string => {
  if (tier === 'Tier 1') {
    return 'dashboard.tierCards.tier1Title';
  }

  if (tier === 'Tier 2') {
    return 'dashboard.tierCards.tier2Title';
  }

  return 'dashboard.tierCards.tier3Title';
};

const getTierSubtitleKey = (tier: LeadTier): string => {
  if (tier === 'Tier 1') {
    return 'dashboard.tierCards.tier1Subtitle';
  }

  if (tier === 'Tier 2') {
    return 'dashboard.tierCards.tier2Subtitle';
  }

  return 'dashboard.tierCards.tier3Subtitle';
};

const getTierDefinitionKey = (tier: LeadTier): string => {
  if (tier === 'Tier 1') {
    return 'dashboard.tierCards.tier1Definition';
  }

  if (tier === 'Tier 2') {
    return 'dashboard.tierCards.tier2Definition';
  }

  return 'dashboard.tierCards.tier3Definition';
};

export function TierOverviewCards({
  counts,
  totalLeads,
  activeTier,
  onSelectTier,
  maxFoundNotice,
}: TierOverviewCardsProps) {
  const { t } = useI18n();
  const tiers: LeadTier[] = ['Tier 1', 'Tier 2', 'Tier 3'];
  const tierStyles: Record<
    LeadTier,
    {
      titleColor: string;
      subtitleColor: string;
      borderColor: string;
      icon: string;
      iconColor: string;
      iconBackground: string;
      trendValue: string;
      trendPositive: boolean;
    }
  > = {
    'Tier 1': {
      titleColor: '#c4b5fd',
      subtitleColor: 'rgba(233, 213, 255, 0.92)',
      borderColor: 'rgba(168, 85, 247, 0.55)',
      icon: 'star',
      iconColor: '#3c83f6',
      iconBackground: 'rgba(60, 131, 246, 0.12)',
      trendValue: '+12%',
      trendPositive: true,
    },
    'Tier 2': {
      titleColor: '#93c5fd',
      subtitleColor: 'rgba(191, 219, 254, 0.92)',
      borderColor: 'rgba(59, 130, 246, 0.55)',
      icon: 'verified',
      iconColor: '#60a5fa',
      iconBackground: 'rgba(96, 165, 250, 0.12)',
      trendValue: '+5%',
      trendPositive: true,
    },
    'Tier 3': {
      titleColor: '#67e8f9',
      subtitleColor: 'rgba(165, 243, 252, 0.92)',
      borderColor: 'rgba(34, 211, 238, 0.55)',
      icon: 'person',
      iconColor: '#94a3b8',
      iconBackground: 'rgba(148, 163, 184, 0.12)',
      trendValue: '-2%',
      trendPositive: false,
    },
  };

  return (
    <div className="space-y-4">
      <section
        className="grid gap-6"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}
      >
        {tiers.map((tier) => {
          const isActive = activeTier === tier;
          const tierStyle = tierStyles[tier];

          return (
            <button
              key={tier}
              type="button"
              onClick={() => onSelectTier(isActive ? 'All' : tier)}
              className="group flex flex-col gap-4 rounded-2xl border p-6 transition-all"
              style={{
                textAlign: 'left',
                borderColor: isActive ? tierStyle.borderColor : 'rgba(34, 49, 73, 0.95)',
                background: 'rgba(24, 35, 52, 0.78)',
                boxShadow: isActive
                  ? `0 0 0 1px ${tierStyle.borderColor}, 0 0 28px ${tierStyle.borderColor.replace('0.55', '0.35')}`
                  : 'none',
                cursor: 'pointer',
                minHeight: '250px',
              }}
              onMouseEnter={(event) => {
                if (isActive) {
                  return;
                }
                event.currentTarget.style.borderColor = 'rgba(60, 131, 246, 0.4)';
              }}
              onMouseLeave={(event) => {
                if (isActive) {
                  return;
                }
                event.currentTarget.style.borderColor = 'rgba(34, 49, 73, 0.95)';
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
                    color: tierStyle.trendPositive ? '#34d399' : '#fb923c',
                    background: tierStyle.trendPositive
                      ? 'rgba(16, 185, 129, 0.12)'
                      : 'rgba(251, 146, 60, 0.12)',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 14, lineHeight: 1 }}>
                    {tierStyle.trendPositive ? 'trending_up' : 'trending_down'}
                  </span>
                  {tierStyle.trendValue}
                </span>
              </div>

              <p className="text-sm" style={{ color: tierStyle.subtitleColor }}>
                {t(getTierSubtitleKey(tier))}
              </p>
              <p
                className="text-sm leading-relaxed"
                style={{ color: tierStyle.subtitleColor }}
              >
                {t(getTierDefinitionKey(tier))}
              </p>

              <p className="text-sm" style={{ marginTop: '4px', color: tierStyle.titleColor }}>
                {t(getTierTitleKey(tier))}
              </p>

              <div style={{ marginTop: '4px' }}>
                <p
                  className="text-3xl font-bold text-slate-100"
                  style={{ fontSize: '48px', lineHeight: 1.05 }}
                >
                  {counts[tier].toLocaleString()}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-gray-400">
                {t('dashboard.tierCards.infoPopulate')}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-gray-400">
                {t('dashboard.tierCards.infoFilter')}
              </p>
            </button>
          );
        })}
      </section>

      <div>
        <p className="text-sm text-gray-400">
          {t('dashboard.tierCards.totalLeads')}:{' '}
          <span className="font-semibold text-white">{totalLeads}</span>
        </p>
        {maxFoundNotice ? <p className="mt-1 text-xs text-amber-300">{maxFoundNotice}</p> : null}
      </div>
    </div>
  );
}
