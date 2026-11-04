import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Check, ChevronDown, Sparkles, X as CloseX } from 'lucide-react';
import { useI18n } from '../../i18n';
import { toFriendlyErrorFromUnknown } from '../../lib/errorMessaging';
import { AppAlertToast } from '../ui/AppAlertToast';
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';

interface WebsiteAnalysisModalProps {
  open: boolean;
  onClose: () => void;
  analysis: Record<string, unknown> | null;
  businessName?: string;
  aiSummary?: string;
  onGenerateAiSummary?: () => Promise<void> | void;
  aiSummaryLoading?: boolean;
  aiSummaryLocked?: boolean;
  onNavigateBilling?: () => void;
}

type AiSummarySectionKey = 'businessOverview' | 'strengths' | 'weaknesses' | 'howWeCanHelp';

type AiSummarySection = {
  key: AiSummarySectionKey;
  title: string;
  bullets: string[];
};

type AiSummarySectionMap = Record<AiSummarySectionKey, string[]>;
const AI_SUMMARY_MAX_ITEMS_PER_SECTION = 10;

const SECTION_KEYS = [
  'accessibility',
  'language',
  'seo',
  'conversion',
  'trust',
  'performance',
  'technology',
  'domain',
] as const;

type SectionKey = (typeof SECTION_KEYS)[number];

const SECTION_LABELS: Record<SectionKey, string> = {
  accessibility: 'Accessibility',
  language: 'Language',
  seo: 'SEO',
  conversion: 'Conversion',
  trust: 'Trust',
  performance: 'Performance',
  technology: 'Technology',
  domain: 'Domain',
};

type FieldInfo = { what: string; ideal: string };

const INFO_EXCLUDED_KEYS = new Set<string>();

const ATTRIBUTE_INFO_EN: Partial<Record<SectionKey, Record<string, FieldInfo>>> = {
  accessibility: {
    reachable: {
      what: 'This tells you whether the analyzer could open the homepage at all. If this is false, many other checks are limited because the page content could not be fetched.',
      ideal: 'Yes',
    },
    status_code: {
      what: 'HTTP status code returned by the homepage request. 200 means success, 3xx means redirects, and 4xx/5xx usually mean errors, blocking, or server problems.',
      ideal: '200',
    },
    uses_https: {
      what: 'Whether the final homepage URL uses HTTPS (encrypted connection). HTTPS is a baseline for trust, browser security warnings, and SEO.',
      ideal: 'Yes',
    },
    valid_ssl: {
      what: 'Whether the SSL/TLS certificate is valid and trusted by browsers. Invalid certificates can trigger browser warnings and reduce user trust immediately.',
      ideal: 'Yes',
    },
    load_time_ms: {
      what: 'Measured response time in milliseconds for the homepage request. Lower is generally better for UX, conversions, and perceived quality.',
      ideal: 'Below 1000 ms',
    },
    proxy_used: {
      what: 'Whether the analyzer used a proxy IP instead of a direct request. This is mainly a data-collection/network detail and does not directly describe website quality.',
      ideal: 'Informational',
    },
    proxy_endpoint: {
      what: 'Which proxy gateway was used for this run (masked). Useful for debugging blocked requests, retries, and network behavior during analysis.',
      ideal: 'Informational',
    },
    request_attempts: {
      what: 'How many request attempts were needed before the analyzer returned a final result. Higher values can indicate unstable hosting, throttling, or anti-bot protection.',
      ideal: '1',
    },
    blocked_or_forbidden: {
      what: 'Flags whether the homepage request was blocked or forbidden (for example 401/403/429 responses or challenge pages).',
      ideal: 'No',
    },
    final_url: {
      what: 'The final homepage URL after redirects. This helps confirm canonical routing (for example www/non-www, http to https, locale redirects).',
      ideal: 'A clean, expected canonical URL',
    },
    total_transfer_kb: {
      what: 'Approximate amount of downloaded data (headers + content) during the accessibility request attempts, measured in kilobytes.',
      ideal: 'As low as practical',
    },
    error: {
      what: 'Technical error message captured when the request failed (for example timeout, DNS, SSL, or blocked access).',
      ideal: 'No error message',
    },
    url: {
      what: 'Input URL that was submitted for analysis before redirects were followed.',
      ideal: 'A valid homepage URL',
    },
  },
  seo: {
    has_title: {
      what: 'Checks whether a <title> tag exists. The title is the main clickable headline in search results and browser tabs.',
      ideal: 'Yes',
    },
    title_length: {
      what: 'Character length of the <title> text. Titles that are too short or too long can reduce clarity in search results.',
      ideal: '30-60 characters',
    },
    has_meta_description: {
      what: 'Checks whether a meta description exists. This often appears as preview text in search results and influences click-through behavior.',
      ideal: 'Yes',
    },
    meta_description_length: {
      what: 'Character length of the meta description text.',
      ideal: '120-160 characters',
    },
    h1_count: {
      what: 'Number of H1 headings on the homepage. H1 is the primary page heading and helps structure content for users and search engines.',
      ideal: '1',
    },
    images_total: {
      what: 'Total number of <img> elements found on the homepage.',
      ideal: 'Informational',
    },
    images_missing_alt: {
      what: 'Number of images missing alt text. Alt text supports accessibility (screen readers) and gives search engines context about images.',
      ideal: '0',
    },
    has_sitemap: {
      what: 'Checks whether `/sitemap.xml` is reachable. A sitemap helps search engines discover and crawl important pages efficiently.',
      ideal: 'Yes',
    },
    has_robots_txt: {
      what: 'Checks whether `/robots.txt` exists. This file communicates crawl guidance to search bots and prevents accidental crawl issues.',
      ideal: 'Yes',
    },
    has_structured_data: {
      what: 'Checks for schema/structured-data markup (JSON-LD). Structured data can improve search understanding and rich-result eligibility.',
      ideal: 'Yes',
    },
  },
  conversion: {
    has_contact_form: {
      what: 'Checks if a usable contact form is present on the homepage (form with interactive fields).',
      ideal: 'Yes',
    },
    has_booking_keyword: {
      what: 'Checks for booking/reservation intent words (for example “book”, “booking”, “reservation”, “termin”) in visible content.',
      ideal: 'Yes, if bookings are part of your sales flow',
    },
    has_phone_number: {
      what: 'Checks whether a phone number is visible or linked (`tel:`), so users can contact the business directly.',
      ideal: 'Yes',
    },
    has_email: {
      what: 'Checks whether an email address is visible or linked (`mailto:`) on the homepage.',
      ideal: 'Yes',
    },
    has_cta_keywords: {
      what: 'Checks for call-to-action wording (for example contact, get offer, book now). CTAs guide visitors toward the next conversion step.',
      ideal: 'Yes',
    },
  },
  trust: {
    has_impressum: {
      what: 'Checks for a visible legal notice (Impressum / provider identification), especially important in German-speaking markets.',
      ideal: 'Yes',
    },
    has_privacy_policy: {
      what: 'Checks for a visible privacy policy (Datenschutz / Privacy Policy), which is essential for legal trust and data transparency.',
      ideal: 'Yes',
    },
    has_dsgvo_reference: {
      what: 'Checks whether GDPR/DSGVO references are present in page text or links.',
      ideal: 'Yes, if GDPR compliance applies',
    },
    has_cookie_banner: {
      what: 'Checks for cookie consent/banner signals (for example Cookiebot, Onetrust, consent wording).',
      ideal: 'Yes',
    },
    has_copyright_notice: {
      what: 'Checks for copyright indicators (for example ©, “All rights reserved”, “Urheberrecht”).',
      ideal: 'Yes',
    },
  },
  performance: {
    page_size_kb: {
      what: 'Approximate homepage payload size in kilobytes, based on response content. Larger payloads often slow down first-load experience.',
      ideal: 'Below 500 KB',
    },
    script_count: {
      what: 'Number of JavaScript tags/resources on the homepage. Too many scripts can increase load time and execution overhead.',
      ideal: 'As low as practical',
    },
    stylesheet_count: {
      what: 'Number of stylesheet resources linked on the homepage. More stylesheets can increase request overhead and render blocking.',
      ideal: 'As low as practical',
    },
  },
  technology: {
    generator_meta: {
      what: 'Value of the HTML generator meta tag (if present), which may reveal CMS/framework/version information.',
      ideal: 'Informational',
    },
    detected_cms: {
      what: 'Detected content management system/platform from HTML and headers (for example WordPress, Shopify, Wix, Webflow). If empty, no reliable CMS fingerprint was found.',
      ideal: 'Informational',
    },
  },
  domain: {
    domain_creation_date: {
      what: 'Domain creation date from WHOIS records for the root domain. Older domains can indicate a longer online presence, but age alone is not a quality guarantee.',
      ideal: 'Informational',
    },
    whois_error: {
      what: 'WHOIS lookup error message when domain registration data could not be retrieved (for example privacy masking, registry limits, or timeout).',
      ideal: 'No error message',
    },
  },
};

const ATTRIBUTE_INFO_DE: Partial<Record<SectionKey, Record<string, FieldInfo>>> = {
  accessibility: {
    reachable: {
      what: 'Zeigt, ob die Startseite überhaupt geöffnet werden konnte.',
      ideal: 'Ja',
    },
    status_code: {
      what: 'HTTP-Statuscode der Startseite.',
      ideal: '200',
    },
    uses_https: {
      what: 'Prüft, ob die Website eine sichere HTTPS-Verbindung nutzt.',
      ideal: 'Ja',
    },
    valid_ssl: {
      what: 'Prüft, ob das SSL-Zertifikat gültig und vertrauenswürdig ist.',
      ideal: 'Ja',
    },
    load_time_ms: {
      what: 'Antwortzeit der Startseite bei diesem Check.',
      ideal: 'Unter 1000 ms',
    },
    proxy_used: {
      what: 'Zeigt, ob der Abruf über eine Proxy-IP lief. Das ist ein technischer Abrufhinweis und kein direktes Qualitätsmerkmal der Website.',
      ideal: 'Informational',
    },
    proxy_endpoint: {
      what: 'Genutzter Proxy-Endpunkt (maskiert) für diesen Lauf. Hilft beim Debuggen von Blockierungen.',
      ideal: 'Informational',
    },
  },
};

const getFallbackFieldInfo = (
  sectionName: SectionKey,
  key: string,
  value: unknown,
  language: 'en' | 'de',
): FieldInfo => {
  const label = labelize(key);

  if (language === 'de') {
    if (key.startsWith('has_')) {
      return {
        what: `Dieses Feld prüft, ob "${labelize(key.slice(4))}" auf der Startseite vorhanden ist.`,
        ideal: 'Ja',
      };
    }
    if (key.endsWith('_count')) {
      return {
        what: `Dieses Feld gibt an, wie viele Elemente bei "${label}" erkannt wurden.`,
        ideal: 'Möglichst niedrig bzw. passend zum Inhalt',
      };
    }
    if (key.endsWith('_length')) {
      return {
        what: `Dieses Feld zeigt die Zeichenlänge von "${label}" an.`,
        ideal: 'Im empfohlenen Bereich',
      };
    }
    if (key.endsWith('_ms')) {
      return {
        what: `Dieses Feld ist eine Zeitmessung in Millisekunden für "${label}".`,
        ideal: 'Möglichst niedrig',
      };
    }
    if (key.endsWith('_kb')) {
      return {
        what: `Dieses Feld ist eine Größenangabe in Kilobyte für "${label}".`,
        ideal: 'Möglichst niedrig',
      };
    }
    if (key.includes('detected')) {
      return {
        what: `Dieses Feld zeigt, was bei "${label}" automatisch erkannt wurde.`,
        ideal: 'Informational',
      };
    }
    return {
      what: `"${label}" ist ein Messwert im Bereich ${SECTION_LABELS[sectionName]}. Er beschreibt den aktuellen technischen Zustand dieses Teilbereichs.`,
      ideal:
        typeof value === 'boolean'
          ? 'Je nach Feld idealerweise Ja'
          : typeof value === 'number'
            ? 'Ein stabiler, nutzerfreundlicher Wert'
            : 'Ein nachvollziehbarer, erwarteter Wert',
    };
  }

  if (key.startsWith('has_')) {
    return {
      what: `This field checks whether "${labelize(key.slice(4))}" is present on the homepage.`,
      ideal: 'Yes',
    };
  }
  if (key.endsWith('_count')) {
    return {
      what: `This field reports how many items were detected for "${label}".`,
      ideal: 'As low as practical or context-appropriate',
    };
  }
  if (key.endsWith('_length')) {
    return {
      what: `This field reports the text length for "${label}" (character count).`,
      ideal: 'Within recommended range',
    };
  }
  if (key.endsWith('_ms')) {
    return {
      what: `This field is a timing metric in milliseconds for "${label}".`,
      ideal: 'Lower is generally better',
    };
  }
  if (key.endsWith('_kb')) {
    return {
      what: `This field is a size metric in kilobytes for "${label}".`,
      ideal: 'Lower is generally better',
    };
  }
  if (key.includes('detected')) {
    return {
      what: `This field lists what was automatically detected for "${label}".`,
      ideal: 'Informational',
    };
  }

  return {
    what: `"${label}" is a metric from the ${SECTION_LABELS[sectionName]} scan and describes the current technical state of this area.`,
    ideal:
      typeof value === 'boolean'
        ? 'For many checks, Yes is preferred'
        : typeof value === 'number'
          ? 'A stable user-friendly value'
          : 'A clear expected value',
  };
};

const labelize = (value: string): string =>
  value
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (char) => char.toUpperCase());

const toRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const asNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const asBoolean = (value: unknown): boolean | null =>
  typeof value === 'boolean' ? value : null;

const formatValue = (value: unknown): string => {
  if (value === null || value === undefined) return 'N/A';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'N/A';
  if (typeof value === 'string') return value.trim().length > 0 ? value : 'N/A';
  if (Array.isArray(value)) return value.length ? JSON.stringify(value) : '[]';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const AI_SUMMARY_TITLES: Record<'en' | 'de', Record<AiSummarySectionKey, string>> = {
  en: {
    businessOverview: 'Business Overview',
    strengths: 'Strengths',
    weaknesses: 'Weaknesses',
    howWeCanHelp: 'How We Can Help',
  },
  de: {
    businessOverview: 'Unternehmensüberblick',
    strengths: 'Stärken',
    weaknesses: 'Schwächen',
    howWeCanHelp: 'Wie wir direkt helfen können',
  },
};

const AI_SUMMARY_HEADING_ALIASES: Record<AiSummarySectionKey, string[]> = {
  businessOverview: [
    'Business Overview',
    'Overview',
    'Executive Summary',
    'Summary',
    'Unternehmensüberblick',
    'Geschäftsüberblick',
    'Geschaeftsueberblick',
    'Überblick',
    'Zusammenfassung',
  ],
  strengths: ['Strengths', 'Key Strengths', 'Pros', 'Stärken', 'Staerken', 'Starke Punkte'],
  weaknesses: ['Weaknesses', 'Key Weaknesses', 'Cons', 'Risks', 'Pain Points', 'Schwächen', 'Schwaechen', 'Schwachstellen'],
  howWeCanHelp: [
    'How We Can Help',
    'Recommendations',
    'Recommended Actions',
    'Next Steps',
    'Opportunities',
    'Wie wir helfen können',
    'Wie wir direkt helfen können',
    'Wie wir unterstützen können',
    'So Koennen Wir Helfen',
    'Empfehlungen',
    'Nächste Schritte',
  ],
};

const AI_SUMMARY_JSON_KEYS: Record<AiSummarySectionKey, string[]> = {
  businessOverview: ['businessoverview', 'business_overview', 'overview', 'summary', 'executivesummary'],
  strengths: ['strengths', 'pros', 'keystrengths'],
  weaknesses: ['weaknesses', 'cons', 'keyweaknesses', 'risks', 'painpoints'],
  howWeCanHelp: ['howwecanhelp', 'how_we_can_help', 'recommendations', 'actions', 'nextsteps', 'opportunities'],
};

const createEmptyAiSummaryMap = (): AiSummarySectionMap => ({
  businessOverview: [],
  strengths: [],
  weaknesses: [],
  howWeCanHelp: [],
});

const normalizeAiSummaryKey = (value: string): string =>
  value.toLowerCase().replace(/[\s_\-:]/g, '').trim();

const sanitizeAiBullet = (value: string): string =>
  value
    .replace(/^[-*•]\s+/, '')
    .replace(/^\d+[\.\)]\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();

const parseAiBullets = (raw: string): string[] => {
  const normalizedLines = raw
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const lineBulletCandidates = normalizedLines
    .filter((line) => /^[-*•]\s+/.test(line))
    .map(sanitizeAiBullet)
    .filter((line) => line.length > 0);
  if (lineBulletCandidates.length > 0) {
    return lineBulletCandidates.slice(0, AI_SUMMARY_MAX_ITEMS_PER_SECTION);
  }

  const compact = raw.replace(/\s+/g, ' ').trim();
  if (!compact) {
    return [];
  }

  const hyphenSplit = compact
    .split(/\s[-•]\s+/)
    .map(sanitizeAiBullet)
    .filter((item) => item.length > 0);
  if (hyphenSplit.length > 1) {
    return hyphenSplit.slice(0, AI_SUMMARY_MAX_ITEMS_PER_SECTION);
  }

  return compact
    .split(/\.\s+/)
    .map((item) => sanitizeAiBullet(item.endsWith('.') ? item : `${item}.`))
    .filter((item) => item.length > 0)
    .slice(0, AI_SUMMARY_MAX_ITEMS_PER_SECTION);
};

const toAiBulletArray = (value: unknown): string[] => {
  if (typeof value === 'string') {
    return parseAiBullets(value);
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? sanitizeAiBullet(item) : ''))
      .filter((item) => item.length > 0)
      .slice(0, AI_SUMMARY_MAX_ITEMS_PER_SECTION);
  }
  return [];
};

const extractAiSummaryFromJson = (aiSummary: string | undefined): Partial<AiSummarySectionMap> => {
  if (typeof aiSummary !== 'string') {
    return {};
  }

  const trimmed = aiSummary.trim();
  if (!trimmed) {
    return {};
  }

  const withoutCodeFence = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(withoutCodeFence);
  } catch {
    return {};
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {};
  }

  const parsedObject = parsed as Record<string, unknown>;
  const normalizedEntries = Object.entries(parsedObject).map(([key, value]) => ({
    key: normalizeAiSummaryKey(key),
    value,
  }));

  const result: Partial<AiSummarySectionMap> = {};
  (Object.keys(AI_SUMMARY_JSON_KEYS) as AiSummarySectionKey[]).forEach((sectionKey) => {
    const aliases = AI_SUMMARY_JSON_KEYS[sectionKey];
    const match = normalizedEntries.find((entry) => aliases.includes(entry.key));
    if (!match) {
      return;
    }
    const bullets = toAiBulletArray(match.value);
    if (bullets.length > 0) {
      result[sectionKey] = bullets;
    }
  });

  return result;
};

const extractAiSummarySections = (
  aiSummary: string | undefined,
  language: 'en' | 'de',
): AiSummarySection[] => {
  if (typeof aiSummary !== 'string') {
    return [];
  }

  const text = aiSummary.replace(/\r/g, '\n').trim();
  if (!text) {
    return [];
  }

  const sectionOrder: AiSummarySectionKey[] = [
    'businessOverview',
    'strengths',
    'weaknesses',
    'howWeCanHelp',
  ];

  const headingMatches: Array<{
    key: AiSummarySectionKey;
    headingStart: number;
    contentStart: number;
  }> = [];

  sectionOrder.forEach((key) => {
    const aliases = AI_SUMMARY_HEADING_ALIASES[key];
    let bestMatch:
      | {
          index: number;
          contentStart: number;
        }
      | null = null;

    aliases.forEach((alias) => {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(
        `(?:^|\\n)\\s*(?:[#>*\\-]+\\s*)?(?:\\*\\*|__)?${escaped}(?:\\*\\*|__)?\\s*[:\\-–]?\\s*`,
        'i',
      );
      const match = regex.exec(text);
      if (!match || typeof match.index !== 'number') {
        return;
      }

      const headingStart = match.index;
      const contentStart = match.index + match[0].length;
      if (!bestMatch || headingStart < bestMatch.index) {
        bestMatch = { index: headingStart, contentStart };
      }
    });

    if (bestMatch) {
      headingMatches.push({
        key,
        headingStart: bestMatch.index,
        contentStart: bestMatch.contentStart,
      });
    }
  });

  if (headingMatches.length === 0) {
    return [];
  }

  headingMatches.sort((a, b) => a.headingStart - b.headingStart);

  return headingMatches
    .map((heading, index) => {
      const nextHeading = headingMatches[index + 1];
      const rawSection = text
        .slice(heading.contentStart, nextHeading ? nextHeading.headingStart : text.length)
        .trim();
      const bullets = parseAiBullets(rawSection);
      return {
        key: heading.key,
        title: AI_SUMMARY_TITLES[language][heading.key],
        bullets,
      };
    })
    .filter((section) => section.bullets.length > 0);
};

const buildSummaryFallbackMap = (
  analysis: Record<string, unknown> | null,
  businessName: string | undefined,
  language: 'en' | 'de',
): AiSummarySectionMap => {
  const fallback = createEmptyAiSummaryMap();

  if (!analysis) {
    fallback.businessOverview = [
      language === 'de'
        ? 'Noch keine Analyse vorhanden. Starte zuerst eine Website-Analyse.'
        : 'No analysis available yet. Run a website analysis first.',
    ];
    fallback.howWeCanHelp = [
      language === 'de'
        ? 'Analyse ausführen, damit konkrete Empfehlungen erstellt werden können.'
        : 'Run analysis so concrete recommendations can be generated.',
    ];
    fallback.strengths = [
      language === 'de'
        ? 'Noch keine belastbaren Stärken erkannt, da keine Analyse vorliegt.'
        : 'No reliable strengths detected yet because no analysis is available.',
    ];
    fallback.weaknesses = [
      language === 'de'
        ? 'Noch keine Schwächen identifiziert, da keine Analyse vorliegt.'
        : 'No weaknesses identified yet because no analysis is available.',
    ];
    return fallback;
  }

  const seo = toRecord(analysis.seo);
  const conversion = toRecord(analysis.conversion);
  const trust = toRecord(analysis.trust);
  const accessibility = toRecord(analysis.accessibility);
  const performance = toRecord(analysis.performance);

  const positives: string[] = [];
  const weaknesses: string[] = [];
  const improvements: string[] = [];

  if (asBoolean(accessibility?.reachable) === true) positives.push(language === 'de' ? 'die Startseite ist erreichbar' : 'the homepage is reachable');
  if (asBoolean(accessibility?.uses_https) === true) positives.push(language === 'de' ? 'HTTPS ist aktiv' : 'HTTPS is active');
  if (asBoolean(seo?.has_title) === true) positives.push(language === 'de' ? 'ein Seitentitel ist vorhanden' : 'a page title is present');

  if (asBoolean(seo?.has_meta_description) === false) {
    weaknesses.push(language === 'de' ? 'Meta Description fehlt' : 'meta description is missing');
    improvements.push(language === 'de' ? 'Meta Description ergänzen, damit Google-Snippets klarer werden.' : 'Add a meta description for better search snippets.');
  }

  if ((asNumber(seo?.h1_count) ?? 0) === 0) {
    weaknesses.push(language === 'de' ? 'keine klare H1-Überschrift' : 'no clear H1 heading');
    improvements.push(language === 'de' ? 'Eine klare H1 auf der Startseite setzen.' : 'Add one clear H1 heading on the homepage.');
  }

  if (asBoolean(conversion?.has_contact_form) === false) {
    weaknesses.push(language === 'de' ? 'kein Kontaktformular' : 'no contact form');
    improvements.push(language === 'de' ? 'Ein sichtbares Kontaktformular einbauen.' : 'Add a visible contact form.');
  }

  if (asBoolean(trust?.has_impressum) === false) {
    weaknesses.push(language === 'de' ? 'Impressum fehlt' : 'Impressum is missing');
    improvements.push(language === 'de' ? 'Impressum klar verlinken (Footer + ggf. Header).' : 'Add a clearly linked Impressum page.');
  }

  if (asBoolean(trust?.has_privacy_policy) === false) {
    weaknesses.push(language === 'de' ? 'Datenschutzerklärung fehlt' : 'privacy policy is missing');
    improvements.push(language === 'de' ? 'Datenschutzseite ergänzen und sichtbar verlinken.' : 'Add and clearly link a privacy policy page.');
  }

  if ((asNumber(performance?.page_size_kb) ?? 0) > 900) {
    weaknesses.push(language === 'de' ? 'Startseite ist zu groß' : 'homepage payload is too large');
    improvements.push(language === 'de' ? 'Bilder und Skripte komprimieren, um Ladezeit zu senken.' : 'Compress images/scripts to reduce load time.');
  }

  if (improvements.length === 0) {
    improvements.push(
      language === 'de'
        ? 'Der Auftritt wirkt bereits solide. Fokus auf laufende UX- und Conversion-Optimierung.'
        : 'The website already looks solid. Focus on ongoing UX and conversion optimization.',
    );
  }

  const name = businessName?.trim() || (language === 'de' ? 'Diese Website' : 'This website');
  const goodPart =
    positives.length > 0
      ? language === 'de'
        ? `Positiv: ${positives.slice(0, 3).join(', ')}.`
        : `Good signs: ${positives.slice(0, 3).join(', ')}.`
      : language === 'de'
        ? 'Es wurden nur wenige starke Signale erkannt.'
        : 'Only a few strong signals were detected.';
  const weakPart =
    weaknesses.length > 0
      ? language === 'de'
        ? `Schwächen: ${weaknesses.slice(0, 4).join(', ')}.`
        : `Main weaknesses: ${weaknesses.slice(0, 4).join(', ')}.`
      : language === 'de'
        ? 'Keine größeren Schwächen auf der Startseite erkannt.'
        : 'No major homepage weaknesses detected.';

  const overview =
    language === 'de'
      ? `${name}: ${goodPart} ${weakPart} Diese Punkte beeinflussen Vertrauen, Sichtbarkeit und Anfragen.`
      : `${name}: ${goodPart} ${weakPart} These points influence trust, visibility, and lead conversion.`;

  fallback.businessOverview = [overview];
  fallback.strengths =
    positives.length > 0
      ? positives.slice(0, 6)
      : [
          language === 'de'
            ? 'Es wurden auf Basis der Analyse nur wenige klare Stärken erkannt.'
            : 'Only a few clear strengths were detected based on the analysis.',
        ];
  fallback.weaknesses =
    weaknesses.length > 0
      ? weaknesses.slice(0, 6)
      : [
          language === 'de'
            ? 'Keine größeren Schwächen auf der Startseite erkannt.'
            : 'No major homepage weaknesses detected.',
        ];
  fallback.howWeCanHelp = improvements.slice(0, 6);
  return fallback;
};

const buildAiSummarySections = (
  aiSummary: string | undefined,
  analysis: Record<string, unknown> | null,
  businessName: string | undefined,
  language: 'en' | 'de',
): AiSummarySection[] => {
  const fromJson = extractAiSummaryFromJson(aiSummary);
  const fromHeadingSections = extractAiSummarySections(aiSummary, language);
  const fromHeadingsMap = createEmptyAiSummaryMap();
  fromHeadingSections.forEach((section) => {
    fromHeadingsMap[section.key] = section.bullets;
  });
  const fallback = buildSummaryFallbackMap(analysis, businessName, language);

  const sectionOrder: AiSummarySectionKey[] = [
    'businessOverview',
    'strengths',
    'weaknesses',
    'howWeCanHelp',
  ];

  const mergeSummaryBullets = (
    preferred: string[],
    fallbackBullets: string[],
    minCount: number,
  ): string[] => {
    const seen = new Set<string>();
    const result: string[] = [];
    const pushIfUnique = (value: string) => {
      const normalized = value.toLowerCase().replace(/[^a-z0-9]+/gi, ' ').trim();
      if (!normalized || seen.has(normalized)) {
        return;
      }
      seen.add(normalized);
      result.push(value.trim());
    };

    preferred.forEach(pushIfUnique);
    if (result.length < minCount) {
      fallbackBullets.forEach(pushIfUnique);
    }
    return result.slice(0, AI_SUMMARY_MAX_ITEMS_PER_SECTION);
  };

  return sectionOrder.map((key) => {
    const preferred =
      (fromJson[key] && fromJson[key]!.length > 0
        ? fromJson[key]
        : fromHeadingsMap[key].length > 0
          ? fromHeadingsMap[key]
          : fallback[key]) ?? [];
    const minCount = key === 'businessOverview' ? 1 : 2;
    const mergedBullets = mergeSummaryBullets(preferred, fallback[key], minCount);

    return {
      key,
      title: AI_SUMMARY_TITLES[language][key],
      bullets: mergedBullets,
    };
  });
};

const renderSection = (
  sectionName: SectionKey,
  rawSection: unknown,
  openInfoKey: string | null,
  setOpenInfoKey: (value: string | null) => void,
  language: 'en' | 'de',
) => {
  if (typeof rawSection !== 'object' || rawSection === null || Array.isArray(rawSection)) {
    return (
      <section key={sectionName} className="wa-section-card">
        <div className="wa-section-header">
          <h3 className="wa-section-title">{SECTION_LABELS[sectionName]}</h3>
          <ChevronDown style={{ width: 18, height: 18, color: '#64748b' }} />
        </div>
        <div className="wa-section-body">
          <p className="wa-muted-lg">No structured data available.</p>
        </div>
      </section>
    );
  }

  const entries = Object.entries(rawSection as Record<string, unknown>);
  if (entries.length === 0) {
    return (
      <section key={sectionName} className="wa-section-card">
        <div className="wa-section-header">
          <h3 className="wa-section-title">{SECTION_LABELS[sectionName]}</h3>
          <ChevronDown style={{ width: 18, height: 18, color: '#64748b' }} />
        </div>
        <div className="wa-section-body">
          <p className="wa-muted-lg">No data.</p>
        </div>
      </section>
    );
  }

  const infoMap = language === 'de' ? ATTRIBUTE_INFO_DE : ATTRIBUTE_INFO_EN;

  return (
    <section key={sectionName} className="wa-section-card">
      <div className="wa-section-header">
        <h3 className="wa-section-title">{SECTION_LABELS[sectionName]}</h3>
        <ChevronDown style={{ width: 18, height: 18, color: '#64748b' }} />
      </div>
      <div className="wa-section-body">
        {entries.map(([key, value], index) => {
          const rowKey = `${sectionName}-${key}`;
          const isOpen = openInfoKey === rowKey;
          const info = infoMap[sectionName]?.[key] ?? getFallbackFieldInfo(sectionName, key, value, language);
          return (
            <div key={rowKey}>
              <div
                className="wa-field-row"
                style={{ borderBottom: index === entries.length - 1 ? 'none' : undefined }}
              >
                <span className="wa-field-key">
                  {INFO_EXCLUDED_KEYS.has(key) ? null : (
                    <button
                      type="button"
                      aria-label={`Explain ${labelize(key)}`}
                      onClick={() => setOpenInfoKey(isOpen ? null : rowKey)}
                      className="wa-info-button"
                      style={{ color: 'rgba(165, 243, 252, 0.95)' }}
                    >
                      !
                    </button>
                  )}
                  {labelize(key)}
                </span>
                {typeof value === 'boolean' ? (
                  value ? (
                    <Check className="wa-boolean-icon" style={{ color: '#22c55e', filter: 'drop-shadow(0 0 6px rgba(34,197,94,0.75))' }} />
                  ) : (
                    <CloseX className="wa-boolean-icon" style={{ color: '#ef4444', filter: 'drop-shadow(0 0 6px rgba(239,68,68,0.75))' }} />
                  )
                ) : (
                  <span className="wa-field-value">{formatValue(value)}</span>
                )}
              </div>
              {isOpen ? (
                <div className="wa-info-box">
                  <p>{info.what}</p>
                  <p className="wa-info-ideal">
                    {language === 'de' ? 'Ideal:' : 'Ideal:'}{' '}
                    {info.ideal}
                  </p>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export function WebsiteAnalysisModal({
  open,
  onClose,
  analysis,
  businessName,
  aiSummary,
  onGenerateAiSummary,
  aiSummaryLoading = false,
  aiSummaryLocked = false,
  onNavigateBilling,
}: WebsiteAnalysisModalProps) {
  const { language } = useI18n();
  const currentLanguage = language === 'de' ? 'de' : 'en';

  const [openInfoKey, setOpenInfoKey] = useState<string | null>(null);
  const [isSummaryOpen, setIsSummaryOpen] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);

  const overlayStyle: CSSProperties = {
    zIndex: 340,
    backgroundColor: 'rgba(2, 6, 23, 0.84)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
  };
  const contentStyle: CSSProperties = {
    zIndex: 350,
    boxShadow: '0 28px 80px rgba(2, 6, 23, 0.72)',
  };

  const normalizedAnalysis =
    analysis && typeof analysis === 'object' && !Array.isArray(analysis) ? analysis : null;
  const aiSummarySections = useMemo(
    () => buildAiSummarySections(aiSummary, normalizedAnalysis, businessName, currentLanguage),
    [aiSummary, normalizedAnalysis, businessName, currentLanguage],
  );

  useEffect(() => {
    setIsSummaryOpen(true);
    setSummaryError(null);
    setShowUpgradePrompt(false);
  }, [normalizedAnalysis, businessName, currentLanguage, aiSummary]);

  const canGenerateSummary = !!normalizedAnalysis && !!onGenerateAiSummary && !aiSummaryLocked;
  const disabledGenerateMessage = !normalizedAnalysis
    ? currentLanguage === 'de'
      ? 'Führe zuerst eine Website-Analyse aus.'
      : 'Run website analysis first.'
    : aiSummaryLocked
      ? currentLanguage === 'de'
        ? 'AI-Zusammenfassung ist in deinem aktuellen Plan nicht enthalten.'
        : 'AI summary is not included in your current plan.'
    : !onGenerateAiSummary
      ? currentLanguage === 'de'
        ? 'Speichere den Lead zuerst, um die AI-Zusammenfassung zu nutzen.'
        : 'Save this lead first to use AI summary.'
      : undefined;

  const handleGenerateSummary = async () => {
    if (!onGenerateAiSummary || !normalizedAnalysis || aiSummaryLoading || aiSummaryLocked) {
      return;
    }

    setSummaryError(null);
    setShowUpgradePrompt(false);
    try {
      await onGenerateAiSummary();
      setIsSummaryOpen(true);
    } catch (error) {
      const message = toFriendlyErrorFromUnknown(
        error,
        currentLanguage === 'de'
          ? 'Oh nein, etwas ist schiefgelaufen. Bitte versuche es erneut.'
          : 'Oh no, something went wrong. Please try again.',
      );
      setSummaryError(message);
      if (/insufficient|remaining|token|limit/i.test(message)) {
        setShowUpgradePrompt(true);
      }
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DialogContent
          overlayStyle={overlayStyle}
          style={contentStyle}
          hideCloseButton
          className="wa-modal-content"
        >
          <DialogClose
            aria-label="Close website analysis"
            className="wa-modal-close"
            style={{ right: '1rem', left: 'auto', top: '1rem' }}
          >
            <CloseX style={{ width: 32, height: 32 }} />
          </DialogClose>
          <div className="wa-modal-shell">
            <DialogHeader className="wa-modal-header">
              <div className="wa-header-title-row">
                <Sparkles style={{ width: 20, height: 20, color: '#3c83f6' }} />
                <DialogTitle className="wa-modal-title">
                  {businessName?.trim() || (currentLanguage === 'de' ? 'Website-Analyse' : 'Website Analysis')}
                </DialogTitle>
              </div>
              <p className="wa-modal-subtitle">
                {currentLanguage === 'de'
                  ? 'Website-Analyse und strategische Insights'
                  : 'Website Analysis & Strategic Insights'}
              </p>
            </DialogHeader>

            <div className="wa-modal-scroll">
              <section className="wa-note">
                <p className="wa-note-title">
                  {currentLanguage === 'de' ? 'Wichtiger Hinweis' : 'Important note'}
                </p>
                <p className="wa-note-text">
                  {currentLanguage === 'de'
                    ? 'Diese Auswertung basiert nur auf der Startseite (Homepage). Weitere Unterseiten wie Kontakt, Leistungen, Impressum oder Datenschutz wurden hier nicht mitgeprüft.'
                    : 'This analysis is based on the homepage only. Other pages such as contact, services, legal notice, or privacy policy pages are not included in this result.'}
                </p>
              </section>

              <section className="wa-ai-section">
                <div className="wa-ai-header">
                  <h3 className="wa-ai-title">AI Website Summary</h3>
                  <div className="wa-ai-controls">
                    {(showUpgradePrompt || aiSummaryLocked) && onNavigateBilling ? (
                      <button
                        type="button"
                        onClick={onNavigateBilling}
                        className="wa-upgrade-btn"
                      >
                        {currentLanguage === 'de' ? 'Upgrade für AI' : 'Upgrade for AI'}
                      </button>
                    ) : null}
                    {typeof aiSummary === 'string' && aiSummary.trim().length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setIsSummaryOpen((current) => !current)}
                        className="wa-toggle-btn"
                      >
                        {isSummaryOpen
                          ? currentLanguage === 'de'
                            ? 'Ausblenden'
                            : 'Hide'
                          : currentLanguage === 'de'
                            ? 'Anzeigen'
                            : 'Show'}
                        <ChevronDown
                          style={{
                            width: 18,
                            height: 18,
                            transform: isSummaryOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 180ms ease',
                          }}
                        />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        void handleGenerateSummary();
                      }}
                      disabled={!canGenerateSummary || aiSummaryLoading}
                      title={!canGenerateSummary ? disabledGenerateMessage : undefined}
                      className="wa-generate-btn"
                    >
                      <Sparkles style={{ width: 16, height: 16 }} />
                      {aiSummaryLoading
                        ? currentLanguage === 'de'
                          ? 'Generiere...'
                          : 'Generating...'
                        : currentLanguage === 'de'
                          ? 'AI-Zusammenfassung generieren'
                          : 'Generate AI Summary'}
                    </button>
                  </div>
                </div>

                {aiSummaryLoading ? (
                  <div className="wa-ai-loading">
                    <Sparkles className="wa-spin-slow" style={{ width: 24, height: 24, color: '#3c83f6' }} />
                    <p>{currentLanguage === 'de' ? 'Generiere AI-Zusammenfassung...' : 'Generating AI summary...'}</p>
                  </div>
                ) : null}

                {isSummaryOpen ? (
                  <div className="wa-ai-content">
                    {typeof aiSummary === 'string' && aiSummary.trim().length > 0 ? (
                      <div className="wa-ai-grid">
                        {aiSummarySections.map((section) => (
                          <section
                            key={`ai-summary-${section.key}`}
                            className={`wa-ai-block wa-ai-block--${section.key}`}
                          >
                            <h4 className={`wa-ai-block-title wa-ai-block-title--${section.key}`}>
                              {section.title}
                            </h4>
                            <div className="wa-ai-list">
                              {section.bullets.map((bullet, index) => (
                                <p key={`ai-summary-${section.key}-${index}`} className="wa-ai-line">
                                  {bullet}
                                </p>
                              ))}
                            </div>
                          </section>
                        ))}
                      </div>
                    ) : (
                      <p className="wa-muted-lg">
                        {currentLanguage === 'de'
                          ? 'Noch keine AI-Zusammenfassung vorhanden.'
                          : 'No AI summary generated yet.'}
                      </p>
                    )}
                  </div>
                ) : null}
              </section>

              {!normalizedAnalysis ? (
                <div className="wa-empty-card">
                  No analysis data is available.
                </div>
              ) : (
                <div className="wa-report-stack">
                  <h3 className="wa-detail-heading">
                    {currentLanguage === 'de' ? 'Detaillierter technischer Bericht' : 'Detailed Technical Report'}
                  </h3>
                  <section className="wa-section-card">
                    <div className="wa-section-header">
                      <h3 className="wa-section-title">Response Meta</h3>
                      <ChevronDown style={{ width: 18, height: 18, color: '#64748b' }} />
                    </div>
                    <div className="wa-section-body">
                      <div className="wa-field-row" style={{ borderBottom: 'none' }}>
                        <span className="wa-field-key">success</span>
                        {typeof normalizedAnalysis.success === 'boolean' ? (
                          normalizedAnalysis.success ? (
                            <Check
                              className="wa-boolean-icon"
                              style={{ color: '#22c55e', filter: 'drop-shadow(0 0 6px rgba(34,197,94,0.75))' }}
                            />
                          ) : (
                            <CloseX
                              className="wa-boolean-icon"
                              style={{ color: '#ef4444', filter: 'drop-shadow(0 0 6px rgba(239,68,68,0.75))' }}
                            />
                          )
                        ) : (
                          <span className="wa-field-value">{formatValue(normalizedAnalysis.success)}</span>
                        )}
                      </div>
                    </div>
                  </section>
                  {SECTION_KEYS.map((sectionKey) =>
                    renderSection(
                      sectionKey,
                      normalizedAnalysis[sectionKey],
                      openInfoKey,
                      setOpenInfoKey,
                      currentLanguage,
                    ),
                  )}
                </div>
              )}
            </div>
          </div>

          <style>{`
            .wa-modal-content {
              width: min(980px, calc(100vw - 2rem));
              max-height: 90vh;
              padding: 0;
              overflow: hidden;
              border: 1px solid rgba(148, 163, 184, 0.28);
              border-radius: 1rem;
              background: rgba(10, 15, 24, 0.98);
              color: #f8fafc;
            }
            .wa-modal-content h1,
            .wa-modal-content h2,
            .wa-modal-content h3,
            .wa-modal-content h4,
            .wa-modal-content p {
              margin: 0;
            }
            .wa-modal-shell {
              display: flex;
              flex-direction: column;
              height: 90vh;
              max-height: 90vh;
            }
            .wa-modal-close {
              position: absolute;
              top: 1rem;
              right: 1rem;
              z-index: 360;
              padding: 0.25rem;
              color: rgba(226, 232, 240, 0.9);
              transition: color 160ms ease, transform 200ms ease;
            }
            .wa-modal-close:hover {
              color: #ffffff;
              transform: scale(1.05);
            }
            .wa-modal-header {
              padding: 1.5rem;
              padding-right: 3.6rem;
              border-bottom: 1px solid rgba(148, 163, 184, 0.18);
              background: rgba(15, 23, 42, 0.5);
            }
            .wa-header-title-row {
              display: flex;
              align-items: center;
              gap: 0.5rem;
            }
            .wa-modal-title {
              font-size: 1.25rem;
              font-weight: 700;
              color: #f8fafc;
              line-height: 1.25;
            }
            .wa-modal-subtitle {
              margin-top: 0.3rem;
              font-size: 0.92rem;
              color: #94a3b8;
            }
            .wa-modal-scroll {
              flex: 1 1 auto;
              min-height: 0;
              overflow-y: auto;
              padding: 1.5rem;
              display: flex;
              flex-direction: column;
              gap: 1.25rem;
            }
            .wa-note {
              display: flex;
              flex-direction: column;
              gap: 0.4rem;
              padding: 1rem;
              border: 1px solid rgba(245, 158, 11, 0.3);
              border-radius: 0.75rem;
              background: rgba(245, 158, 11, 0.1);
            }
            .wa-note-title {
              font-size: 0.95rem;
              font-weight: 600;
              color: #fde68a;
            }
            .wa-note-text {
              font-size: 0.86rem;
              line-height: 1.45;
              color: rgba(254, 243, 199, 0.92);
            }
            .wa-ai-section {
              border: 1px solid rgba(148, 163, 184, 0.24);
              border-radius: 0.9rem;
              background: rgba(30, 41, 59, 0.5);
              padding: 1rem;
            }
            .wa-ai-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 1rem;
              flex-wrap: wrap;
            }
            .wa-ai-title {
              font-size: 1.06rem;
              font-weight: 600;
              color: #e2e8f0;
            }
            .wa-ai-controls {
              display: flex;
              align-items: center;
              gap: 0.5rem;
              flex-wrap: wrap;
            }
            .wa-toggle-btn,
            .wa-upgrade-btn {
              display: inline-flex;
              align-items: center;
              gap: 0.35rem;
              border-radius: 0.5rem;
              border: 1px solid rgba(100, 116, 139, 0.58);
              background: rgba(15, 23, 42, 0.6);
              color: #cbd5e1;
              padding: 0.4rem 0.7rem;
              font-size: 0.8rem;
              font-weight: 600;
              transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease;
            }
            .wa-toggle-btn:hover,
            .wa-upgrade-btn:hover {
              background: rgba(30, 41, 59, 0.88);
              border-color: rgba(148, 163, 184, 0.72);
              color: #f8fafc;
            }
            .wa-generate-btn {
              display: inline-flex;
              align-items: center;
              gap: 0.4rem;
              border-radius: 0.5rem;
              border: 1px solid rgba(60, 131, 246, 0.55);
              background: #3c83f6;
              color: #ffffff;
              padding: 0.5rem 0.85rem;
              font-size: 0.82rem;
              font-weight: 700;
              transition: background-color 160ms ease, border-color 160ms ease, opacity 160ms ease;
            }
            .wa-generate-btn:hover {
              background: #2f76e8;
              border-color: rgba(96, 165, 250, 0.85);
            }
            .wa-generate-btn:disabled {
              cursor: not-allowed;
              opacity: 0.6;
            }
            .wa-ai-loading {
              margin-top: 1rem;
              border: 1px dashed rgba(148, 163, 184, 0.3);
              border-radius: 1.3rem;
              background: rgba(31, 43, 63, 0.38);
              min-height: 108px;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              gap: 0.55rem;
              color: #94a3b8;
              font-size: 0.9rem;
              font-weight: 600;
            }
            .wa-spin-slow {
              animation: wa-spin-slow 2s linear infinite;
            }
            @keyframes wa-spin-slow {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
            .wa-ai-content {
              margin-top: 1rem;
            }
            .wa-ai-grid {
              display: grid;
              grid-template-columns: 1fr;
              gap: 1rem;
            }
            .wa-ai-block {
              border: 1px solid rgba(148, 163, 184, 0.24);
              border-radius: 2rem;
              background: rgba(41, 54, 78, 0.62);
              padding: 1.35rem 1.5rem 1.45rem;
              min-height: 198px;
              box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
            }
            .wa-ai-block-title {
              font-size: 0.72rem;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.12em;
              color: #7d90ad;
              margin: 0 0 0.85rem 0;
            }
            .wa-ai-block-title--businessOverview {
              color: #7185a4;
            }
            .wa-ai-block-title--strengths {
              color: #22d3a3;
            }
            .wa-ai-block-title--weaknesses {
              color: #ff4d78;
            }
            .wa-ai-block-title--howWeCanHelp {
              color: #3b82f6;
            }
            .wa-ai-list {
              display: flex;
              flex-direction: column;
              gap: 0.7rem;
              color: #cbd5e1;
              font-size: 1.04rem;
              line-height: 1.5;
              margin: 0;
              padding: 0;
            }
            .wa-ai-line {
              margin: 0;
              color: #cbd5e1;
            }
            .wa-ai-fallback {
              white-space: pre-wrap;
              color: #e2e8f0;
              font-size: 0.92rem;
              line-height: 1.5;
              border: 1px solid rgba(148, 163, 184, 0.2);
              border-radius: 0.75rem;
              background: rgba(15, 23, 42, 0.56);
              padding: 0.9rem;
            }
            .wa-empty-card {
              border: 1px solid rgba(148, 163, 184, 0.26);
              border-radius: 0.8rem;
              background: rgba(30, 41, 59, 0.5);
              padding: 1rem;
              color: #cbd5e1;
              font-size: 0.95rem;
            }
            .wa-detail-heading {
              font-size: 1.05rem;
              font-weight: 600;
              color: #e2e8f0;
            }
            .wa-report-stack {
              display: flex;
              flex-direction: column;
              gap: 0.9rem;
            }
            .wa-section-card {
              border: 1px solid rgba(148, 163, 184, 0.24);
              border-radius: 0.9rem;
              background: rgba(30, 41, 59, 0.5);
            }
            .wa-section-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 0.8rem;
              padding: 1rem 1.15rem;
              border-bottom: 1px solid rgba(148, 163, 184, 0.2);
              background: rgba(51, 65, 85, 0.46);
            }
            .wa-section-title {
              font-size: 0.95rem;
              font-weight: 600;
              color: #e2e8f0;
            }
            .wa-section-body {
              display: flex;
              flex-direction: column;
              padding: 0.8rem 1.15rem;
              background: linear-gradient(180deg, rgba(30, 41, 59, 0.26) 0%, rgba(30, 41, 59, 0.18) 100%);
            }
            .wa-field-row {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 1rem;
              min-height: 52px;
              border-bottom: 1px solid rgba(148, 163, 184, 0.14);
              padding: 0.1rem 0;
            }
            .wa-field-key {
              display: inline-flex;
              align-items: center;
              gap: 0.45rem;
              color: #cbd5e1;
              font-size: 0.9rem;
              line-height: 1.35;
              word-break: break-word;
            }
            .wa-field-value {
              max-width: 65%;
              word-break: break-word;
              text-align: right;
              color: #f1f5f9;
              font-size: 0.9rem;
              line-height: 1.35;
            }
            .wa-info-button {
              width: 1.2rem;
              height: 1.2rem;
              min-width: 1.2rem;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              border-radius: 9999px;
              border: 1px solid rgba(51, 65, 85, 0.9);
              background: rgba(15, 23, 42, 0.55);
              font-size: 0.68rem;
              font-weight: 700;
              transition: border-color 160ms ease, box-shadow 160ms ease, color 160ms ease;
            }
            .wa-info-button:hover {
              border-color: rgba(96, 165, 250, 0.85);
              color: #ecfeff !important;
              box-shadow: 0 0 0 1px rgba(59,130,246,0.75), 0 0 10px rgba(59,130,246,0.28);
            }
            .wa-boolean-icon {
              width: 1.4rem;
              height: 1.4rem;
              min-width: 1.4rem;
            }
            .wa-info-box {
              margin: 0.25rem 0 0.55rem;
              border-radius: 0.55rem;
              border: 1px solid rgba(100, 116, 139, 0.35);
              background: rgba(15, 23, 42, 0.55);
              padding: 0.6rem 0.75rem;
              color: #cbd5e1;
              font-size: 0.78rem;
              line-height: 1.45;
            }
            .wa-info-ideal {
              margin-top: 0.25rem;
              color: rgba(226, 232, 240, 0.95);
              font-weight: 600;
            }
            .wa-muted-lg {
              color: #cbd5e1;
              font-size: 0.95rem;
              line-height: 1.45;
            }
            .wa-modal-scroll::-webkit-scrollbar {
              width: 6px;
            }
            .wa-modal-scroll::-webkit-scrollbar-track {
              background: transparent;
            }
            .wa-modal-scroll::-webkit-scrollbar-thumb {
              background: rgba(60, 131, 246, 0.38);
              border-radius: 999px;
            }
            @media (min-width: 900px) {
              .wa-ai-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
              }
            }
            @media (max-width: 899px) {
              .wa-modal-content {
                width: calc(100vw - 0.75rem) !important;
                max-height: 94dvh !important;
              }
              .wa-modal-shell {
                height: 94dvh;
                max-height: 94dvh;
              }
              .wa-modal-header {
                padding: 1rem;
                padding-right: 2.9rem;
              }
              .wa-modal-scroll {
                padding: 1rem;
                gap: 1rem;
              }
              .wa-field-row {
                min-height: 44px;
              }
              .wa-ai-block {
                border-radius: 1.25rem;
                min-height: 0;
                padding: 1rem 1.05rem 1.05rem;
              }
              .wa-ai-list {
                font-size: 0.98rem;
              }
              .wa-ai-controls {
                width: 100%;
              }
              .wa-generate-btn {
                margin-left: auto;
              }
            }
            @media (max-width: 640px) {
              .wa-modal-content {
                width: calc(100vw - 0.4rem) !important;
                border-radius: 0.9rem;
              }
              .wa-modal-close {
                top: 0.7rem;
                right: 0.7rem;
              }
              .wa-modal-title {
                font-size: 1.05rem;
                line-height: 1.25;
              }
              .wa-modal-subtitle {
                font-size: 0.84rem;
              }
              .wa-note,
              .wa-ai-section,
              .wa-section-body,
              .wa-section-header {
                padding-left: 0.75rem;
                padding-right: 0.75rem;
              }
              .wa-ai-header {
                gap: 0.75rem;
              }
              .wa-ai-controls {
                gap: 0.45rem;
              }
              .wa-toggle-btn,
              .wa-upgrade-btn,
              .wa-generate-btn {
                width: 100%;
                justify-content: center;
              }
              .wa-field-row {
                gap: 0.6rem;
                align-items: flex-start;
                padding: 0.45rem 0;
              }
              .wa-field-key {
                font-size: 0.84rem;
              }
              .wa-field-value {
                max-width: 56%;
                font-size: 0.82rem;
              }
            }
          `}</style>
        </DialogContent>
      </Dialog>
      <AppAlertToast
        message={summaryError}
        onClose={() => setSummaryError(null)}
        variant="error"
      />
    </>
  );
}
