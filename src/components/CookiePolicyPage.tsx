import { useI18n } from '../i18n';

export function CookiePolicyPage() {
  const { language } = useI18n();
  const isGerman = language === 'de';

  return (
    <main className="relative mx-auto w-full max-w-[1200px] px-6 pb-20 pt-12">
      <section
        className="rounded-[28px] border p-8 md:p-10"
        style={{
          borderColor: 'rgba(59, 130, 246, 0.22)',
          background:
            'linear-gradient(160deg, rgba(18, 27, 46, 0.95) 0%, rgba(11, 19, 34, 0.95) 100%)',
          boxShadow:
            '0 0 0 1px rgba(30, 58, 138, 0.18), 0 24px 80px rgba(2, 6, 23, 0.45), 0 0 40px rgba(37, 99, 235, 0.14)',
        }}
      >
        <div className="mb-8 border-b border-white/10 pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
            {isGerman ? 'Cookie-Richtlinie' : 'Cookie Policy'}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
            {isGerman
              ? 'Hier erklären wir, welche Cookies wir verwenden, warum wir sie einsetzen und wie du deine Cookie-Einstellungen verwalten kannst.'
              : 'This page explains which cookies we use, why we use them, and how you can manage your cookie preferences.'}
          </p>
        </div>

        <div className="space-y-8 text-sm leading-7 text-slate-300 md:text-[15px]">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              {isGerman ? '1. Was sind Cookies?' : '1. What are cookies?'}
            </h2>
            <p>
              {isGerman
                ? 'Cookies sind kleine Textdateien, die auf deinem Endgerät gespeichert werden. Sie helfen dabei, grundlegende Funktionen der Website bereitzustellen und die Nutzung zu verbessern.'
                : 'Cookies are small text files stored on your device. They help provide core website functionality and improve your experience.'}
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              {isGerman ? '2. Welche Cookies wir verwenden' : '2. Which cookies we use'}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <h3 className="text-base font-semibold text-white">
                  {isGerman ? 'Notwendige Cookies' : 'Necessary cookies'}
                </h3>
                <p className="mt-2 text-slate-300">
                  {isGerman
                    ? 'Diese Cookies sind für den Betrieb der Plattform erforderlich, z. B. für Login, Sicherheit und Spracheinstellungen.'
                    : 'These cookies are required to run the platform, for example login, security, and language preferences.'}
                </p>
              </article>

              <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <h3 className="text-base font-semibold text-white">
                  {isGerman ? 'Analyse-Cookies' : 'Analytics cookies'}
                </h3>
                <p className="mt-2 text-slate-300">
                  {isGerman
                    ? 'Diese Cookies helfen uns zu verstehen, wie Besucher die Website nutzen, damit wir Struktur und Performance verbessern können.'
                    : 'These cookies help us understand how visitors use the site so we can improve structure and performance.'}
                </p>
              </article>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              {isGerman
                ? '3. Verwaltung deiner Einstellungen'
                : '3. Managing your preferences'}
            </h2>
            <p>
              {isGerman
                ? 'Du kannst Cookie-Einstellungen jederzeit über dein Browser-Setup anpassen oder gespeicherte Cookies löschen. Wenn du notwendige Cookies deaktivierst, können zentrale Funktionen der Website eingeschränkt sein.'
                : 'You can adjust cookie settings anytime in your browser or delete stored cookies. If you disable necessary cookies, core functionality may be limited.'}
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              {isGerman ? '4. Kontakt' : '4. Contact'}
            </h2>
            <p>
              {isGerman
                ? 'Bei Fragen zu dieser Cookie-Richtlinie kannst du uns unter '
                : 'If you have questions about this Cookie Policy, contact us at '}
              <a
                href="mailto:leadgenerator@gmail.com"
                className="font-medium text-blue-300 underline decoration-blue-400/60 underline-offset-2 transition-colors hover:text-blue-200"
              >
                leadgenerator@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}
