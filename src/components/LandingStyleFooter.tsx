import { useI18n } from '../i18n';

interface LandingStyleFooterProps {
  onNavigateDatenschutz: () => void;
  onNavigateImpressum: () => void;
  onNavigateCookiePolicy: () => void;
  onNavigateFeatures: () => void;
  onNavigateWorkflow: () => void;
  onNavigatePricing: () => void;
  onNavigateFaq: () => void;
}

export function LandingStyleFooter({
  onNavigateDatenschutz,
  onNavigateImpressum,
  onNavigateCookiePolicy,
  onNavigateFeatures,
  onNavigateWorkflow,
  onNavigatePricing,
  onNavigateFaq,
}: LandingStyleFooterProps) {
  const { language, t } = useI18n();

  const isGerman = language === 'de';

  return (
    <footer className="border-t border-[#2A303C] bg-[#151921] pb-8 pt-16 text-sm">
      <div className="mx-auto w-full max-w-[1200px] px-6 md:px-8">
        <div className="mb-12 grid grid-cols-1 gap-12 md:grid-cols-3">
          <div className="md:col-span-1">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex size-6 items-center justify-center rounded bg-gradient-to-br from-blue-600 to-cyan-500 text-white">
                <span className="text-xs font-bold">⚡</span>
              </div>
              <span className="font-bold text-white">{t('common.appName')}</span>
            </div>
            <p className="text-[#94A3B8]">
              {isGerman
                ? 'Einfach, intuitiv und für Teams gebaut, die ohne unnötige Arbeit mehr Abschlüsse erzielen wollen.'
                : 'Simple, intuitive, and built for teams who want to close more deals without the busy work.'}
            </p>
          </div>

          <div>
            <h4 className="mb-4 font-bold text-white">{isGerman ? 'Produkt' : 'Product'}</h4>
            <ul className="space-y-2 text-[#94A3B8]">
              <li>
                <button
                  type="button"
                  onClick={onNavigateFeatures}
                  className="transition-colors hover:text-[#3B82F6]"
                >
                  {isGerman ? 'Funktionen' : 'Features'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateWorkflow}
                  className="transition-colors hover:text-[#3B82F6]"
                >
                  {t('header.howItWorks')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigatePricing}
                  className="transition-colors hover:text-[#3B82F6]"
                >
                  {t('header.pricing')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateFaq}
                  className="transition-colors hover:text-[#3B82F6]"
                >
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-bold text-white">{isGerman ? 'Rechtliches' : 'Legal'}</h4>
            <ul className="space-y-2 text-[#94A3B8]">
              <li>
                <button
                  type="button"
                  onClick={onNavigateDatenschutz}
                  className="transition-colors hover:text-[#3B82F6]"
                >
                  {t('footer.privacyPolicy')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateImpressum}
                  className="transition-colors hover:text-[#3B82F6]"
                >
                  {t('footer.termsOfService')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateCookiePolicy}
                  className="transition-colors hover:text-[#3B82F6]"
                >
                  {isGerman ? 'Cookie-Richtlinie' : 'Cookie Policy'}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-[#2A303C] pt-8 md:flex-row">
          <p className="text-[#64748B]">{t('footer.copyright')}</p>
          <div className="flex gap-4">
            <a
              className="text-[#64748B] transition-colors hover:text-white"
              href="mailto:leadgenerator@gmail.com"
              aria-label="Email"
            >
              <span className="material-symbols-outlined">mail</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
