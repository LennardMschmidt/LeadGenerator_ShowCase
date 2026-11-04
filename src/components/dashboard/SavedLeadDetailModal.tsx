import { type CSSProperties, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Copy,
  ExternalLink,
  Globe,
  Link as LinkIcon,
  Linkedin,
  Loader2,
  Mail,
  MapPinned,
  Phone,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { toFriendlyErrorFromUnknown, toFriendlyErrorMessage } from '../../lib/errorMessaging';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { AppAlertToast } from '../ui/AppAlertToast';
import { DashboardSelect } from './DashboardSelect';
import { STATUS_VISUALS, TIER_BADGE_STYLES } from './leadVisuals';
import { STATUS_OPTIONS } from './mockData';
import { WebsiteAnalysisModal } from './WebsiteAnalysisModal';
import { LeadStatus, SavedLead } from './types';
import type { AiContactSuggestionChannel } from './api';

const MODAL_OVERLAY_STYLE: CSSProperties = {
  backgroundColor: 'rgba(2, 6, 23, 0.64)',
  backdropFilter: 'blur(6px)',
  WebkitBackdropFilter: 'blur(6px)',
};

const MODAL_CONTENT_STYLE: CSSProperties = {
  width: 'min(1320px, calc(100vw - 3rem))',
  maxHeight: '92vh',
  overflow: 'hidden',
  padding: 0,
  border: '1px solid rgba(255, 255, 255, 0.14)',
  borderRadius: '1.5rem',
  color: '#F8FAFC',
  background:
    'radial-gradient(120% 160% at 0% 0%, rgba(59, 130, 246, 0.18) 0%, rgba(11, 16, 32, 0.96) 42%), linear-gradient(145deg, rgba(18, 21, 33, 0.98), rgba(11, 16, 32, 0.98))',
  boxShadow: '0 32px 92px rgba(2, 6, 23, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
};

const MODAL_SCROLL_AREA_STYLE: CSSProperties = {
  maxHeight: '92vh',
  overflowY: 'auto',
  overflowX: 'hidden',
  padding: '1.6rem',
};

const MODAL_STACK_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '1.25rem',
};

const SECTION_CARD_STYLE: CSSProperties = {
  borderRadius: '1.1rem',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.07), rgba(255, 255, 255, 0.03))',
  boxShadow: '0 14px 42px rgba(2, 6, 23, 0.32)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  padding: '1.5rem',
};

const SECTION_LABEL_STYLE: CSSProperties = {
  fontSize: '0.75rem',
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: '#94A3B8',
  marginBottom: '0.9rem',
  fontWeight: 600,
};

const SECTION_TITLE_STYLE: CSSProperties = {
  fontSize: '1.15rem',
  lineHeight: 1.25,
  fontWeight: 650,
  color: '#F8FAFC',
};

const ANALYSIS_PANEL_STYLE: CSSProperties = {
  marginTop: '1rem',
  borderRadius: '0.95rem',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  background: 'rgba(15, 23, 42, 0.48)',
  padding: '0.9rem 1rem',
};

const CONTACT_GRID_STYLE: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
  gap: '1.25rem',
};

const CONTACT_CARD_BASE_STYLE: CSSProperties = {
  border: '1px solid rgba(148, 163, 184, 0.42)',
  backgroundColor: 'rgba(255, 255, 255, 0.09)',
  boxShadow: '0 10px 24px rgba(15, 23, 42, 0.28)',
  transform: 'translateY(0)',
  transition: 'background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease',
  borderRadius: '0.9rem',
  minHeight: '4.25rem',
  padding: '0.75rem 0.95rem',
};

const CHANNEL_ICON_BOX_STYLE: CSSProperties = {
  width: '2.25rem',
  height: '2.25rem',
  borderRadius: '0.7rem',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: '1px solid rgba(148, 163, 184, 0.25)',
  flexShrink: 0,
  marginRight: '15px',
};

const AI_PANEL_STYLE: CSSProperties = {
  borderRadius: '1rem',
  border: '1px solid rgba(34, 211, 238, 0.25)',
  background:
    'linear-gradient(145deg, rgba(15, 23, 42, 0.74), rgba(11, 16, 32, 0.74)), radial-gradient(110% 140% at 0% 0%, rgba(34, 211, 238, 0.14) 0%, rgba(0, 0, 0, 0) 45%)',
  padding: '1rem',
};

const AI_SUGGESTION_BOX_STYLE: CSSProperties = {
  marginTop: '0.85rem',
  borderRadius: '0.85rem',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  background: 'rgba(2, 6, 23, 0.48)',
  padding: '0.95rem',
};

const METADATA_GRID_STYLE: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
  gap: '0.85rem',
};

const METADATA_CARD_STYLE: CSSProperties = {
  borderRadius: '0.9rem',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  background: 'rgba(15, 23, 42, 0.42)',
  padding: '0.85rem 0.95rem',
};

const META_LABEL_STYLE: CSSProperties = {
  fontSize: '0.72rem',
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: '#64748B',
  marginBottom: '0.35rem',
  fontWeight: 600,
};

const ACCENT_BUTTON_BASE_STYLE: CSSProperties = {
  minHeight: '2.5rem',
  padding: '0.55rem 1rem',
  borderRadius: '0.8rem',
  border: '1px solid transparent',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.45rem',
  fontSize: '0.78rem',
  fontWeight: 600,
  lineHeight: 1.2,
  transition: 'transform 160ms ease, box-shadow 160ms ease, opacity 160ms ease, border-color 160ms ease, background 160ms ease',
};

const ACCENT_BUTTON_VARIANTS = {
  primary: {
    borderColor: 'rgba(125, 211, 252, 0.6)',
    background: 'linear-gradient(90deg, rgba(59, 130, 246, 0.92) 0%, rgba(168, 85, 247, 0.92) 100%)',
    color: '#ffffff',
    boxShadow: '0 10px 24px rgba(59, 130, 246, 0.34)',
  },
  secondary: {
    borderColor: 'rgba(148, 163, 184, 0.46)',
    background: 'rgba(15, 23, 42, 0.62)',
    color: '#e2e8f0',
    boxShadow: '0 8px 20px rgba(2, 6, 23, 0.34)',
  },
  danger: {
    borderColor: 'rgba(248, 113, 113, 0.58)',
    background: 'rgba(239, 68, 68, 0.2)',
    color: '#fee2e2',
    boxShadow: '0 8px 20px rgba(127, 29, 29, 0.3)',
  },
  selected: {
    borderColor: 'rgba(125, 211, 252, 0.72)',
    background: 'linear-gradient(90deg, rgba(59, 130, 246, 0.32), rgba(168, 85, 247, 0.3))',
    color: '#e0f2fe',
    boxShadow: '0 10px 24px rgba(59, 130, 246, 0.28)',
  },
} as const;

const AI_CONTACT_CHANNELS: Array<{
  channel: AiContactSuggestionChannel;
  labelKey: string;
}> = [
  { channel: 'email', labelKey: 'dashboard.savedLeads.detailModal.aiContact.channels.email' },
  { channel: 'linkedin', labelKey: 'dashboard.savedLeads.detailModal.aiContact.channels.linkedin' },
  { channel: 'phone', labelKey: 'dashboard.savedLeads.detailModal.aiContact.channels.phone' },
];

const NO_WEBSITE_PROBLEM_KEYS = new Set(['no website', 'no website linked']);

const copyToClipboard = async (value: string): Promise<boolean> => {
  if (!value.trim()) {
    return false;
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback below.
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  document.body.removeChild(textarea);
  return copied;
};

interface ParsedContactChannel {
  type: string;
  value: string;
}

interface SavedLeadDetailModalProps {
  lead: SavedLead | null;
  open: boolean;
  scoreDenominator: number;
  statusUpdating: boolean;
  deleting: boolean;
  canUseAiEvaluations?: boolean;
  websiteAnalysisLoading?: boolean;
  aiSummaryLoading?: boolean;
  aiContactSuggestionLoadingByChannel?: Partial<Record<AiContactSuggestionChannel, boolean>>;
  onClose: () => void;
  onStatusChange: (lead: SavedLead, status: LeadStatus) => void;
  onDelete: (savedLeadId: string) => void;
  onRunWebsiteAnalysis?: (lead: SavedLead) => Promise<void> | void;
  onRemoveWebsiteAnalysis?: (lead: SavedLead) => Promise<void> | void;
  onGenerateAiSummary?: (lead: SavedLead) => Promise<void> | void;
  onGenerateAiContactSuggestion?: (
    lead: SavedLead,
    channel: AiContactSuggestionChannel,
  ) => Promise<void> | void;
  hasPreviousLead?: boolean;
  hasNextLead?: boolean;
  onPreviousLead?: () => void;
  onNextLead?: () => void;
  onNavigateBilling?: () => void;
}

interface DirectLink {
  key: string;
  label: string;
  value: string;
  icon: typeof Globe;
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

const formatChannelDisplayValue = (type: string, value: string): string => {
  if (!value) {
    return value;
  }

  if (type === 'maps') {
    const mapsPathIndex = value.indexOf('/maps');
    if (mapsPathIndex !== -1) {
      return `${value.slice(0, mapsPathIndex + '/maps'.length)}...`;
    }
    return value.length > 42 ? `${value.slice(0, 42)}...` : value;
  }

  return value.length > 60 ? `${value.slice(0, 60)}...` : value;
};

const setInteractiveHoverState = (element: HTMLElement, isHover: boolean): void => {
  element.style.backgroundColor = isHover ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.09)';
  element.style.borderColor = isHover ? 'rgba(191, 219, 254, 0.72)' : 'rgba(148, 163, 184, 0.42)';
  element.style.boxShadow = isHover
    ? '0 14px 30px rgba(59, 130, 246, 0.22)'
    : '0 10px 24px rgba(15, 23, 42, 0.28)';
  element.style.transform = isHover ? 'translateY(-1px)' : 'translateY(0)';
};

type AccentButtonVariant = keyof typeof ACCENT_BUTTON_VARIANTS;

const getAccentButtonStyle = (variant: AccentButtonVariant): CSSProperties => ({
  ...ACCENT_BUTTON_BASE_STYLE,
  ...ACCENT_BUTTON_VARIANTS[variant],
});

const setAccentButtonHoverState = (element: HTMLElement, isHover: boolean, variant: AccentButtonVariant): void => {
  if (variant === 'danger') {
    element.style.background = isHover ? 'rgba(239, 68, 68, 0.3)' : 'rgba(239, 68, 68, 0.2)';
    element.style.borderColor = isHover ? 'rgba(252, 165, 165, 0.85)' : 'rgba(248, 113, 113, 0.58)';
    element.style.boxShadow = isHover
      ? '0 14px 30px rgba(127, 29, 29, 0.38)'
      : '0 8px 20px rgba(127, 29, 29, 0.3)';
    element.style.transform = isHover ? 'translateY(-1px)' : 'translateY(0)';
    return;
  }

  if (variant === 'secondary') {
    element.style.background = isHover ? 'rgba(30, 41, 59, 0.84)' : 'rgba(15, 23, 42, 0.62)';
    element.style.borderColor = isHover ? 'rgba(191, 219, 254, 0.72)' : 'rgba(148, 163, 184, 0.46)';
    element.style.boxShadow = isHover
      ? '0 12px 26px rgba(15, 23, 42, 0.45)'
      : '0 8px 20px rgba(2, 6, 23, 0.34)';
    element.style.transform = isHover ? 'translateY(-1px)' : 'translateY(0)';
    return;
  }

  if (variant === 'selected') {
    element.style.background = isHover
      ? 'linear-gradient(90deg, rgba(59, 130, 246, 0.4), rgba(168, 85, 247, 0.36))'
      : 'linear-gradient(90deg, rgba(59, 130, 246, 0.32), rgba(168, 85, 247, 0.3))';
    element.style.borderColor = isHover ? 'rgba(186, 230, 253, 0.88)' : 'rgba(125, 211, 252, 0.72)';
    element.style.boxShadow = isHover
      ? '0 14px 30px rgba(59, 130, 246, 0.36)'
      : '0 10px 24px rgba(59, 130, 246, 0.28)';
    element.style.transform = isHover ? 'translateY(-1px)' : 'translateY(0)';
    return;
  }

  element.style.background = isHover
    ? 'linear-gradient(90deg, rgba(59, 130, 246, 1) 0%, rgba(168, 85, 247, 1) 100%)'
    : 'linear-gradient(90deg, rgba(59, 130, 246, 0.92) 0%, rgba(168, 85, 247, 0.92) 100%)';
  element.style.borderColor = isHover ? 'rgba(186, 230, 253, 0.9)' : 'rgba(125, 211, 252, 0.6)';
  element.style.boxShadow = isHover
    ? '0 14px 30px rgba(59, 130, 246, 0.45)'
    : '0 10px 24px rgba(59, 130, 246, 0.34)';
  element.style.transform = isHover ? 'translateY(-1px)' : 'translateY(0)';
};

const toDisplayScore = (score: number, maxScore: number): number => {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 0;
  }
  const normalized = Math.max(0, Math.min(100, (score / maxScore) * 100));
  return Math.round(normalized);
};

const formatDateTime = (value: string): string => {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString();
};

const getChannelIconStyle = (channelType: string): CSSProperties => {
  if (channelType === 'email') {
    return {
      ...CHANNEL_ICON_BOX_STYLE,
      borderColor: 'rgba(96, 165, 250, 0.35)',
      background: 'linear-gradient(145deg, rgba(59, 130, 246, 0.22), rgba(168, 85, 247, 0.2))',
      color: '#bfdbfe',
    };
  }
  if (channelType === 'phone') {
    return {
      ...CHANNEL_ICON_BOX_STYLE,
      borderColor: 'rgba(52, 211, 153, 0.35)',
      background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.2), rgba(34, 211, 238, 0.2))',
      color: '#6ee7b7',
    };
  }
  if (channelType === 'linkedin') {
    return {
      ...CHANNEL_ICON_BOX_STYLE,
      borderColor: 'rgba(59, 130, 246, 0.35)',
      background: 'linear-gradient(145deg, rgba(37, 99, 235, 0.2), rgba(59, 130, 246, 0.2))',
      color: '#93c5fd',
    };
  }
  if (channelType === 'maps') {
    return {
      ...CHANNEL_ICON_BOX_STYLE,
      borderColor: 'rgba(251, 113, 133, 0.35)',
      background: 'linear-gradient(145deg, rgba(244, 63, 94, 0.2), rgba(251, 146, 60, 0.2))',
      color: '#fda4af',
    };
  }

  return {
    ...CHANNEL_ICON_BOX_STYLE,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    background: 'rgba(148, 163, 184, 0.18)',
    color: '#cbd5e1',
  };
};

export function SavedLeadDetailModal({
  lead,
  open,
  scoreDenominator,
  statusUpdating,
  deleting,
  canUseAiEvaluations = false,
  websiteAnalysisLoading = false,
  aiSummaryLoading = false,
  aiContactSuggestionLoadingByChannel,
  onClose,
  onStatusChange,
  onDelete,
  onRunWebsiteAnalysis,
  onRemoveWebsiteAnalysis,
  onGenerateAiSummary,
  onGenerateAiContactSuggestion,
  hasPreviousLead = false,
  hasNextLead = false,
  onPreviousLead,
  onNextLead,
  onNavigateBilling,
}: SavedLeadDetailModalProps) {
  const { t, tm } = useI18n();
  const [isWebsiteAnalysisOpen, setIsWebsiteAnalysisOpen] = useState(false);
  const [selectedAiChannel, setSelectedAiChannel] = useState<AiContactSuggestionChannel>('email');
  const [aiSuggestionError, setAiSuggestionError] = useState<string | null>(null);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const [copySuccessMessage, setCopySuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setSelectedAiChannel('email');
    setAiSuggestionError(null);
    setShowUpgradePrompt(false);
    setCopySuccessMessage(null);
  }, [lead?.savedLeadId]);

  if (!lead) {
    return null;
  }

  const selectedSuggestion =
    typeof lead.contactAiSuggestions?.[selectedAiChannel] === 'string'
      ? lead.contactAiSuggestions[selectedAiChannel]
      : '';
  const hasWebsiteAnalysis = !!lead.websiteAnalysis;
  const canGenerateWithoutWebsiteAnalysis = lead.problems.some((problem) =>
    NO_WEBSITE_PROBLEM_KEYS.has(problem.trim().toLowerCase()),
  );
  const isAiPlanLocked = !canUseAiEvaluations;
  const canGenerateAiContact =
    (hasWebsiteAnalysis || canGenerateWithoutWebsiteAnalysis) &&
    !isAiPlanLocked &&
    typeof onGenerateAiContactSuggestion === 'function';
  const anyAiContactSuggestionLoading = Object.values(aiContactSuggestionLoadingByChannel ?? {}).some(Boolean);
  const isSelectedAiChannelLoading = !!aiContactSuggestionLoadingByChannel?.[selectedAiChannel];

  const requestAiSuggestion = async () => {
    const channel = selectedAiChannel;
    if (isAiPlanLocked) {
      setAiSuggestionError(t('dashboard.savedLeads.aiUpgradeRequired'));
      setShowUpgradePrompt(true);
      return;
    }

    if (
      !onGenerateAiContactSuggestion ||
      (!hasWebsiteAnalysis && !canGenerateWithoutWebsiteAnalysis)
    ) {
      return;
    }

    setAiSuggestionError(null);
    setCopySuccessMessage(null);
    setShowUpgradePrompt(false);
    try {
      await onGenerateAiContactSuggestion(lead, channel);
      setCopySuccessMessage(null);
    } catch (error) {
      const message = toFriendlyErrorFromUnknown(
        error,
        t('dashboard.savedLeads.detailModal.aiContact.errors.default'),
      );
      setAiSuggestionError(message);
      if (/insufficient|remaining|token|limit|feature|plan/i.test(message)) {
        setShowUpgradePrompt(true);
      }
    }
  };

  const handleCopySuggestion = async () => {
    const copied = await copyToClipboard(selectedSuggestion);
    if (copied) {
      setAiSuggestionError(null);
      setCopySuccessMessage(t('dashboard.savedLeads.detailModal.aiContact.copySuccess'));
      return;
    }
    setAiSuggestionError(
      toFriendlyErrorMessage(t('dashboard.savedLeads.detailModal.aiContact.errors.copyFailed')),
    );
  };

  const directLinks = [
    lead.websiteUrl
      ? { key: 'website', label: t('leadCard.website'), value: lead.websiteUrl, icon: Globe }
      : null,
    lead.mapsUrl ? { key: 'maps', label: 'Maps', value: lead.mapsUrl, icon: MapPinned } : null,
    lead.reviewsUrl
      ? {
          key: 'reviews',
          label: t('dashboard.savedLeads.detailModal.reviews'),
          value: lead.reviewsUrl,
          icon: Star,
        }
      : null,
    lead.phone?.telUri
      ? { key: 'phone', label: t('leadCard.phone'), value: lead.phone.telUri, icon: Phone }
      : null,
  ].filter((item): item is DirectLink => item !== null);

  const displayScore = toDisplayScore(lead.score, scoreDenominator);
  const tierBadgeClassName =
    lead.tier === 'Tier 1'
      ? 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200'
      : lead.tier === 'Tier 2'
        ? 'border-sky-400/45 bg-sky-500/15 text-sky-200'
        : 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200';
  const mapsHref = lead.mapsUrl ? ensureUrlProtocol(lead.mapsUrl) : null;
  const mapQuery = lead.address?.full?.trim() || lead.location.trim() || lead.businessName.trim();
  const mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`;

  return (
    <>
      <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DialogContent
          overlayStyle={MODAL_OVERLAY_STYLE}
          hideCloseButton
          className="saved-lead-detail-modal overflow-hidden border border-slate-700/60 p-0 text-white"
          style={MODAL_CONTENT_STYLE}
        >
          <button
            type="button"
            onClick={onClose}
            className="saved-lead-detail-close"
            aria-label="Close"
          >
            <X className="h-8 w-8" />
          </button>

          <DialogHeader className="saved-lead-sr-only">
            <DialogTitle>{lead.businessName}</DialogTitle>
            <DialogDescription>{lead.category} • {lead.location}</DialogDescription>
          </DialogHeader>

          <header className="border-b border-slate-700/50 bg-slate-900/40 px-8 pb-6 pt-8">
            <div className="saved-lead-header-main">
              <div className="flex items-center gap-4">
                <div
                  className="flex items-center justify-center rounded-xl text-xl font-bold text-white shadow-lg"
                  style={{
                    width: '56px',
                    height: '56px',
                    background: 'linear-gradient(135deg, #3c83f6 0%, #1d4ed8 100%)',
                    boxShadow: '0 10px 24px rgba(60, 131, 246, 0.25)',
                  }}
                >
                  <Building2 className="h-7 w-7" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-100">{lead.businessName}</h1>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wider border ${tierBadgeClassName}`}
                    >
                      {tm('leadTierLabels', lead.tier)} ({tm('leadTiers', lead.tier)})
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                    <span>{lead.category}</span>
                    <span className="opacity-30">•</span>
                    <span>{lead.location}</span>
                  </p>
                </div>
              </div>

              <div className="saved-lead-header-controls">
                <div className="mr-2 flex flex-col items-end">
                  <span
                    className="font-bold uppercase text-slate-500"
                    style={{ fontSize: '10px', letterSpacing: '0.2em' }}
                  >
                    {t('dashboard.leadTable.score')}
                  </span>
                  <span className="text-2xl font-black italic" style={{ color: '#3c83f6' }}>
                    {displayScore}
                    <span className="ml-1 text-sm font-normal text-slate-400">/100</span>
                  </span>
                </div>
                <div style={{ minWidth: '190px' }}>
                  <DashboardSelect
                    value={lead.status}
                    onValueChange={(value) => onStatusChange(lead, value as LeadStatus)}
                    options={STATUS_OPTIONS.map((status) => ({
                      value: status,
                      label: tm('leadStatuses', status),
                    }))}
                    size="compact"
                    triggerClassName="text-sm font-semibold rounded-lg"
                    triggerStyleOverride={{
                      ...STATUS_VISUALS[lead.status].triggerStyle,
                      minWidth: '190px',
                      minHeight: '42px',
                      borderRadius: '0.65rem',
                      borderColor: 'rgba(59, 130, 246, 0.6)',
                      background:
                        'linear-gradient(90deg, rgba(59, 130, 246, 0.95) 0%, rgba(96, 165, 250, 0.95) 100%)',
                      color: '#ffffff',
                    }}
                    contentStyleOverride={{ minWidth: '190px' }}
                    getOptionClassName={(status) => STATUS_VISUALS[status as LeadStatus]?.optionClassName ?? ''}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onDelete(lead.savedLeadId)}
                  disabled={deleting}
                  className="saved-lead-trash-btn"
                  style={{ width: '52px', height: '52px' }}
                  title={t('dashboard.savedLeads.remove')}
                >
                  {deleting ? <Loader2 className="spin-loader h-5 w-5" /> : <Trash2 className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {statusUpdating ? (
              <p className="mt-4 text-sm text-slate-300">{t('dashboard.savedLeads.updatingStatus')}</p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {lead.websiteUrl ? (
                <span className="saved-head-chip">
                  <Globe className="h-4 w-4" style={{ color: '#3c83f6' }} />
                  <span className="max-w-[280px] truncate">{lead.websiteDisplay || lead.websiteUrl}</span>
                </span>
              ) : null}

              {lead.websiteAnalysis ? (
                <button
                  type="button"
                  onClick={() => setIsWebsiteAnalysisOpen(true)}
                  className="saved-head-btn"
                >
                  <Globe className="h-4 w-4" style={{ color: '#3c83f6' }} />
                  {t('dashboard.websiteAnalysis.view')}
                </button>
              ) : null}

              {(lead.websiteUrl || lead.websiteAnalysis) && onRunWebsiteAnalysis ? (
                <button
                  type="button"
                  onClick={() => {
                    void onRunWebsiteAnalysis(lead);
                  }}
                  disabled={websiteAnalysisLoading}
                  className="saved-head-btn"
                >
                  {websiteAnalysisLoading ? <Loader2 className="spin-loader h-4 w-4" /> : <Sparkles className="h-4 w-4" style={{ color: '#3c83f6' }} />}
                  {websiteAnalysisLoading
                    ? t('dashboard.websiteAnalysis.running')
                    : lead.websiteAnalysis
                      ? t('dashboard.websiteAnalysis.rerun')
                      : t('dashboard.websiteAnalysis.run')}
                </button>
              ) : null}

              {lead.websiteAnalysis && onRemoveWebsiteAnalysis ? null : null}
            </div>
          </header>

          <div className="saved-lead-detail-scroll flex-1 overflow-y-auto bg-slate-900/20">
            <div className="saved-lead-detail-grid">
              <div className="saved-lead-detail-left space-y-8">
                <section>
                  <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-100">
                    <AlertCircle className="h-5 w-5 text-red-400" />
                    {t('dashboard.savedLeads.detailModal.problemsAndReason')}
                  </h3>
                  <div className="mb-4 flex flex-wrap gap-2">
                    {lead.problems.length > 0 ? (
                      lead.problems.map((problem) => (
                        <span
                          key={`${lead.savedLeadId}-${problem}`}
                          className="rounded-full border border-red-400/20 bg-red-400/10 px-3 py-1 text-xs font-semibold text-red-300"
                        >
                          {tm('problemCategories', problem)}
                        </span>
                      ))
                    ) : (
                      <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                        {t('dashboard.savedLeads.detailModal.noProblemsDetected')}
                      </span>
                    )}
                  </div>
                  <div
                    className="rounded-xl p-5"
                    style={{
                      border: '1px solid rgba(60, 131, 246, 0.15)',
                      background: 'rgba(60, 131, 246, 0.05)',
                    }}
                  >
                    <h4 className="mb-2 text-sm font-bold uppercase tracking-wide" style={{ color: '#3c83f6' }}>
                      {t('leadCard.reasonTitle')}
                    </h4>
                    <p className="text-sm leading-relaxed text-slate-300">
                      {lead.explanation || t('common.notAvailable')}
                    </p>
                  </div>
                </section>

                <section>
                  <h3 className="mb-4 text-lg font-bold text-slate-100">{t('dashboard.savedLeads.detailModal.contactAndLinks')}</h3>
                  {lead.contactChannels.length > 0 ? (
                    <div className="saved-lead-contact-grid">
                      {lead.contactChannels.map((rawChannel) => {
                        const parsed = parseContactChannel(rawChannel);
                        const channelType = parsed.type.toLowerCase();
                        const value = parsed.value.trim();
                        const label =
                          channelType === 'email'
                            ? t('leadCard.email')
                            : channelType === 'phone'
                              ? t('leadCard.phone')
                              : channelType === 'website'
                                ? t('leadCard.website')
                                : channelType === 'maps'
                                  ? 'Maps'
                                  : channelType === 'linkedin'
                                    ? 'LinkedIn'
                                    : channelType
                                      ? channelType[0].toUpperCase() + channelType.slice(1)
                                      : t('dashboard.leadTable.contactFallback');

                        const Icon =
                          channelType === 'email'
                            ? Mail
                            : channelType === 'phone'
                              ? Phone
                              : channelType === 'website'
                                ? Globe
                                : channelType === 'maps'
                                  ? MapPinned
                                  : channelType === 'linkedin'
                                    ? Linkedin
                                    : LinkIcon;

                        const href =
                          channelType === 'email'
                            ? `mailto:${value}`
                            : channelType === 'phone'
                              ? `tel:${value.replace(/\s+/g, '')}`
                              : value
                                ? ensureUrlProtocol(value)
                                : undefined;
                        const displayValue = formatChannelDisplayValue(channelType, value);

                        const content = (
                          <>
                            <span className="saved-contact-icon rounded-lg bg-slate-700 p-2 text-slate-300 transition-colors">
                              <Icon className="h-5 w-5" />
                            </span>
                            <span className="min-w-0 truncate text-left">
                              <span className="block text-xs font-bold uppercase text-slate-500">{label}</span>
                              <span className="block truncate text-sm font-medium text-slate-100">
                                {displayValue || t('dashboard.leadTable.noValueProvided')}
                              </span>
                            </span>
                            <ExternalLink className="ml-auto h-4 w-4 text-slate-400" />
                          </>
                        );

                        if (!href) {
                          return (
                            <button
                              key={`${lead.savedLeadId}-${rawChannel}`}
                              type="button"
                              className="saved-contact-card group"
                            >
                              {content}
                            </button>
                          );
                        }

                        return (
                          <a
                            key={`${lead.savedLeadId}-${rawChannel}`}
                            href={href}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="saved-contact-card group"
                          >
                            {content}
                          </a>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-300">{t('common.notAvailable')}</p>
                  )}
                </section>

                <section>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 text-lg font-bold text-slate-100">
                      <Sparkles className="h-5 w-5" style={{ color: '#3c83f6' }} />
                      {t('dashboard.savedLeads.detailModal.aiContact.title')}
                    </h3>
                    <div className="flex rounded-lg bg-slate-800 p-1">
                      {AI_CONTACT_CHANNELS.map(({ channel, labelKey }) => {
                        const isSelected = selectedAiChannel === channel;
                        return (
                          <button
                            key={`${lead.savedLeadId}-ai-channel-${channel}`}
                            type="button"
                            disabled={
                              isAiPlanLocked ||
                              (!hasWebsiteAnalysis && !canGenerateWithoutWebsiteAnalysis) ||
                              anyAiContactSuggestionLoading
                            }
                            onClick={() => {
                              setSelectedAiChannel(channel);
                              setAiSuggestionError(null);
                              setCopySuccessMessage(null);
                            }}
                            className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                              isSelected ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                            } disabled:cursor-not-allowed disabled:opacity-55`}
                            style={isSelected ? { backgroundColor: '#3c83f6' } : undefined}
                            title={
                              isAiPlanLocked
                                ? t('dashboard.savedLeads.aiUpgradeRequired')
                                : !hasWebsiteAnalysis && !canGenerateWithoutWebsiteAnalysis
                                  ? t('dashboard.savedLeads.detailModal.aiContact.runWebsiteAnalysisFirst')
                                  : undefined
                            }
                          >
                            {t(labelKey)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="relative rounded-xl border border-slate-700 bg-slate-900/60 p-6">
                    <div
                      className="flex gap-2"
                      style={{
                        position: 'absolute',
                        right: '1rem',
                        top: '1rem',
                        zIndex: 3,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          void handleCopySuggestion();
                        }}
                        disabled={!selectedSuggestion}
                        className="rounded-lg bg-slate-800 p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isAiPlanLocked || !canGenerateAiContact || anyAiContactSuggestionLoading}
                        onClick={() => {
                          void requestAiSuggestion();
                        }}
                        title={
                          isAiPlanLocked
                            ? t('dashboard.savedLeads.aiUpgradeRequired')
                            : !hasWebsiteAnalysis && !canGenerateWithoutWebsiteAnalysis
                              ? t('dashboard.savedLeads.detailModal.aiContact.runWebsiteAnalysisFirst')
                              : undefined
                        }
                        className="rounded-lg bg-slate-800 p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSelectedAiChannelLoading ? (
                          <Loader2 className="spin-loader h-4 w-4" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {selectedSuggestion ? (
                      <p
                        className="text-sm italic leading-relaxed text-slate-300"
                        style={{ whiteSpace: 'pre-wrap', paddingRight: '5.5rem', minHeight: '5.5rem' }}
                      >
                        "{selectedSuggestion}"
                      </p>
                    ) : (
                      <p className="text-xs text-slate-300" style={{ paddingRight: '5.5rem', minHeight: '5.5rem' }}>
                        {t('dashboard.savedLeads.detailModal.aiContact.empty')}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isAiPlanLocked || !canGenerateAiContact || anyAiContactSuggestionLoading}
                    onClick={() => {
                      void requestAiSuggestion();
                    }}
                    title={
                      isAiPlanLocked
                        ? t('dashboard.savedLeads.aiUpgradeRequired')
                        : !hasWebsiteAnalysis && !canGenerateWithoutWebsiteAnalysis
                          ? t('dashboard.savedLeads.detailModal.aiContact.runWebsiteAnalysisFirst')
                          : undefined
                    }
                    className="saved-generate-btn mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-55"
                    style={{
                      backgroundColor: '#3c83f6',
                      boxShadow: '0 12px 24px rgba(60, 131, 246, 0.35)',
                    }}
                  >
                    {isSelectedAiChannelLoading ? <Loader2 className="spin-loader h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                    {isSelectedAiChannelLoading
                      ? 'Generating...'
                      : 'Generate'}
                  </button>

                  {copySuccessMessage ? (
                    <p className="mt-3 text-xs text-emerald-300">{copySuccessMessage}</p>
                  ) : null}

                  {isAiPlanLocked ? (
                    <div className="mt-3 rounded-lg border border-violet-400/35 bg-violet-500/15 px-3 py-2">
                      <p className="text-xs text-violet-100">{t('dashboard.savedLeads.aiUpgradeRequired')}</p>
                    </div>
                  ) : null}

                  {!hasWebsiteAnalysis && !canGenerateWithoutWebsiteAnalysis ? (
                    <div className="mt-3 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-2">
                      <p className="text-xs text-amber-200">
                        {t('dashboard.savedLeads.detailModal.aiContact.runWebsiteAnalysisFirst')}
                      </p>
                    </div>
                  ) : null}

                  {!hasWebsiteAnalysis && canGenerateWithoutWebsiteAnalysis ? (
                    <div className="mt-3 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-2">
                      <p className="text-xs text-cyan-100">
                        {t('dashboard.savedLeads.detailModal.aiContact.noWebsiteMode')}
                      </p>
                    </div>
                  ) : null}
                </section>
              </div>

              <div className="saved-lead-detail-right space-y-8">
                {mapsHref ? (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="saved-map-card"
                  >
                    <iframe
                      title={`Google Maps - ${lead.businessName}`}
                      src={mapsEmbedUrl}
                      className="saved-map-iframe"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                    <div
                      className="saved-map-label"
                      style={{ letterSpacing: '0.15em' }}
                    >
                      {lead.address?.full || lead.location}
                    </div>
                  </a>
                ) : (
                  <div className="flex h-48 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/50 text-sm text-slate-400">
                    {t('common.notAvailable')}
                  </div>
                )}

                {directLinks.length > 0 ? (
                  <div className="saved-side-block">
                    <h4
                      className="mb-4 text-xs font-black uppercase text-slate-500"
                      style={{ letterSpacing: '0.16em' }}
                    >
                      {t('dashboard.savedLeads.detailModal.contactAndLinks')}
                    </h4>
                    <div className="space-y-2">
                      {directLinks.map((link) => {
                        const Icon = link.icon;
                        return (
                          <a
                            key={`${lead.savedLeadId}-direct-${link.key}`}
                            href={link.key === 'phone' ? link.value : ensureUrlProtocol(link.value)}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="saved-direct-link"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Icon className="h-4 w-4" style={{ color: '#3c83f6' }} />
                              {link.label}
                            </span>
                            <ExternalLink className="h-4 w-4 text-slate-400" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="saved-side-block">
                  <div>
                    <h4
                      className="mb-4 text-xs font-black uppercase text-slate-500"
                      style={{ letterSpacing: '0.16em' }}
                    >
                      {t('dashboard.savedLeads.detailModal.metadata')}
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">{t('dashboard.savedLeads.columns.savedAt')}</p>
                        <p className="text-sm font-medium text-slate-100">{formatDateTime(lead.savedAt)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">{t('dashboard.savedLeads.detailModal.updatedAt')}</p>
                        <p className="text-sm font-medium text-slate-100">{formatDateTime(lead.updatedAt)}</p>
                      </div>
                    </div>
                  </div>

                  {typeof lead.rating === 'number' ? (
                    <div className="mt-4 border-t border-slate-700/50 pt-4">
                      <p className="mb-2 text-[10px] font-bold uppercase text-slate-500">
                        {t('dashboard.leadTable.rating')}
                      </p>
                      <div className="flex items-center gap-1 text-amber-400">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        <span className="text-sm font-bold text-slate-300">
                          {lead.rating.toFixed(1)}
                          {typeof lead.reviewCount === 'number' ? ` (${lead.reviewCount})` : ''}
                        </span>
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-4 border-t border-slate-700/50 pt-4">
                    <p className="mb-2 text-[10px] font-bold uppercase text-slate-500">
                      {t('dashboard.savedLeads.detailModal.address')}
                    </p>
                    <p className="text-xs text-slate-200">{lead.address?.full || t('common.notAvailable')}</p>
                    {lead.geo ? (
                      <p className="mt-1 text-xs text-slate-400">
                        Lat: {lead.geo.lat.toFixed(5)} • Lng: {lead.geo.lng.toFixed(5)}
                      </p>
                    ) : null}
                  </div>

                  {lead.hours ? (
                    <div className="mt-4 border-t border-slate-700/50 pt-4">
                      <p className="mb-2 text-[10px] font-bold uppercase text-slate-500">
                        {t('dashboard.savedLeads.detailModal.hours')}
                      </p>
                      {lead.hours.statusSummary ? (
                        <p className="text-xs font-medium text-slate-100">{lead.hours.statusSummary}</p>
                      ) : null}
                      {lead.hours.statusText ? (
                        <p className="mt-1 text-xs text-slate-400">{lead.hours.statusText}</p>
                      ) : null}
                      <div className="mt-2 space-y-1">
                        {lead.hours.weeklyHours.map((entry, index) => (
                          <p key={`${lead.savedLeadId}-hours-${index}`} className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">{entry.day || t('common.notAvailable')}</span>
                            <span className="font-medium text-slate-200">
                              {entry.hours.join(', ') || t('common.notAvailable')}
                            </span>
                          </p>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {lead.attributes ? (
                    <div className="mt-4 border-t border-slate-700/50 pt-4">
                      <p className="mb-3 text-[10px] font-bold uppercase text-slate-500">
                        {t('dashboard.savedLeads.detailModal.attributes')}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(lead.attributes).flatMap(([key, values]) =>
                          values.map((value) => (
                            <span
                              key={`${lead.savedLeadId}-attribute-${key}-${value}`}
                              className="rounded border border-slate-600 bg-slate-700 px-2 py-1 text-[10px] font-bold text-slate-300"
                            >
                              {key}: {value}
                            </span>
                          )),
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <footer className="saved-lead-detail-footer">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onPreviousLead}
                className="flex items-center gap-2 text-sm font-semibold text-slate-300 transition-colors hover:text-white disabled:cursor-not-allowed disabled:text-slate-500"
                disabled={!hasPreviousLead}
              >
                <span>Previous Lead</span>
              </button>
              <span className="h-4 w-px bg-slate-700" />
              <button
                type="button"
                onClick={onNextLead}
                className="flex items-center gap-2 text-sm font-semibold text-slate-300 transition-colors hover:text-white disabled:cursor-not-allowed disabled:text-slate-500"
                disabled={!hasNextLead}
              >
                <span>Next Lead</span>
              </button>
            </div>
          </footer>

          <style>{`
            .saved-lead-detail-modal {
              box-shadow: 0 32px 92px rgba(2, 6, 23, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.06);
              display: flex;
              flex-direction: column;
              max-height: 92vh;
              height: 92vh;
              min-height: 0;
            }
            /* Reset browser-default margins so vertical rhythm stays deterministic. */
            .saved-lead-detail-modal h1,
            .saved-lead-detail-modal h2,
            .saved-lead-detail-modal h3,
            .saved-lead-detail-modal h4,
            .saved-lead-detail-modal p {
              margin: 0;
            }
            .saved-lead-detail-modal section {
              margin: 0;
              padding: 0;
            }
            /* Fallback spacing utilities scoped to this modal. */
            .saved-lead-detail-modal .m-0 { margin: 0; }
            .saved-lead-detail-modal .p-0 { padding: 0; }
            .saved-lead-detail-modal .p-1 { padding: 0.25rem; }
            .saved-lead-detail-modal .p-2 { padding: 0.5rem; }
            .saved-lead-detail-modal .p-4 { padding: 1rem; }
            .saved-lead-detail-modal .p-5 { padding: 1.25rem; }
            .saved-lead-detail-modal .p-6 { padding: 1.5rem; }
            .saved-lead-detail-modal .gap-1 { gap: 0.25rem; }
            .saved-lead-detail-modal .gap-2 { gap: 0.5rem; }
            .saved-lead-detail-modal .gap-3 { gap: 0.75rem; }
            .saved-lead-detail-modal .gap-4 { gap: 1rem; }
            .saved-lead-detail-modal .gap-6 { gap: 1.5rem; }
            .saved-lead-detail-modal .gap-8 { gap: 2rem; }
            .saved-lead-detail-modal .mt-1 { margin-top: 0.25rem; }
            .saved-lead-detail-modal .mt-2 { margin-top: 0.5rem; }
            .saved-lead-detail-modal .mt-3 { margin-top: 0.75rem; }
            .saved-lead-detail-modal .mt-4 { margin-top: 1rem; }
            .saved-lead-detail-modal .mt-6 { margin-top: 1.5rem; }
            .saved-lead-detail-modal .mb-0 { margin-bottom: 0; }
            .saved-lead-detail-modal .mb-2 { margin-bottom: 0.5rem; }
            .saved-lead-detail-modal .mb-3 { margin-bottom: 0.75rem; }
            .saved-lead-detail-modal .mb-4 { margin-bottom: 1rem; }
            .saved-lead-detail-modal .pt-4 { padding-top: 1rem; }
            .saved-lead-detail-modal .pt-8 { padding-top: 2rem; }
            .saved-lead-detail-modal .pb-6 { padding-bottom: 1.5rem; }
            .saved-lead-detail-modal .px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
            .saved-lead-detail-modal .px-3 { padding-left: 0.75rem; padding-right: 0.75rem; }
            .saved-lead-detail-modal .px-4 { padding-left: 1rem; padding-right: 1rem; }
            .saved-lead-detail-modal .px-5 { padding-left: 1.25rem; padding-right: 1.25rem; }
            .saved-lead-detail-modal .px-6 { padding-left: 1.5rem; padding-right: 1.5rem; }
            .saved-lead-detail-modal .px-8 { padding-left: 2rem; padding-right: 2rem; }
            .saved-lead-detail-modal .py-0\\.5 { padding-top: 0.125rem; padding-bottom: 0.125rem; }
            .saved-lead-detail-modal .py-1 { padding-top: 0.25rem; padding-bottom: 0.25rem; }
            .saved-lead-detail-modal .py-2 { padding-top: 0.5rem; padding-bottom: 0.5rem; }
            .saved-lead-detail-modal .py-2\\.5 { padding-top: 0.625rem; padding-bottom: 0.625rem; }
            .saved-lead-detail-modal .py-3 { padding-top: 0.75rem; padding-bottom: 0.75rem; }
            .saved-lead-detail-modal .grid-cols-2 {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .saved-lead-detail-modal .space-y-1 > * + * { margin-top: 0.25rem; }
            .saved-lead-detail-modal .space-y-2 > * + * { margin-top: 0.5rem; }
            .saved-lead-detail-modal .space-y-8 > * + * { margin-top: 2rem; }
            .saved-lead-sr-only {
              position: absolute !important;
              width: 1px;
              height: 1px;
              padding: 0;
              margin: -1px;
              overflow: hidden;
              clip: rect(0, 0, 0, 0);
              white-space: nowrap;
              border: 0;
            }
            .saved-lead-detail-close {
              position: absolute;
              top: 20px;
              right: 20px;
              z-index: 20;
              color: #94a3b8;
              transition: color 160ms ease;
            }
            .saved-lead-detail-close:hover {
              color: #ffffff;
            }
            .saved-lead-header-main {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 1.5rem;
              flex-wrap: wrap;
            }
            .saved-lead-header-controls {
              display: flex;
              align-items: center;
              gap: 0.75rem;
              flex-wrap: nowrap;
            }
            .saved-head-chip,
            .saved-head-btn {
              display: inline-flex;
              align-items: center;
              gap: 0.5rem;
              min-height: 40px;
              border-radius: 0.75rem;
              border: 1px solid rgba(71, 85, 105, 0.9);
              background: rgba(30, 41, 59, 0.72);
              color: #e2e8f0;
              padding: 0.5rem 1rem;
              font-size: 0.95rem;
              line-height: 1.2;
            }
            .saved-head-chip {
              font-weight: 500;
            }
            .saved-head-btn {
              font-weight: 600;
              transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease;
            }
            .saved-head-btn:hover {
              background: rgba(51, 65, 85, 0.88);
              border-color: rgba(148, 163, 184, 0.65);
              color: #ffffff;
            }
            .saved-head-btn:disabled {
              cursor: not-allowed;
              opacity: 0.6;
            }
            .saved-lead-trash-btn {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              border: 1px solid rgba(51, 65, 85, 0.95);
              border-radius: 0.75rem;
              background: rgba(15, 23, 42, 0.6);
              color: #94a3b8;
              transition: border-color 160ms ease, color 160ms ease, background-color 160ms ease;
            }
            .saved-lead-trash-btn:hover {
              border-color: rgba(248, 113, 113, 0.55);
              color: #fca5a5;
              background: rgba(127, 29, 29, 0.22);
            }
            .saved-lead-detail-grid {
              display: grid;
              grid-template-columns: minmax(0, 1fr);
              gap: 2rem;
              padding: 2rem;
            }
            .saved-lead-detail-scroll {
              flex: 1 1 auto;
              min-height: 0;
              overflow-y: auto;
              overflow-x: hidden;
            }
            .saved-lead-contact-grid {
              display: grid;
              grid-template-columns: minmax(0, 1fr);
              gap: 1rem;
            }
            .saved-lead-detail-footer {
              padding: 1.25rem 2rem;
              border-top: 1px solid rgba(51, 65, 85, 0.5);
              background: rgba(15, 23, 42, 0.48);
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 1rem;
            }
            .saved-contact-card {
              display: flex;
              width: 100%;
              align-items: center;
              gap: 0.75rem;
              border-radius: 0.9rem;
              border: 1px solid rgba(51, 65, 85, 0.95);
              background: rgba(30, 41, 59, 0.56);
              padding: 1rem;
              transition: border-color 160ms ease, background-color 160ms ease;
            }
            .saved-contact-icon {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              border-radius: 0.65rem;
              background: rgba(71, 85, 105, 0.6);
              color: #cbd5e1;
              padding: 0.5rem;
              transition: background-color 160ms ease, color 160ms ease;
            }
            .saved-contact-card:hover {
              border-color: rgba(60, 131, 246, 0.5);
              background: rgba(30, 41, 59, 0.8);
            }
            .saved-contact-card:hover .saved-contact-icon {
              background-color: #3c83f6;
              color: #fff;
            }
            .saved-side-block {
              border-radius: 0.75rem;
              border: 1px solid rgba(51, 65, 85, 0.95);
              background: rgba(30, 41, 59, 0.5);
              padding: 1.5rem;
            }
            .saved-direct-link {
              display: flex;
              align-items: center;
              justify-content: space-between;
              border-radius: 0.6rem;
              border: 1px solid rgba(71, 85, 105, 0.85);
              background: rgba(15, 23, 42, 0.64);
              padding: 0.5rem 0.75rem;
              font-size: 0.9rem;
              color: #e2e8f0;
              transition: border-color 160ms ease, background-color 160ms ease;
            }
            .saved-direct-link:hover {
              border-color: rgba(60, 131, 246, 0.45);
              background: rgba(30, 41, 59, 0.82);
            }
            .saved-generate-btn:hover {
              background-color: #2f74e5 !important;
            }
            .saved-map-card {
              position: relative;
              display: block;
              height: 192px;
              overflow: hidden;
              border-radius: 0.75rem;
              border: 1px solid rgba(51, 65, 85, 1);
              background: rgba(30, 41, 59, 0.6);
            }
            .saved-map-bg {
              position: absolute;
              inset: 0;
              background-size: cover;
              background-position: center;
            }
            .saved-map-iframe {
              position: absolute;
              inset: 0;
              width: 100%;
              height: 100%;
              border: 0;
              border-radius: 0.75rem;
            }
            .saved-map-marker {
              position: absolute;
              left: 50%;
              top: 50%;
              transform: translate(-50%, -50%);
              width: 34px;
              height: 34px;
              border-radius: 9999px;
              background: #3c83f6;
              border: 4px solid #fff;
              box-shadow: 0 16px 28px rgba(2, 6, 23, 0.45);
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .saved-map-marker-inner {
              width: 8px;
              height: 8px;
              border-radius: 9999px;
              background: #ffffff;
            }
            .saved-map-label {
              position: absolute;
              left: 12px;
              bottom: 12px;
              border-radius: 0.5rem;
              border: 1px solid rgba(255, 255, 255, 0.1);
              background: rgba(15, 23, 42, 0.86);
              padding: 0.25rem 0.75rem;
              font-size: 10px;
              font-weight: 700;
              text-transform: uppercase;
              color: #f1f5f9;
            }
            @media (min-width: 640px) {
              .saved-lead-detail-modal .sm\\:grid-cols-2 {
                grid-template-columns: repeat(2, minmax(0, 1fr));
              }
              .saved-lead-contact-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
              }
            }
            @media (min-width: 1024px) {
              .saved-lead-detail-grid {
                grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
              }
            }
            @media (max-width: 900px) {
              .saved-lead-header-controls {
                width: 100%;
                justify-content: flex-start;
                flex-wrap: wrap;
              }
              .saved-lead-detail-footer {
                flex-direction: column;
                align-items: flex-start;
              }
              .saved-lead-detail-grid {
                padding: 1.25rem;
                gap: 1.25rem;
              }
              .saved-lead-detail-modal {
                width: min(98vw, 980px) !important;
                max-height: 94vh;
                height: 94vh;
              }
              .saved-lead-detail-modal header {
                padding-left: 1.25rem !important;
                padding-right: 1.25rem !important;
                padding-top: 1.25rem !important;
                padding-bottom: 1rem !important;
              }
            }
            @media (max-width: 640px) {
              .saved-lead-detail-modal {
                width: calc(100vw - 0.5rem) !important;
                max-height: 95dvh;
                height: 95dvh;
                border-radius: 1rem;
              }
              .saved-lead-detail-close {
                top: 10px;
                right: 10px;
              }
              .saved-lead-header-main {
                gap: 1rem;
              }
              .saved-lead-header-main h1 {
                font-size: 1.5rem !important;
                line-height: 1.2 !important;
              }
              .saved-lead-header-controls > div:first-child {
                width: 100%;
                align-items: flex-start;
              }
              .saved-lead-header-controls > div:nth-child(2) {
                width: 100%;
                min-width: 0 !important;
              }
              .saved-lead-header-controls > div:nth-child(2) > button {
                width: 100%;
              }
              .saved-lead-trash-btn {
                width: 44px !important;
                height: 44px !important;
              }
              .saved-head-chip,
              .saved-head-btn {
                width: 100%;
                justify-content: flex-start;
                min-height: 38px;
              }
              .saved-lead-detail-grid {
                padding: 1rem;
                gap: 1rem;
              }
              .saved-map-card {
                height: 168px;
              }
              .saved-lead-detail-footer {
                padding: 0.9rem 1rem;
              }
              .saved-lead-detail-footer > div {
                width: 100%;
                justify-content: space-between;
              }
            }
            .saved-lead-detail-scroll::-webkit-scrollbar {
              width: 6px;
            }
            .saved-lead-detail-scroll::-webkit-scrollbar-track {
              background: transparent;
            }
            .saved-lead-detail-scroll::-webkit-scrollbar-thumb {
              background: rgba(60, 131, 246, 0.32);
              border-radius: 9999px;
            }
            .saved-lead-detail-scroll::-webkit-scrollbar-thumb:hover {
              background: rgba(60, 131, 246, 0.46);
            }
          `}</style>
        </DialogContent>

        <WebsiteAnalysisModal
          open={isWebsiteAnalysisOpen}
          onClose={() => setIsWebsiteAnalysisOpen(false)}
          analysis={lead.websiteAnalysis ?? null}
          businessName={lead.businessName}
          aiSummary={lead.websiteAiSummary}
          aiSummaryLoading={aiSummaryLoading}
          aiSummaryLocked={!canUseAiEvaluations}
          onGenerateAiSummary={
            onGenerateAiSummary
              ? async () => {
                  await onGenerateAiSummary(lead);
                }
              : undefined
          }
          onNavigateBilling={onNavigateBilling}
        />
      </Dialog>
      <AppAlertToast
        message={aiSuggestionError}
        onClose={() => setAiSuggestionError(null)}
        variant="error"
      />
    </>
  );
}
