import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const SITE_ORIGIN = 'https://y26s4824k264.github.io/euro-invoice-check';

const LOCALE_STATIC_SEO = {
  de: {
    lang: 'de',
    title: 'EuroInvoiceCheck — XRechnung, ZUGFeRD & KSeF Validator (100 % Lokal)',
    description:
      'Kostenloser E-Rechnung Validator, Visualisierer und XML-Generator für XRechnung 3.0, ZUGFeRD 2.x, Factur-X und KSeF FA(3). 100 % DSGVO-konform lokal im Browser.',
    heroTitle: 'XRechnung, ZUGFeRD & KSeF FA(3) sofort im Browser prüfen',
    heroSubtitle:
      'Ziehen Sie Ihre XML- oder ZUGFeRD/Factur-X PDF/A-3 Datei hinein. EN 16931 Prüfung, Klartext-Ansicht und XML-Erstellung — ohne dass Daten Ihr Gerät verlassen.',
  },
  fr: {
    lang: 'fr',
    title: 'EuroInvoiceCheck — Validateur Factur-X, XRechnung & KSeF (100 % Local)',
    description:
      'Validateur, lecteur et générateur gratuit Factur-X, ZUGFeRD, XRechnung et KSeF FA(3). 100 % conforme RGPD, traitement intégral dans votre navigateur.',
    heroTitle: 'Vérifiez vos fichiers Factur-X, XRechnung et KSeF en 1 clic',
    heroSubtitle:
      'Déposez un fichier XML ou PDF/A-3 Factur-X / ZUGFeRD. Extraction XML locale, contrôle EN 16931, vue lisible et génération XML sans jamais envoyer vos données.',
  },
  pl: {
    lang: 'pl',
    title: 'EuroInvoiceCheck — Walidator KSeF FA(3), XRechnung i Factur-X (100% Lokalnie)',
    description:
      'Darmowy walidator, podgląd i generator XML dla KSeF FA(3), XRechnung i Factur-X. 100% RODO — pliki nie opuszczają Twojej przeglądarki.',
    heroTitle: 'Sprawdź fakturę KSeF FA(3), XRechnung i Factur-X w sekundę',
    heroSubtitle:
      'Przeciągnij plik XML lub PDF/A-3 (ZUGFeRD / Factur-X). Walidacja schematu FA(3), sum kontrolnych NIP/IBAN, podgląd faktury i generator XML bez wysyłania pliku na serwer.',
  },
  en: {
    lang: 'en',
    title: 'EuroInvoiceCheck — Free EU E-Invoice Validator (XRechnung, Factur-X, KSeF FA(3))',
    description:
      '100% browser-local EU e-invoice validator, human-readable viewer, and XML generator for German XRechnung / ZUGFeRD, French Factur-X, and Polish KSeF FA(3).',
    heroTitle: 'Validate XRechnung, Factur-X & KSeF FA(3) Invoices Instantly',
    heroSubtitle:
      'Drop an XML file or hybrid ZUGFeRD / Factur-X PDF/A-3. Runs EN 16931, KoSIT BR-DE, and Polish KSeF FA(3) checks plus human-readable preview completely offline in your browser.',
  },
} as const;

function escapeHtml(val: string): string {
  return val.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function localizedStaticPagesPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'localized-static-pages',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;
      const baseHtml = fs.readFileSync(indexPath, 'utf8');

      for (const [locale, meta] of Object.entries(LOCALE_STATIC_SEO)) {
        const canonicalUrl = `${SITE_ORIGIN}/${locale}/`;
        let html = baseHtml;
        html = html.replace(/<html\s+lang="[^"]*"/i, `<html lang="${meta.lang}"`);
        html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
        html = html.replace(
          /<meta\s+name="description"[\s\S]*?\/>/i,
          `<meta name="description" content="${escapeHtml(meta.description)}" />`,
        );
        html = html.replace(
          /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i,
          `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
        );
        html = html.replace(
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/i,
          `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
        );
        html = html.replace(
          /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i,
          `<meta property="og:url" content="${canonicalUrl}" />`,
        );
        html = html.replace(
          /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
          `<link rel="canonical" href="${canonicalUrl}" />`,
        );
        html = html.replace(
          /<h1 id="heroTitle">[\s\S]*?<\/h1>/i,
          `<h1 id="heroTitle">${escapeHtml(meta.heroTitle)}</h1>`,
        );
        html = html.replace(
          /<p class="hero-sub" id="heroSubtitle">[\s\S]*?<\/p>/i,
          `<p class="hero-sub" id="heroSubtitle">${escapeHtml(meta.heroSubtitle)}</p>`,
        );

        const targetDir = path.join(outDir, locale);
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
      }
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/euro-invoice-check/',
  plugins: [localizedStaticPagesPlugin()],
  build: {
    target: 'esnext',
    outDir: 'dist',
    sourcemap: false,
  },
});
