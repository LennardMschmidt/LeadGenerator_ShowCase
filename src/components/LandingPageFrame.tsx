import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n, type AppLanguage } from '../i18n';
import landingTemplateHtml from '../../newLandingPage.html?raw';

interface FaqItem {
  question: string;
  answer: string;
}

type LandingSectionId = 'features' | 'workflow' | 'pricing' | 'faq';

export interface LandingPageFrameProps {
  isAuthenticated: boolean;
  onLoginClick: () => void;
  onStartTrial: (prefilledEmail?: string) => void;
  onDashboardClick: () => void;
  onNavigateImpressum: () => void;
  onNavigateDatenschutz: () => void;
  onNavigateCookiePolicy: () => void;
  scrollRequest?: {
    sectionId: LandingSectionId;
    nonce: number;
  } | null;
}

type LandingFrameAction =
  | 'login_or_dashboard'
  | 'start_trial'
  | 'start_trial_with_email'
  | 'navigate_impressum'
  | 'navigate_datenschutz'
  | 'navigate_cookie_policy';

interface LandingFrameActionMessage {
  type: 'landing-frame-action';
  action: LandingFrameAction;
  email?: string;
}

interface LandingFrameHeightMessage {
  type: 'landing-frame-height';
  height: number;
}

interface LandingFrameLanguageMessage {
  type: 'landing-frame-language';
  language: AppLanguage;
}

interface LandingFrameSectionOffsetMessage {
  type: 'landing-frame-section-offset';
  sectionId: string;
  top: number;
}

type TranslateFn = (key: string) => string;

interface LandingStaticCopy {
  documentTitle: string;
  nav: {
    features: string;
    howItWorks: string;
    pricing: string;
    faq: string;
  };
  heroBadge: string;
  watchDemo: string;
  features: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    cards: Array<{ title: string; description: string }>;
  };
  workflow: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    panel: {
      processingLeads: string;
      realTime: string;
      analyzingWebsite: string;
      contactVerification: string;
      emailDeliverability: string;
      done: string;
      draftingOutreachHook: string;
      pending: string;
    };
  };
  results: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    humanVerified: string;
    outreachReady: string;
    whyGoodLead: string;
    contactEmail: string;
    contactPhone: string;
    contactWebsite: string;
  };
  pricing: {
    title: string;
    subtitle: string;
    mostPopular: string;
    trialNote: string;
    plans: {
      standard: {
        name: string;
        price: string;
        period: string;
        description: string;
        button: string;
        features: string[];
      };
      pro: {
        name: string;
        price: string;
        period: string;
        description: string;
        button: string;
        features: string[];
      };
      expert: {
        name: string;
        price: string;
        period: string;
        description: string;
        button: string;
        features: string[];
      };
    };
  };
  faq: {
    titlePrefix: string;
    titleHighlight: string;
  };
  cta: {
    titlePrefix: string;
    titleHighlight: string;
    description: string;
    emailPlaceholder: string;
    getStarted: string;
  };
  footer: {
    description: string;
    productTitle: string;
    legalTitle: string;
    productLinks: {
      features: string;
      howItWorks: string;
      pricing: string;
      faq: string;
    };
    cookiePolicy: string;
  };
  languageSwitcher: {
    englishLabel: string;
    germanLabel: string;
  };
}

const LANDING_STATIC_COPY: Record<AppLanguage, LandingStaticCopy> = {
  en: {
    documentTitle: 'Lead Generator - Find businesses that need what you sell',
    nav: {
      features: 'Features',
      howItWorks: 'How it Works',
      pricing: 'Pricing',
      faq: 'FAQ',
    },
    heroBadge: 'v2.0: Now with AI Reasoning',
    watchDemo: 'Watch Demo',
    features: {
      titlePrefix: 'Everything you need to',
      titleHighlight: 'stay organized',
      subtitle:
        'Our platform combines powerful discovery tools with CRM capabilities to keep your sales pipeline flowing smoothly.',
      cards: [
        {
          title: 'Lead Generation & Evaluation',
          description:
            'System generates leads and evaluates them against your specific business context to ensure relevance.',
        },
        {
          title: 'Conversion-Based Tiers',
          description:
            'Leads are grouped into tiers (Most Valuable, Probable, Raw) representing their probability of success.',
        },
        {
          title: 'Problem Signal Filtering',
          description:
            'Filter leads by 10+ business problems (e.g., outdated website, low ratings, no booking setup) to find pain points.',
        },
        {
          title: 'Rich Business Intelligence',
          description:
            'Access deep business info, verified contact details, and reachability data for every prospect.',
        },
        {
          title: 'AI Website Analysis',
          description:
            'Automated checks to pinpoint specific digital weaknesses you can reference in your pitch.',
        },
        {
          title: 'AI Contact Suggestions',
          description:
            'Tailored outreach angles that explain why this is a good lead based on the data found.',
        },
      ],
    },
    workflow: {
      badge: 'WORKFLOW',
      titlePrefix: 'How it',
      titleHighlight: 'Works',
      panel: {
        processingLeads: 'Processing Leads',
        realTime: 'Real-time evaluation',
        analyzingWebsite: 'Analyzing Website Content',
        contactVerification: 'Contact Verification',
        emailDeliverability: 'Email deliverability confirmed',
        done: 'Done',
        draftingOutreachHook: 'Drafting Outreach Hook',
        pending: 'Pending',
      },
    },
    results: {
      titlePrefix: 'Results you can',
      titleHighlight: 'act on',
      subtitle:
        'You do not just get a list of names. Each lead includes practical context, clear reasoning, and contact paths so your next action is obvious.',
      humanVerified: 'Human Verified',
      outreachReady: 'Tailored Outreach Ready',
      whyGoodLead: 'Why this is a good lead',
      contactEmail: 'Email',
      contactPhone: 'Phone',
      contactWebsite: 'Website',
    },
    pricing: {
      title: 'Simple, Transparent Pricing',
      subtitle:
        'One token returns up to 120 results. Even the Standard plan gives you strong lead coverage.',
      mostPopular: 'Most Popular',
      trialNote: 'Includes a 3-day free trial. Cancel anytime.',
      plans: {
        standard: {
          name: 'Standard',
          price: '€39',
          period: '/month',
          description:
            'Perfect to start local outreach with Google Maps and website checks.',
          button: 'Choose Standard',
          features: [
            '180 search tokens/day',
            'Google Maps lead search',
            'Website analysis',
            'Save qualified leads',
          ],
        },
        pro: {
          name: 'Pro',
          price: '€59',
          period: '/month',
          description:
            'Includes AI Website Analysis and direct AI suggestions, plus LinkedIn profile discovery.',
          button: 'Choose Pro',
          features: [
            '380 search tokens/day',
            '500 AI evaluation tokens/month',
            'Google Maps lead search',
            'LinkedIn profile discovery',
            'AI website summary',
            'AI contact suggestions',
          ],
        },
        expert: {
          name: 'Expert',
          price: '€89',
          period: '/month',
          description:
            'Maximum volume with AI Website Analysis and direct AI suggestions at scale.',
          button: 'Choose Expert',
          features: [
            '700 search tokens/day',
            '1200 AI evaluation tokens/month',
            'All Pro features included',
            'Priority Support',
          ],
        },
      },
    },
    faq: {
      titlePrefix: 'Frequently Asked',
      titleHighlight: 'Questions',
    },
    cta: {
      titlePrefix: 'Stay on top of every',
      titleHighlight: 'effortlessly',
      description:
        'Manage leads, analytics, and team collaboration from one place. Start for free today.',
      emailPlaceholder: 'Enter your email',
      getStarted: 'Get Started',
    },
    footer: {
      description:
        'Simple, intuitive, and built for teams who want to close more deals without the busy work.',
      productTitle: 'Product',
      legalTitle: 'Legal',
      productLinks: {
        features: 'Features',
        howItWorks: 'How it Works',
        pricing: 'Pricing',
        faq: 'FAQ',
      },
      cookiePolicy: 'Cookie Policy',
    },
    languageSwitcher: {
      englishLabel: 'EN',
      germanLabel: 'DE',
    },
  },
  de: {
    documentTitle: 'Lead Generator - Finde Unternehmen, die dein Angebot brauchen',
    nav: {
      features: 'Funktionen',
      howItWorks: 'So funktioniert es',
      pricing: 'Preise',
      faq: 'FAQ',
    },
    heroBadge: 'v2.0: Jetzt mit KI-Begründung',
    watchDemo: 'Demo ansehen',
    features: {
      titlePrefix: 'Alles, was du brauchst, um',
      titleHighlight: 'organisiert zu bleiben',
      subtitle:
        'Unsere Plattform kombiniert starke Discovery-Tools mit CRM-Funktionalität für eine konstante, strukturierte Pipeline.',
      cards: [
        {
          title: 'Lead-Generierung & Bewertung',
          description:
            'Das System generiert Leads und bewertet sie anhand deines konkreten Business-Kontexts.',
        },
        {
          title: 'Conversion-basierte Tiers',
          description:
            'Leads werden in Tiers (Most Valuable, Probable, Raw) nach Erfolgswahrscheinlichkeit eingeteilt.',
        },
        {
          title: 'Problem-Signal-Filter',
          description:
            'Filtere nach 10+ Problemfeldern (z. B. veraltete Website, schlechte Bewertungen, kein Buchungssystem).',
        },
        {
          title: 'Detaillierte Business-Insights',
          description:
            'Erhalte umfassende Unternehmensinfos, verifizierte Kontaktdaten und Erreichbarkeitsdaten.',
        },
        {
          title: 'KI-Website-Analyse',
          description:
            'Automatische Checks zeigen konkrete digitale Schwachstellen für deine Ansprache.',
        },
        {
          title: 'KI-Kontaktvorschläge',
          description:
            'Maßgeschneiderte Outreach-Ansätze mit klarer Begründung, warum ein Lead passt.',
        },
      ],
    },
    workflow: {
      badge: 'ABLAUF',
      titlePrefix: 'So',
      titleHighlight: 'funktioniert es',
      panel: {
        processingLeads: 'Leads werden verarbeitet',
        realTime: 'Echtzeit-Bewertung',
        analyzingWebsite: 'Website-Inhalte werden analysiert',
        contactVerification: 'Kontaktprüfung',
        emailDeliverability: 'E-Mail-Zustellbarkeit bestätigt',
        done: 'Erledigt',
        draftingOutreachHook: 'Outreach-Hook wird erstellt',
        pending: 'Ausstehend',
      },
    },
    results: {
      titlePrefix: 'Ergebnisse, mit denen du direkt',
      titleHighlight: 'arbeiten kannst',
      subtitle:
        'Du bekommst nicht nur Namen. Jeder Lead enthält Kontext, klare Begründungen und direkte Kontaktpfade.',
      humanVerified: 'Menschlich verifiziert',
      outreachReady: 'Bereit für personalisierte Ansprache',
      whyGoodLead: 'Warum das ein guter Lead ist',
      contactEmail: 'E-Mail',
      contactPhone: 'Telefon',
      contactWebsite: 'Website',
    },
    pricing: {
      title: 'Einfache, transparente Preise',
      subtitle:
        'Ein Token liefert bis zu 120 Ergebnisse. Schon der Standard-Tarif bietet starke Lead-Abdeckung.',
      mostPopular: 'Am beliebtesten',
      trialNote: 'Inklusive 3-tägiger Testphase. Jederzeit kündbar.',
      plans: {
        standard: {
          name: 'Standard',
          price: '€39',
          period: '/Monat',
          description:
            'Perfekt für den Start mit lokaler Akquise über Google Maps und Website-Checks.',
          button: 'Standard wählen',
          features: [
            '180 Such-Tokens/Tag',
            'Google-Maps-Lead-Suche',
            'Website-Analyse',
            'Qualifizierte Leads speichern',
          ],
        },
        pro: {
          name: 'Pro',
          price: '€59',
          period: '/Monat',
          description:
            'Mit KI-Website-Analyse, direkten KI-Vorschlägen und LinkedIn-Profil-Finder.',
          button: 'Pro wählen',
          features: [
            '380 Such-Tokens/Tag',
            '500 KI-Evaluations-Tokens/Monat',
            'Google-Maps-Lead-Suche',
            'LinkedIn-Profil-Finder',
            'KI-Website-Zusammenfassung',
            'KI-Kontaktvorschläge',
          ],
        },
        expert: {
          name: 'Expert',
          price: '€89',
          period: '/Monat',
          description:
            'Maximales Volumen mit KI-Website-Analyse und KI-Vorschlägen auf Skalierung.',
          button: 'Expert wählen',
          features: [
            '700 Such-Tokens/Tag',
            '1200 KI-Evaluations-Tokens/Monat',
            'Alle Pro-Features inklusive',
            'Priorisierter Support',
          ],
        },
      },
    },
    faq: {
      titlePrefix: 'Häufig gestellte',
      titleHighlight: 'Fragen',
    },
    cta: {
      titlePrefix: 'Behalte jeden Kundenkontakt',
      titleHighlight: 'mühelos im Blick',
      description:
        'Verwalte Leads, Analysen und Team-Kollaboration an einem Ort. Starte heute kostenlos.',
      emailPlaceholder: 'E-Mail eingeben',
      getStarted: 'Jetzt starten',
    },
    footer: {
      description:
        'Einfach, intuitiv und für Teams gebaut, die mehr Abschlüsse ohne unnötige Arbeit wollen.',
      productTitle: 'Produkt',
      legalTitle: 'Rechtliches',
      productLinks: {
        features: 'Funktionen',
        howItWorks: 'So funktioniert es',
        pricing: 'Preise',
        faq: 'FAQ',
      },
      cookiePolicy: 'Cookie-Richtlinie',
    },
    languageSwitcher: {
      englishLabel: 'EN',
      germanLabel: 'DE',
    },
  },
};

const isLandingFrameActionMessage = (value: unknown): value is LandingFrameActionMessage => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const typed = value as Partial<LandingFrameActionMessage>;
  return (
    typed.type === 'landing-frame-action' &&
    typeof typed.action === 'string' &&
    [
      'login_or_dashboard',
      'start_trial',
      'start_trial_with_email',
      'navigate_impressum',
      'navigate_datenschutz',
      'navigate_cookie_policy',
    ].includes(typed.action)
  );
};

const isLandingFrameHeightMessage = (value: unknown): value is LandingFrameHeightMessage => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const typed = value as Partial<LandingFrameHeightMessage>;
  return typed.type === 'landing-frame-height' && typeof typed.height === 'number';
};

const isLandingFrameLanguageMessage = (value: unknown): value is LandingFrameLanguageMessage => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const typed = value as Partial<LandingFrameLanguageMessage>;
  return (
    typed.type === 'landing-frame-language' &&
    (typed.language === 'en' || typed.language === 'de')
  );
};

const isLandingFrameSectionOffsetMessage = (value: unknown): value is LandingFrameSectionOffsetMessage => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const typed = value as Partial<LandingFrameSectionOffsetMessage>;
  return (
    typed.type === 'landing-frame-section-offset' &&
    typeof typed.sectionId === 'string' &&
    typeof typed.top === 'number'
  );
};

const actionBridgeScript = String.raw`
(function () {
  const ACTION_EVENT = 'landing-frame-action';
  const HEIGHT_EVENT = 'landing-frame-height';
  const LANGUAGE_EVENT = 'landing-frame-language';
  const SECTION_OFFSET_EVENT = 'landing-frame-section-offset';
  const MEASURE_SECTION_EVENT = 'landing-frame-measure-section';

  const getContentHeight = () => {
    const footer = document.querySelector('footer');
    if (footer) {
      const footerRect = footer.getBoundingClientRect();
      return Math.ceil(footerRect.bottom + window.scrollY);
    }

    const root = document.documentElement;
    const body = document.body;
    return Math.max(
      root.scrollHeight,
      body.scrollHeight,
      root.offsetHeight,
      body.offsetHeight,
      root.clientHeight,
      body.clientHeight,
    );
  };

  const postHeight = () => {
    const height = getContentHeight();
    parent.postMessage({ type: HEIGHT_EVENT, height }, '*');
  };

  const postSectionOffset = (sectionId) => {
    if (!sectionId) {
      return;
    }

    const target = document.getElementById(sectionId);
    if (!target) {
      return;
    }

    const top = target.getBoundingClientRect().top + window.scrollY;
    parent.postMessage({ type: SECTION_OFFSET_EVENT, sectionId, top }, '*');
  };

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }

    const languageElement = target.closest('[data-app-language]');
    if (languageElement) {
      const language = languageElement.getAttribute('data-app-language');
      if (language === 'en' || language === 'de') {
        event.preventDefault();
        parent.postMessage({ type: LANGUAGE_EVENT, language }, '*');
      }
      return;
    }

    const actionElement = target.closest('[data-app-action]');
    if (!actionElement) {
      const sectionAnchor = target.closest('a[href^="#"]');
      if (sectionAnchor) {
        const href = sectionAnchor.getAttribute('href') || '';
        const sectionId = href.startsWith('#') ? href.slice(1) : '';
        if (sectionId) {
          event.preventDefault();
          postSectionOffset(sectionId);
        }
        return;
      }
      return;
    }

    const action = actionElement.getAttribute('data-app-action');
    if (!action) {
      return;
    }

    if (action === 'start_trial_with_email') {
      return;
    }

    event.preventDefault();
    parent.postMessage({ type: ACTION_EVENT, action }, '*');
  });

  document.addEventListener('submit', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLFormElement)) {
      return;
    }

    const action = target.getAttribute('data-app-action');
    if (action !== 'start_trial_with_email') {
      return;
    }

    event.preventDefault();
    const emailInput = target.querySelector('input[type="email"]');
    const email = emailInput instanceof HTMLInputElement ? emailInput.value.trim() : '';
    parent.postMessage({ type: ACTION_EVENT, action, email }, '*');
  });

  window.addEventListener('load', () => {
    postHeight();
    setTimeout(postHeight, 0);
    setTimeout(postHeight, 200);
  });

  window.addEventListener('resize', postHeight);

  window.addEventListener('message', (event) => {
    const payload = event && event.data;
    if (!payload || typeof payload !== 'object') {
      return;
    }

    if (payload.type === MEASURE_SECTION_EVENT && typeof payload.sectionId === 'string') {
      postSectionOffset(payload.sectionId);
    }
  });

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(postHeight);
    observer.observe(document.documentElement);
    observer.observe(document.body);
  }
})();
`;

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const setText = (scope: ParentNode | null, selector: string, value: string) => {
  if (!scope) {
    return;
  }
  const element = scope.querySelector(selector);
  if (element) {
    element.textContent = value;
  }
};

const replaceFaqItems = (doc: Document, faqItems: FaqItem[]) => {
  const faqSection = doc.querySelector('section#faq');
  if (!faqSection) {
    return;
  }

  const faqList = faqSection.querySelector('div.flex.flex-col.gap-4');
  if (!faqList) {
    return;
  }

  const template = faqList.querySelector('details');
  if (!template) {
    return;
  }

  faqList.innerHTML = '';

  faqItems.forEach((item) => {
    const detail = template.cloneNode(true) as HTMLElement;
    const summaryText = detail.querySelector('summary > span:first-child');
    if (summaryText) {
      summaryText.textContent = item.question;
    }

    const answerContainer = detail.querySelector('summary + div');
    if (answerContainer) {
      answerContainer.textContent = item.answer;
    }

    faqList.appendChild(detail);
  });
};

const replaceCurrencySymbols = (doc: Document) => {
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];

  let currentNode = walker.nextNode();
  while (currentNode) {
    const textNode = currentNode as Text;
    const parentTagName = textNode.parentElement?.tagName ?? '';
    if (parentTagName !== 'SCRIPT' && parentTagName !== 'STYLE') {
      nodes.push(textNode);
    }
    currentNode = walker.nextNode();
  }

  nodes.forEach((node) => {
    if (node.textContent?.includes('$')) {
      node.textContent = node.textContent.replace(/\$/g, '€');
    }
  });
};

const tightenFooterTransition = (doc: Document) => {
  const main = doc.querySelector('main');
  if (main && main.className.includes('pb-16')) {
    main.className = main.className.replace(/\bpb-16\b/, 'pb-0');
  }

  const ctaSection = doc.querySelector('main > section:last-of-type');
  if (ctaSection && ctaSection.className.includes('py-32')) {
    ctaSection.className = ctaSection.className
      .replace(/\bpy-32\b/, 'pt-32 pb-12')
      .replace(/\bmd:py-40\b/, 'md:pt-40 md:pb-16');
  }
};

const restructureFooter = (doc: Document) => {
  const footer = doc.querySelector('footer');
  const grid = footer?.querySelector('div.grid');
  if (!footer || !grid) {
    return;
  }

  const columns = Array.from(grid.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );

  const productColumn = columns.find((column) =>
    column.querySelector('h4')?.textContent?.trim().toLowerCase().includes('product'),
  );

  const companyColumn = columns.find((column) =>
    column.querySelector('h4')?.textContent?.trim().toLowerCase().includes('company'),
  );

  const legalColumn = columns.find((column) =>
    column.querySelector('h4')?.textContent?.trim().toLowerCase().includes('legal'),
  );

  if (companyColumn) {
    companyColumn.remove();
  }

  if (productColumn) {
    const productList = productColumn.querySelector('ul');
    if (productList) {
      productList.innerHTML = `
        <li><a class="hover:text-primary transition-colors" href="#features">Features</a></li>
        <li><a class="hover:text-primary transition-colors" href="#workflow">How it Works</a></li>
        <li><a class="hover:text-primary transition-colors" href="#pricing">Pricing</a></li>
        <li><a class="hover:text-primary transition-colors" href="#faq">FAQ</a></li>
      `;
    }
  }

  if (legalColumn) {
    const legalList = legalColumn.querySelector('ul');
    if (legalList) {
      legalList.innerHTML = `
        <li><a class="hover:text-primary transition-colors" href="#" data-app-action="navigate_datenschutz">Privacy Policy</a></li>
        <li><a class="hover:text-primary transition-colors" href="#" data-app-action="navigate_impressum">Terms of Service</a></li>
        <li><a class="hover:text-primary transition-colors" href="#" data-app-action="navigate_cookie_policy">Cookie Policy</a></li>
      `;
    }
  }

  grid.classList.remove('md:grid-cols-4');
  if (!grid.classList.contains('md:grid-cols-3')) {
    grid.classList.add('md:grid-cols-3');
  }

  const footerIcons = footer.querySelector('div.border-t div.flex.gap-4');
  if (footerIcons) {
    const icons = Array.from(footerIcons.querySelectorAll('a'));
    icons.forEach((anchor) => {
      const iconName = anchor.querySelector('span')?.textContent?.trim();
      if (iconName === 'public') {
        anchor.remove();
      }
      if (iconName === 'mail') {
        anchor.setAttribute('href', 'mailto:leadgenerator@gmail.com');
        anchor.setAttribute('aria-label', 'Email');
      }
    });
  }
};

const injectLanguageSelector = (doc: Document, language: AppLanguage) => {
  const headerActions = doc.querySelector('header div.flex.items-center.gap-4');
  if (!headerActions) {
    return;
  }

  const existing = headerActions.querySelector('[data-app-language-switcher]');
  if (existing) {
    return;
  }

  const switcher = doc.createElement('div');
  switcher.setAttribute('data-app-language-switcher', 'true');
  switcher.className =
    'hidden sm:inline-flex items-center rounded-lg border border-white/10 bg-surface/70 p-1 backdrop-blur-md';

  const enButton = doc.createElement('button');
  enButton.type = 'button';
  enButton.setAttribute('data-app-language', 'en');
  enButton.className =
    'h-7 min-w-[2.2rem] rounded-md px-2 text-[11px] font-semibold transition-colors ' +
    (language === 'en'
      ? 'bg-primary text-white shadow-[0_0_12px_rgba(59,130,246,0.25)]'
      : 'text-text-muted hover:text-white');
  enButton.textContent = LANDING_STATIC_COPY[language].languageSwitcher.englishLabel;

  const deButton = doc.createElement('button');
  deButton.type = 'button';
  deButton.setAttribute('data-app-language', 'de');
  deButton.className =
    'h-7 min-w-[2.2rem] rounded-md px-2 text-[11px] font-semibold transition-colors ' +
    (language === 'de'
      ? 'bg-primary text-white shadow-[0_0_12px_rgba(59,130,246,0.25)]'
      : 'text-text-muted hover:text-white');
  deButton.textContent = LANDING_STATIC_COPY[language].languageSwitcher.germanLabel;

  switcher.appendChild(enButton);
  switcher.appendChild(deButton);

  const loginAnchor = Array.from(headerActions.querySelectorAll('a')).find((anchor) =>
    anchor.className.includes('hidden sm:block'),
  );

  if (loginAnchor) {
    headerActions.insertBefore(switcher, loginAnchor);
  } else {
    headerActions.prepend(switcher);
  }
};

const localizeLandingContent = (
  doc: Document,
  language: AppLanguage,
  t: TranslateFn,
  workflowSteps: Array<{ title: string; description: string }>,
) => {
  const copy = LANDING_STATIC_COPY[language];

  doc.documentElement.lang = language;
  doc.title = copy.documentTitle;

  const header = doc.querySelector('header');
  if (header) {
    setText(header, 'span.font-bold.text-xl.tracking-tight.text-white', t('common.appName'));
    setText(header, 'a[href="#features"]', copy.nav.features);
    setText(header, 'a[href="#workflow"]', copy.nav.howItWorks);
    setText(header, 'a[href="#pricing"]', copy.nav.pricing);
    setText(header, 'a[href="#faq"]', copy.nav.faq);

    const headerActions = header.querySelector('div.flex.items-center.gap-4');
    const loginAnchor = Array.from(headerActions?.querySelectorAll('a') ?? []).find((anchor) =>
      anchor.className.includes('hidden sm:block'),
    );
    if (loginAnchor) {
      loginAnchor.textContent = t('header.logIn');
    }

    const headerPrimaryButton = headerActions?.querySelector('button');
    if (headerPrimaryButton) {
      headerPrimaryButton.textContent = t('header.tryFree');
    }
  }

  const heroSection = doc.querySelector('main > section:first-of-type');
  if (heroSection) {
    setText(heroSection, 'span.text-xs.font-medium.text-text-muted', copy.heroBadge);

    const heroTitle = heroSection.querySelector('h1');
    if (heroTitle) {
      heroTitle.innerHTML = `${escapeHtml(t('hero.titlePrefix'))} — <br class="hidden md:block"/><span class="text-gradient">${escapeHtml(t('hero.titleHighlight'))}</span>`;
    }

    setText(heroSection, 'p.text-lg.md\\:text-xl.text-text-muted', t('hero.description'));

    const heroButtons = Array.from(heroSection.querySelectorAll('button'));
    const primaryCta = heroButtons[0];
    const secondaryCta = heroButtons[1];
    const heroButtonsWrap = heroSection.querySelector('div.flex.flex-col.sm\\:flex-row.gap-4.mb-20');

    if (primaryCta) {
      primaryCta.innerHTML = `${escapeHtml(t('hero.primaryCta'))}<span class="material-symbols-outlined text-sm">arrow_forward</span>`;
    }

    if (secondaryCta) {
      secondaryCta.remove();
    }

    if (heroButtonsWrap) {
      heroButtonsWrap.className = 'flex flex-col sm:flex-row items-center justify-center gap-4 mb-20';
    }
  }

  const featuresSection = doc.querySelector('#features');
  if (featuresSection) {
    const featuresHeading = featuresSection.querySelector('div.text-center h2');
    if (featuresHeading) {
      featuresHeading.innerHTML = `${escapeHtml(copy.features.titlePrefix)} <span class="text-gradient">${escapeHtml(copy.features.titleHighlight)}</span>`;
    }

    setText(featuresSection, 'div.text-center p', copy.features.subtitle);

    const featureCards = Array.from(featuresSection.querySelectorAll('div.grid > div'));
    featureCards.forEach((card, index) => {
      const cardCopy = copy.features.cards[index];
      if (!cardCopy) {
        return;
      }

      setText(card, 'h3', cardCopy.title);
      setText(card, 'p', cardCopy.description);
    });
  }

  const workflowSection = doc.querySelector('#workflow');
  if (workflowSection) {
    setText(workflowSection, 'div.inline-block', copy.workflow.badge);

    const workflowHeading = workflowSection.querySelector('h2');
    if (workflowHeading) {
      workflowHeading.innerHTML = `${escapeHtml(copy.workflow.titlePrefix)} <span class="text-gradient">${escapeHtml(copy.workflow.titleHighlight)}</span>`;
    }

    const steps = Array.from(workflowSection.querySelectorAll('div.space-y-8 > div'));
    steps.forEach((step, index) => {
      const stepCopy = workflowSteps[index];
      if (!stepCopy) {
        return;
      }
      setText(step, 'h3', stepCopy.title);
      setText(step, 'p', stepCopy.description);
    });

    const statusRows = Array.from(workflowSection.querySelectorAll('div.space-y-4 > div'));
    const firstRow = statusRows[0];
    const secondRow = statusRows[1];
    const thirdRow = statusRows[2];

    setText(workflowSection, 'h4.text-white.font-semibold', copy.workflow.panel.processingLeads);
    setText(workflowSection, 'p.text-xs.text-text-dim', copy.workflow.panel.realTime);

    if (firstRow) {
      setText(firstRow, 'span.text-xs.text-white.font-medium', copy.workflow.panel.analyzingWebsite);
    }

    if (secondRow) {
      const labels = Array.from(secondRow.querySelectorAll('div.text-xs'));
      if (labels[0]) {
        labels[0].textContent = copy.workflow.panel.contactVerification;
      }
      if (labels[1]) {
        labels[1].textContent = copy.workflow.panel.emailDeliverability;
      }
      if (labels[2]) {
        labels[2].textContent = copy.workflow.panel.done;
      }
    }

    if (thirdRow) {
      setText(thirdRow, 'div.text-xs.text-white.font-medium', copy.workflow.panel.draftingOutreachHook);
      setText(thirdRow, 'div.text-xs.text-gray-500', copy.workflow.panel.pending);
    }
  }

  const resultsSection = doc.querySelector('#workflow + section');
  if (resultsSection) {
    const resultsHeading = resultsSection.querySelector('h2');
    if (resultsHeading) {
      resultsHeading.innerHTML = `${escapeHtml(copy.results.titlePrefix)} <span class="text-gradient">${escapeHtml(copy.results.titleHighlight)}</span>`;
    }
    setText(resultsSection, 'div.flex-1 p', copy.results.subtitle);
    setText(resultsSection, 'div.absolute.bottom-4.left-4.z-20 div.text-sm.font-bold', copy.results.humanVerified);
    setText(
      resultsSection,
      'div.absolute.bottom-4.left-4.z-20 div.text-xs.text-white\\/70',
      copy.results.outreachReady,
    );

    const resultCards = Array.from(resultsSection.querySelectorAll('div.grid.grid-cols-1.gap-6 > div'));
    resultCards.forEach((card) => {
      setText(card, 'span.text-xs.font-bold.uppercase.tracking-wider', copy.results.whyGoodLead);

      const contactButtons = Array.from(card.querySelectorAll('button'));
      if (contactButtons[0]) {
        contactButtons[0].innerHTML = `<span class="material-symbols-outlined text-sm">mail</span> ${escapeHtml(copy.results.contactEmail)}`;
      }
      if (contactButtons[1]) {
        contactButtons[1].innerHTML = `<span class="material-symbols-outlined text-sm">call</span> ${escapeHtml(copy.results.contactPhone)}`;
      }
      if (contactButtons[2]) {
        contactButtons[2].innerHTML = `<span class="material-symbols-outlined text-sm">language</span> ${escapeHtml(copy.results.contactWebsite)}`;
      }
    });
  }

  const pricingSection = doc.querySelector('#pricing');
  if (pricingSection) {
    setText(pricingSection, 'div.text-center h2', copy.pricing.title);
    setText(pricingSection, 'div.text-center p', copy.pricing.subtitle);

    const popularBadge = pricingSection.querySelector('div.absolute.top-0.left-1\\/2');
    if (popularBadge) {
      popularBadge.textContent = copy.pricing.mostPopular;
    }

    const pricingCards = Array.from(pricingSection.querySelectorAll('div.grid > div'));
    const planCopies = [
      copy.pricing.plans.standard,
      copy.pricing.plans.pro,
      copy.pricing.plans.expert,
    ];

    pricingCards.forEach((card, index) => {
      const planCopy = planCopies[index];
      if (!planCopy) {
        return;
      }

      setText(card, 'h3', planCopy.name);
      setText(card, 'span.text-4xl.font-black.text-white', planCopy.price);
      setText(card, 'span.text-text-dim', planCopy.period);
      setText(card, 'div.mb-6 p.text-xs', planCopy.description);
      setText(card, 'div.bg-surface-highlight\\/50 p', copy.pricing.trialNote);
      setText(card, 'button', planCopy.button);

      const featureRows = Array.from(card.querySelectorAll('div.space-y-4 > div'));
      featureRows.forEach((row, rowIndex) => {
        const featureText = planCopy.features[rowIndex];
        if (!featureText) {
          return;
        }
        const textElement = row.querySelector('span:last-child');
        if (textElement) {
          textElement.textContent = featureText;
        }
      });
    });
  }

  const faqSection = doc.querySelector('#faq');
  if (faqSection) {
    const faqTitle = faqSection.querySelector('h2');
    if (faqTitle) {
      faqTitle.innerHTML = `${escapeHtml(copy.faq.titlePrefix)} <br/><span class="text-primary">${escapeHtml(copy.faq.titleHighlight)}</span>`;
    }
  }

  const ctaSection = doc.querySelector('main > section:last-of-type');
  if (ctaSection) {
    const ctaTitle = ctaSection.querySelector('h2');
    if (ctaTitle) {
      if (language === 'de') {
        ctaTitle.innerHTML = `${escapeHtml(copy.cta.titlePrefix)} <br/><span class="text-gradient">${escapeHtml(copy.cta.titleHighlight)}</span>`;
      } else {
        ctaTitle.innerHTML = `${escapeHtml(copy.cta.titlePrefix)} <br/>customer, <span class="text-gradient">${escapeHtml(copy.cta.titleHighlight)}</span>`;
      }
    }

    setText(ctaSection, 'p', copy.cta.description);

    const emailInput = ctaSection.querySelector('input[type="email"]') as HTMLInputElement | null;
    if (emailInput) {
      emailInput.placeholder = copy.cta.emailPlaceholder;
    }

    const submitButton = ctaSection.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.textContent = copy.cta.getStarted;
    }
  }

  const footer = doc.querySelector('footer');
  if (footer) {
    setText(footer, 'span.font-bold.text-white', t('common.appName'));
    setText(footer, 'div.md\\:col-span-1 > p', copy.footer.description);

    const footerColumns = Array.from(footer.querySelectorAll('div.grid > div'));
    const productColumn = footerColumns.find((column) =>
      column.querySelector('a[href="#features"]'),
    );
    const legalColumn = footerColumns.find((column) =>
      column.querySelector('[data-app-action="navigate_datenschutz"]'),
    );

    if (productColumn) {
      setText(productColumn, 'h4', copy.footer.productTitle);
      setText(productColumn, 'a[href="#features"]', copy.footer.productLinks.features);
      setText(productColumn, 'a[href="#workflow"]', copy.footer.productLinks.howItWorks);
      setText(productColumn, 'a[href="#pricing"]', copy.footer.productLinks.pricing);
      setText(productColumn, 'a[href="#faq"]', copy.footer.productLinks.faq);
    }

    if (legalColumn) {
      setText(legalColumn, 'h4', copy.footer.legalTitle);
      setText(legalColumn, '[data-app-action="navigate_datenschutz"]', t('footer.privacyPolicy'));
      setText(legalColumn, '[data-app-action="navigate_impressum"]', t('footer.termsOfService'));
      setText(
        legalColumn,
        '[data-app-action="navigate_cookie_policy"]',
        copy.footer.cookiePolicy,
      );
    }

    setText(footer, 'div.border-t p.text-text-dim', t('footer.copyright'));
  }
};

const addActionMarkers = (doc: Document, isAuthenticated: boolean) => {
  const headerActions = doc.querySelector('header div.flex.items-center.gap-4');

  const loginAnchor = Array.from(headerActions?.querySelectorAll('a') ?? []).find((anchor) =>
    anchor.className.includes('hidden sm:block'),
  );

  if (loginAnchor) {
    loginAnchor.setAttribute('data-app-action', 'login_or_dashboard');
    loginAnchor.setAttribute('href', '#');
    if (isAuthenticated) {
      loginAnchor.textContent = 'Dashboard';
    }
  }

  const startTrialButtons: HTMLElement[] = [];

  const headerPrimaryButton = headerActions?.querySelector('button');
  if (headerPrimaryButton) {
    startTrialButtons.push(headerPrimaryButton as HTMLElement);
  }

  const heroSection = doc.querySelector('main > section:first-of-type');
  const heroButtons = Array.from(heroSection?.querySelectorAll('button') ?? []);
  if (heroButtons[0]) {
    startTrialButtons.push(heroButtons[0] as HTMLElement);
  }

  const pricingButtons = Array.from(doc.querySelectorAll('#pricing button'));
  pricingButtons.forEach((button) => {
    startTrialButtons.push(button as HTMLElement);
  });

  startTrialButtons.forEach((button) => {
    button.setAttribute('data-app-action', 'start_trial');
  });

  const forms = Array.from(doc.querySelectorAll('form'));
  forms.forEach((form) => {
    const submitButton = form.querySelector('button[type="submit"]');
    const label = submitButton?.textContent?.trim() ?? '';
    if (label.length > 0) {
      form.setAttribute('data-app-action', 'start_trial_with_email');
    }
  });
};

const injectBridgeScript = (doc: Document) => {
  const script = doc.createElement('script');
  script.textContent = actionBridgeScript;
  doc.body.appendChild(script);
};

const removeLegacyHeroBackground = (doc: Document) => {
  const heroImage = doc.querySelector('main > div.absolute img');
  heroImage?.remove();
};

const applyLandingLogo = (doc: Document) => {
  const logoSrc = '/logo.png';
  const candidates = [
    'header div.flex.items-center.gap-3 > div.size-9',
    'footer div.md\\:col-span-1 div.flex.items-center.gap-2.mb-4 > div.size-6',
  ];

  candidates.forEach((selector) => {
    const iconContainer = doc.querySelector<HTMLElement>(selector);
    if (!iconContainer) {
      return;
    }

    iconContainer.className = selector.includes('size-9')
      ? 'size-16 bg-transparent shadow-none overflow-visible'
      : 'size-12 bg-transparent shadow-none overflow-visible';
    iconContainer.innerHTML = '';
    iconContainer.style.background = 'transparent';
    iconContainer.style.boxShadow = 'none';
    iconContainer.style.borderRadius = '0';

    const image = doc.createElement('img');
    image.src = logoSrc;
    image.alt = 'Lead Generator logo';
    image.className = 'h-full w-full object-contain';
    image.style.transform = 'scale(1.24)';
    image.style.transformOrigin = 'center center';
    image.loading = 'eager';
    iconContainer.appendChild(image);
  });
};

const buildSrcDoc = (
  faqItems: FaqItem[],
  isAuthenticated: boolean,
  language: AppLanguage,
  t: TranslateFn,
  workflowSteps: Array<{ title: string; description: string }>,
): string => {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(landingTemplateHtml, 'text/html');

  replaceFaqItems(parsed, faqItems);
  replaceCurrencySymbols(parsed);
  tightenFooterTransition(parsed);
  restructureFooter(parsed);
  removeLegacyHeroBackground(parsed);
  applyLandingLogo(parsed);
  localizeLandingContent(parsed, language, t, workflowSteps);
  injectLanguageSelector(parsed, language);
  addActionMarkers(parsed, isAuthenticated);
  injectBridgeScript(parsed);

  return `<!DOCTYPE html>\n${parsed.documentElement.outerHTML}`;
};

export function LandingPageFrame({
  isAuthenticated,
  onLoginClick,
  onStartTrial,
  onDashboardClick,
  onNavigateImpressum,
  onNavigateDatenschutz,
  onNavigateCookiePolicy,
  scrollRequest,
}: LandingPageFrameProps) {
  const { raw, language, setLanguage, t } = useI18n();
  const faqItems = raw<FaqItem[]>('faq.items');
  const workflowSteps = raw<Array<{ title: string; description: string }>>('howItWorks.steps');
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [frameHeight, setFrameHeight] = useState(0);

  const srcDoc = useMemo(
    () => buildSrcDoc(faqItems, isAuthenticated, language, t, workflowSteps),
    [faqItems, isAuthenticated, language, t, workflowSteps],
  );

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) {
        return;
      }

      if (isLandingFrameLanguageMessage(event.data)) {
        if (event.data.language !== language) {
          setLanguage(event.data.language);
        }
        return;
      }

      if (isLandingFrameSectionOffsetMessage(event.data)) {
        const iframeRect = iframeRef.current?.getBoundingClientRect();
        if (!iframeRect) {
          return;
        }

        const absoluteTop = window.scrollY + iframeRect.top + event.data.top - 96;
        window.scrollTo({
          top: Math.max(0, absoluteTop),
          behavior: 'smooth',
        });
        return;
      }

      if (isLandingFrameActionMessage(event.data)) {
        switch (event.data.action) {
          case 'login_or_dashboard':
            if (isAuthenticated) {
              onDashboardClick();
            } else {
              onLoginClick();
            }
            return;
          case 'start_trial':
            onStartTrial();
            return;
          case 'start_trial_with_email':
            onStartTrial(event.data.email?.trim() || undefined);
            return;
          case 'navigate_impressum':
            onNavigateImpressum();
            return;
          case 'navigate_datenschutz':
            onNavigateDatenschutz();
            return;
          case 'navigate_cookie_policy':
            onNavigateCookiePolicy();
            return;
          default:
            return;
        }
      }

      if (isLandingFrameHeightMessage(event.data) && event.data.height > 0) {
        setFrameHeight(Math.ceil(event.data.height));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [
    isAuthenticated,
    language,
    onDashboardClick,
    onLoginClick,
    onNavigateCookiePolicy,
    onNavigateDatenschutz,
    onNavigateImpressum,
    onStartTrial,
    setLanguage,
  ]);

  useEffect(() => {
    if (!scrollRequest || !iframeRef.current?.contentWindow) {
      return;
    }

    const postScroll = () => {
      iframeRef.current?.contentWindow?.postMessage(
        {
          type: 'landing-frame-measure-section',
          sectionId: scrollRequest.sectionId,
        },
        '*',
      );
    };

    postScroll();
    const firstRetry = window.setTimeout(postScroll, 120);
    const secondRetry = window.setTimeout(postScroll, 360);
    const thirdRetry = window.setTimeout(postScroll, 720);
    const fourthRetry = window.setTimeout(postScroll, 1200);

    return () => {
      window.clearTimeout(firstRetry);
      window.clearTimeout(secondRetry);
      window.clearTimeout(thirdRetry);
      window.clearTimeout(fourthRetry);
    };
  }, [scrollRequest]);

  return (
    <div className="relative w-full">
      <iframe
        ref={iframeRef}
        title="Lead Generator Landing Page"
        srcDoc={srcDoc}
        className="block w-full border-0"
        style={{ height: frameHeight > 0 ? `${frameHeight}px` : '100vh' }}
        sandbox="allow-scripts allow-forms allow-popups"
      />
    </div>
  );
}
