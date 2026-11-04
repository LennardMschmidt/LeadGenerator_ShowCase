import { useI18n } from '../i18n';

export function ImpressumPage() {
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
            {isGerman ? 'Impressum' : 'Legal Notice (Impressum)'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 md:text-base">
            {isGerman
              ? 'Angaben gemäß § 5 DDG sowie Kontaktinformationen für diese Website.'
              : 'Legal information according to German law (§ 5 DDG) and contact details for this website.'}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="mb-2 text-lg font-semibold text-white">
              {isGerman ? 'Website' : 'Website'}
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              {isGerman
                ? 'Dieses Impressum gilt für alle Angebote unter der Domain leadgenerator.agency inklusive aller Subdomains.'
                : 'This legal notice applies to all content under leadgenerator.agency including all subdomains.'}
            </p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="mb-2 text-lg font-semibold text-white">
              {isGerman ? 'Verantwortlich' : 'Responsible Party'}
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              Max Mustermann
              <br />
              Musterstraße 1
              <br />
              10115 Berlin
              <br />
              Deutschland
            </p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="mb-2 text-lg font-semibold text-white">
              {isGerman ? 'Kontakt' : 'Contact'}
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              Telefon: +49 30 12345678
              <br />
              E-Mail:{' '}
              <a
                href="mailto:info@example.com"
                className="font-medium text-blue-300 underline decoration-blue-400/60 underline-offset-2 transition-colors hover:text-blue-200"
              >
                info@example.com
              </a>
            </p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="mb-2 text-lg font-semibold text-white">
              {isGerman ? 'Vertretungsberechtigte Person' : 'Authorized Representative'}
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              {isGerman ? 'Max Mustermann, Inhaberin' : 'Max Mustermann, Owner'}
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
