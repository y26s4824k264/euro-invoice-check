import type { SupportedLocale } from '../config/monetization';

export interface CopyBundle {
  htmlLang: string;
  pageTitle: string;
  metaDescription: string;
  brandSubtitle: string;
  privacyBadge: string;
  deadlineBanner: string;
  heroTitle: string;
  heroSubtitle: string;
  ctaPro: string;
  tabValidate: string;
  tabViewer: string;
  tabGenerate: string;
  dropzoneTitle: string;
  dropzoneSub: string;
  chooseFile: string;
  pasteLabel: string;
  pastePlaceholder: string;
  btnValidate: string;
  samplesHeading: string;
  sampleDe: string;
  sampleFr: string;
  samplePl: string;
  sampleBroken: string;
  statusValid: string;
  statusInvalid: string;
  scoreLabel: string;
  errorsLabel: string;
  warningsLabel: string;
  formatLabel: string;
  issuesHeading: string;
  noIssues: string;
  colCode: string;
  colSeverity: string;
  colField: string;
  colDetails: string;
  viewerEmpty: string;
  sellerHeading: string;
  buyerHeading: string;
  metaHeading: string;
  linesHeading: string;
  colLineNo: string;
  colLineDesc: string;
  colLineQty: string;
  colLineUnit: string;
  colLineVat: string;
  colLineNet: string;
  netTotal: string;
  vatTotal: string;
  grandTotal: string;
  btnDownloadJson: string;
  btnPrint: string;
  genHeading: string;
  genSub: string;
  genFormatLabel: string;
  genLoadPreset: string;
  genBtnGenerate: string;
  genBtnDownload: string;
  genBtnValidateOutput: string;
  partnersHeading: string;
  partnersSub: string;
  proTitle: string;
  proDesc: string;
  proFeatures: string[];
  proCheckoutCta: string;
  proApiCta: string;
  proClose: string;
  footerDisclaimer: string;
}

export const TRANSLATIONS: Record<SupportedLocale, CopyBundle> = {
  de: {
    htmlLang: 'de',
    pageTitle: 'EuroInvoiceCheck — XRechnung, ZUGFeRD & KSeF Validator (100 % Lokal)',
    metaDescription:
      'Kostenloser E-Rechnung Validator, Visualisierer und XML-Generator für XRechnung 3.0, ZUGFeRD 2.x, Factur-X und KSeF FA(3). 100 % DSGVO-konform lokal im Browser.',
    brandSubtitle: 'EU E-Rechnung Compliance Hub · 2027 Ready',
    privacyBadge: '100 % Lokal im Browser · DSGVO-konform · 0 % Daten-Upload',
    deadlineBanner:
      'E-Rechnungspflicht Deutschland (01.01.2027 >800 T€) & Polen KSeF FA(3) (01.01.2027) · Frankreich SME (01.09.2027)',
    heroTitle: 'XRechnung, ZUGFeRD & KSeF FA(3) sofort im Browser prüfen',
    heroSubtitle:
      'Ziehen Sie Ihre XML- oder ZUGFeRD/Factur-X PDF/A-3 Datei hinein. EN 16931 Prüfung, Klartext-Ansicht und XML-Erstellung — ohne dass Daten Ihr Gerät verlassen.',
    ctaPro: 'Batch & API (Pro)',
    tabValidate: '1. Prüfen (Validator)',
    tabViewer: '2. Klartext-Ansicht',
    tabGenerate: '3. XML erstellen',
    dropzoneTitle: 'XML- oder ZUGFeRD / Factur-X PDF-Datei hier ablegen',
    dropzoneSub: 'Unterstützt XRechnung (UBL / CII), ZUGFeRD 2.x, Factur-X PDF/A-3, Peppol BIS 3.0 & Polen KSeF FA(3)',
    chooseFile: 'Datei auswählen',
    pasteLabel: 'Oder XML direkt einfügen:',
    pastePlaceholder: '<?xml version="1.0" encoding="UTF-8"?> ...',
    btnValidate: 'Jetzt lokal prüfen',
    samplesHeading: 'Schnelltest mit Beispieldateien:',
    sampleDe: 'DE XRechnung 3.0',
    sampleFr: 'FR/DE Factur-X CII',
    samplePl: 'PL KSeF FA(3)',
    sampleBroken: 'Fehlerhafte Rechnung',
    statusValid: 'KONFORM · Keine kritischen Fehler',
    statusInvalid: 'FEHLER GEFUNDEN · Ablehnungsrisiko',
    scoreLabel: 'Compliance-Score',
    errorsLabel: 'Fehler',
    warningsLabel: 'Warnungen',
    formatLabel: 'Erkanntes Format',
    issuesHeading: 'Prüfbericht (EN 16931 / BR-DE / KSeF)',
    noIssues: 'Alle geprüften Geschäftsregeln und Summenberechnungen sind korrekt.',
    colCode: 'Regel',
    colSeverity: 'Status',
    colField: 'Feld',
    colDetails: 'Beschreibung & Lösung',
    viewerEmpty: 'Prüfen Sie zuerst eine XML- oder PDF/A-3 Rechnung im Tab „Prüfen“, um die lesbare Vorschau anzuzeigen.',
    sellerHeading: 'Verkäufer (BT-27)',
    buyerHeading: 'Käufer (BT-44)',
    metaHeading: 'Rechnungsdaten',
    linesHeading: 'Rechnungspositionen',
    colLineNo: 'Pos.',
    colLineDesc: 'Leistung / Artikel',
    colLineQty: 'Menge',
    colLineUnit: 'Einzelpreis',
    colLineVat: 'MwSt.',
    colLineNet: 'Netto',
    netTotal: 'Nettosumme',
    vatTotal: 'Umsatzsteuer',
    grandTotal: 'Bruttogesamtbetrag',
    btnDownloadJson: 'JSON exportieren',
    btnPrint: 'Als PDF drucken',
    genHeading: 'Konforme E-Rechnung XML generieren',
    genSub: 'Erstellen Sie lokal eine gültige XRechnung 3.0, ZUGFeRD/Factur-X CII oder KSeF FA(3) XML-Datei.',
    genFormatLabel: 'Zielformat',
    genLoadPreset: 'Vorlage laden:',
    genBtnGenerate: 'XML generieren',
    genBtnDownload: 'XML herunterladen',
    genBtnValidateOutput: 'Erzeugte XML prüfen',
    partnersHeading: 'Empfohlene Buchhaltungs- & Automatisierungspartner',
    partnersSub: 'Für vollautomatische Dauerrechnungen, DATEV-Export und PDP/KSeF-Übermittlung.',
    proTitle: 'Batch-Verarbeitung & Entwickler-API',
    proDesc: 'Prüfen und konvertieren Sie Hunderte Rechnungen automatisch über n8n, Make, MCP-Agents oder unsere REST-API.',
    proFeatures: [
      'Unbegrenzte Batch-Prüfung (XML + ZUGFeRD/Factur-X PDF/A-3)',
      'Pay-per-Event API & nativer MCP-Endpoint auf Apify',
      'Automatisierte CSV/JSON-zu-XRechnung / Factur-X / KSeF FA(3) Pipelines',
      'Direkte Rechnungstellung über MoR (inkl. korrekter USt.-Abrechnung)',
    ],
    proCheckoutCta: 'Pro-Paket freischalten',
    proApiCta: 'Apify API öffnen',
    proClose: 'Schließen',
    footerDisclaimer:
      'Hinweis: Dieses lokale Tool prüft EN 16931, KoSIT BR-DE und KSeF FA(3) Kernregeln direkt im Browser. Es ersetzt keine verbindliche Steuerberatung.',
  },
  fr: {
    htmlLang: 'fr',
    pageTitle: 'EuroInvoiceCheck — Validateur Factur-X, XRechnung & KSeF (100 % Local)',
    metaDescription:
      'Validateur, lecteur et générateur gratuit Factur-X, ZUGFeRD, XRechnung et KSeF FA(3). 100 % conforme RGPD, traitement intégral dans votre navigateur.',
    brandSubtitle: 'Hub Conformité Facture Électronique UE · 2026–2027',
    privacyBadge: '100 % Local dans votre navigateur · RGPD · 0 % téléversement',
    deadlineBanner:
      'Réforme Facture Électronique France (ETI 2026 · PME/TPE 01/09/2027) · Allemagne & Pologne KSeF (01/01/2027)',
    heroTitle: 'Vérifiez vos fichiers Factur-X, XRechnung et KSeF en 1 clic',
    heroSubtitle:
      'Déposez un fichier XML ou PDF/A-3 Factur-X / ZUGFeRD. Extraction XML locale, contrôle EN 16931, vue lisible et génération XML sans jamais envoyer vos données.',
    ctaPro: 'Lot & API (Pro)',
    tabValidate: '1. Valider',
    tabViewer: '2. Vue lisible',
    tabGenerate: '3. Générer XML',
    dropzoneTitle: 'Glissez-déposez un fichier XML ou PDF/A-3 Factur-X ici',
    dropzoneSub: 'Compatible Factur-X / ZUGFeRD 2.x (PDF/A-3 & CII), XRechnung (UBL), Peppol BIS 3.0 & KSeF FA(3)',
    chooseFile: 'Choisir un fichier',
    pasteLabel: 'Ou collez directement votre XML :',
    pastePlaceholder: '<?xml version="1.0" encoding="UTF-8"?> ...',
    btnValidate: 'Valider localement',
    samplesHeading: 'Tester avec un exemple :',
    sampleDe: 'DE XRechnung 3.0',
    sampleFr: 'FR Factur-X CII',
    samplePl: 'PL KSeF FA(3)',
    sampleBroken: 'Facture avec erreurs',
    statusValid: 'CONFORME · Aucune erreur bloquante',
    statusInvalid: 'ERREURS DÉTECTÉES · Risque de rejet PDP',
    scoreLabel: 'Score Conformité',
    errorsLabel: 'Erreurs',
    warningsLabel: 'Avertissements',
    formatLabel: 'Format détecté',
    issuesHeading: 'Rapport de conformité (EN 16931 / Factur-X / KSeF)',
    noIssues: 'Toutes les règles métier et vérifications arithmétiques sont valides.',
    colCode: 'Règle',
    colSeverity: 'Gravité',
    colField: 'Champ',
    colDetails: 'Détail et correction',
    viewerEmpty: 'Validez d’abord une facture XML ou PDF/A-3 dans l’onglet « Valider » pour afficher l’aperçu lisible.',
    sellerHeading: 'Vendeur (BT-27)',
    buyerHeading: 'Acheteur (BT-44)',
    metaHeading: 'Informations facture',
    linesHeading: 'Lignes de facturation',
    colLineNo: 'N°',
    colLineDesc: 'Désignation',
    colLineQty: 'Qté',
    colLineUnit: 'PU HT',
    colLineVat: 'TVA',
    colLineNet: 'Total HT',
    netTotal: 'Total HT',
    vatTotal: 'Total TVA',
    grandTotal: 'Total TTC',
    btnDownloadJson: 'Exporter JSON',
    btnPrint: 'Imprimer / PDF',
    genHeading: 'Générer une facture électronique XML',
    genSub: 'Créez instantanément un fichier Factur-X CII, XRechnung UBL 2.1 ou KSeF FA(3) valide.',
    genFormatLabel: 'Format cible',
    genLoadPreset: 'Charger un modèle :',
    genBtnGenerate: 'Générer le XML',
    genBtnDownload: 'Télécharger .xml',
    genBtnValidateOutput: 'Valider ce XML',
    partnersHeading: 'Plateformes PDP & logiciels comptables recommandés',
    partnersSub: 'Pour l’émission automatisée et la transmission réglementaire PDP / PPF.',
    proTitle: 'Traitement par lot & API Développeur',
    proDesc: 'Automatisez la validation et la conversion Factur-X / XRechnung / KSeF via n8n, Make, agents MCP ou API REST.',
    proFeatures: [
      'Validation en masse illimitée (XML + PDF/A-3 hybrides)',
      'API Pay-per-Event et serveur MCP natif sur Apify',
      'Conversion automatisée JSON/CSV vers Factur-X / XRechnung / KSeF FA(3)',
      'Facturation conforme UE gérée via Merchant of Record',
    ],
    proCheckoutCta: 'Accéder à l’offre Pro',
    proApiCta: 'Ouvrir l’API Apify',
    proClose: 'Fermer',
    footerDisclaimer:
      'Information : Cet outil vérifie les règles clés EN 16931, Factur-X et KSeF FA(3) localement dans le navigateur. Ne remplace pas un expert-comptable.',
  },
  pl: {
    htmlLang: 'pl',
    pageTitle: 'EuroInvoiceCheck — Walidator KSeF FA(3), XRechnung i Factur-X (100% Lokalnie)',
    metaDescription:
      'Darmowy walidator, podgląd i generator XML dla KSeF FA(3), XRechnung i Factur-X. 100% RODO — pliki nie opuszczają Twojej przeglądarki.',
    brandSubtitle: 'Centrum Zgodności e-Faktur UE · KSeF FA(3) 2027',
    privacyBadge: '100% Lokalnie w przeglądarce · Zgodne z RODO · 0% wysyłki danych',
    deadlineBanner:
      'Obowiązkowy KSeF FA(3) w Polsce i e-Faktura B2B w Niemczech od 01.01.2027 · Francja SME 01.09.2027',
    heroTitle: 'Sprawdź fakturę KSeF FA(3), XRechnung i Factur-X w sekundę',
    heroSubtitle:
      'Przeciągnij plik XML lub PDF/A-3 (ZUGFeRD / Factur-X). Walidacja schematu FA(3), sum kontrolnych NIP/IBAN, podgląd faktury i generator XML bez wysyłania pliku na serwer.',
    ctaPro: 'API i Tryb Zbiorczy',
    tabValidate: '1. Walidacja',
    tabViewer: '2. Podgląd faktury',
    tabGenerate: '3. Generator XML',
    dropzoneTitle: 'Upuść plik XML KSeF FA(3) lub PDF/A-3 tutaj',
    dropzoneSub: 'Obsługuje Polska KSeF FA(3), Niemcy XRechnung 3.0, ZUGFeRD / Factur-X PDF/A-3 oraz Peppol BIS 3.0',
    chooseFile: 'Wybierz plik',
    pasteLabel: 'Lub wklej kod XML bezpośrednio:',
    pastePlaceholder: '<?xml version="1.0" encoding="UTF-8"?> ...',
    btnValidate: 'Sprawdź lokalnie',
    samplesHeading: 'Przetestuj na gotowym przykładzie:',
    sampleDe: 'DE XRechnung 3.0',
    sampleFr: 'FR Factur-X CII',
    samplePl: 'PL KSeF FA(3)',
    sampleBroken: 'Błędna faktura',
    statusValid: 'POPRAWNA · Brak błędów krytycznych',
    statusInvalid: 'WYKRYTO BŁĘDY · Ryzyko odrzucenia',
    scoreLabel: 'Ocena zgodności',
    errorsLabel: 'Błędy',
    warningsLabel: 'Ostrzeżenia',
    formatLabel: 'Wykryty format',
    issuesHeading: 'Raport walidacji (KSeF FA(3) / EN 16931)',
    noIssues: 'Wszystkie sprawdzone reguły strukturalne, NIP/IBAN oraz sumy są poprawne.',
    colCode: 'Kod',
    colSeverity: 'Poziom',
    colField: 'Pole',
    colDetails: 'Opis i wskazówka',
    viewerEmpty: 'Najpierw sprawdź fakturę XML lub PDF/A-3 w zakładce „Walidacja“, aby zobaczyć czytelny podgląd.',
    sellerHeading: 'Sprzedawca (Podmiot1)',
    buyerHeading: 'Nabywca (Podmiot2)',
    metaHeading: 'Dane faktury',
    linesHeading: 'Pozycje na fakturze',
    colLineNo: 'Lp.',
    colLineDesc: 'Nazwa towaru / usługi',
    colLineQty: 'Ilość',
    colLineUnit: 'Cena netto',
    colLineVat: 'VAT',
    colLineNet: 'Wartość netto',
    netTotal: 'Razem netto',
    vatTotal: 'Podatek VAT',
    grandTotal: 'Do zapłaty brutto',
    btnDownloadJson: 'Eksportuj JSON',
    btnPrint: 'Drukuj / PDF',
    genHeading: 'Wygeneruj fakturę ustrukturyzowaną XML',
    genSub: 'Utwórz poprawny plik KSeF FA(3), XRechnung UBL 2.1 lub ZUGFeRD/Factur-X CII lokalnie.',
    genFormatLabel: 'Format docelowy',
    genLoadPreset: 'Wczytaj szablon:',
    genBtnGenerate: 'Generuj XML',
    genBtnDownload: 'Pobierz .xml',
    genBtnValidateOutput: 'Sprawdź wygenerowany XML',
    partnersHeading: 'Polecane systemy księgowe z integracją KSeF',
    partnersSub: 'Do automatycznej wysyłki faktur do bramki MF KSeF i pełnej księgowości.',
    proTitle: 'Walidacja Zbiorcza i API (Apify / MCP)',
    proDesc: 'Zautomatyzuj sprawdzanie i konwersję setek faktur KSeF FA(3) oraz EN 16931 przez n8n, Make lub API.',
    proFeatures: [
      'Masowa walidacja XML oraz hybrydowych PDF/A-3 bez limitów',
      'API Pay-per-Event oraz integracja MCP na platformie Apify',
      'Automatyczne generowanie XML z danych JSON/CSV',
      'Pełna faktura VAT za pośrednictwem Merchant of Record',
    ],
    proCheckoutCta: 'Odblokuj pakiet Pro',
    proApiCta: 'Otwórz API na Apify',
    proClose: 'Zamknij',
    footerDisclaimer:
      'Uwaga: Narzędzie weryfikuje kluczowe reguły KSeF FA(3) i EN 16931 lokalnie w przeglądarce. Nie zastępuje doradztwa podatkowego.',
  },
  en: {
    htmlLang: 'en',
    pageTitle: 'EuroInvoiceCheck — Free EU E-Invoice Validator (XRechnung, Factur-X, KSeF FA(3))',
    metaDescription:
      '100% browser-local EU e-invoice validator, human-readable viewer, and XML generator for German XRechnung / ZUGFeRD, French Factur-X, and Polish KSeF FA(3).',
    brandSubtitle: 'EU E-Invoice Compliance Hub · 2027 Ready',
    privacyBadge: '100% Local in Browser · GDPR-Safe · Zero File Upload',
    deadlineBanner:
      'Mandatory Deadlines: Germany B2B (>€800k) & Poland KSeF FA(3) on Jan 1, 2027 · France SMEs on Sep 1, 2027',
    heroTitle: 'Validate XRechnung, Factur-X & KSeF FA(3) Invoices Instantly',
    heroSubtitle:
      'Drop an XML file or hybrid ZUGFeRD / Factur-X PDF/A-3. Runs EN 16931, KoSIT BR-DE, and Polish KSeF FA(3) checks plus human-readable preview completely offline in your browser.',
    ctaPro: 'Batch & API (Pro)',
    tabValidate: '1. Validate',
    tabViewer: '2. Human Viewer',
    tabGenerate: '3. Generate XML',
    dropzoneTitle: 'Drop XML or ZUGFeRD / Factur-X PDF/A-3 file here',
    dropzoneSub: 'Supports XRechnung (UBL 2.1 / CII), ZUGFeRD 2.x, Factur-X PDF/A-3, Peppol BIS 3.0 & Poland KSeF FA(3)',
    chooseFile: 'Choose File',
    pasteLabel: 'Or paste raw XML directly:',
    pastePlaceholder: '<?xml version="1.0" encoding="UTF-8"?> ...',
    btnValidate: 'Validate Locally',
    samplesHeading: 'Try an instant sample:',
    sampleDe: 'DE XRechnung 3.0',
    sampleFr: 'FR Factur-X CII',
    samplePl: 'PL KSeF FA(3)',
    sampleBroken: 'Broken Sample',
    statusValid: 'COMPLIANT · No blocking errors found',
    statusInvalid: 'ERRORS DETECTED · Rejection risk',
    scoreLabel: 'Compliance Score',
    errorsLabel: 'Errors',
    warningsLabel: 'Warnings',
    formatLabel: 'Detected Format',
    issuesHeading: 'Validation Report (EN 16931 / BR-DE / KSeF FA(3))',
    noIssues: 'All checked business rules, tax ID checksums, and line arithmetic passed.',
    colCode: 'Rule',
    colSeverity: 'Severity',
    colField: 'Field',
    colDetails: 'Details & Fix',
    viewerEmpty: 'Validate an XML or PDF/A-3 invoice in the Validate tab first to inspect the human-readable layout.',
    sellerHeading: 'Seller (BT-27)',
    buyerHeading: 'Buyer (BT-44)',
    metaHeading: 'Invoice Metadata',
    linesHeading: 'Line Items',
    colLineNo: '#',
    colLineDesc: 'Item / Service',
    colLineQty: 'Qty',
    colLineUnit: 'Unit Price',
    colLineVat: 'VAT',
    colLineNet: 'Line Net',
    netTotal: 'Net Total',
    vatTotal: 'VAT Total',
    grandTotal: 'Grand Total',
    btnDownloadJson: 'Export JSON',
    btnPrint: 'Print / Save PDF',
    genHeading: 'Generate Compliant EU E-Invoice XML',
    genSub: 'Create spec-compliant XRechnung 3.0 UBL, ZUGFeRD/Factur-X CII, or Poland KSeF FA(3) XML locally.',
    genFormatLabel: 'Target Standard',
    genLoadPreset: 'Load country preset:',
    genBtnGenerate: 'Generate XML',
    genBtnDownload: 'Download .xml',
    genBtnValidateOutput: 'Validate Generated XML',
    partnersHeading: 'Recommended Accounting & API Automation Tools',
    partnersSub: 'Automate high-volume invoicing, PDP clearance, or batch compliance pipelines.',
    proTitle: 'Batch Processing & Developer API',
    proDesc: 'Automate bulk XRechnung, Factur-X, and KSeF FA(3) checks & generation via REST API, n8n, Make, or AI Agents (MCP).',
    proFeatures: [
      'Unlimited bulk XML & hybrid PDF/A-3 extraction/validation',
      'Pay-per-Event API & native MCP support on Apify Store',
      'Automated JSON/CSV to XRechnung / Factur-X / KSeF FA(3) pipelines',
      'Tax-compliant global invoicing via Merchant of Record',
    ],
    proCheckoutCta: 'Unlock Pro Pack',
    proApiCta: 'Open Apify API',
    proClose: 'Close',
    footerDisclaimer:
      'Disclaimer: Performs local structural, checksum, and EN 16931 / KSeF FA(3) business rule validation in-browser. Not a substitute for formal tax advice.',
  },
};
