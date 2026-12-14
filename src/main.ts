import { MONETIZATION_CONFIG, type SupportedLocale } from './config/monetization';
import { validateEInvoiceXml } from './engine/einvoice';
import { generateEInvoiceXml } from './engine/generator';
import { extractXmlFromPdfBytes } from './engine/pdfExtract';
import { PRESET_DE_XRECHNUNG, PRESET_FR_FACTURX, PRESET_PL_KSEF, SAMPLE_XMLS } from './engine/samples';
import type { GenerateInvoiceInput, GeneratorTargetFormat, ValidationReport } from './engine/types';
import { TRANSLATIONS } from './i18n/translations';

// Load focusgroup polyfill only when native support is missing (modern-web-guidance: tabs)
if (!Object.hasOwn(HTMLElement.prototype, 'focusGroup')) {
  import('@microsoft/focusgroup-polyfill')
    .then((mod) => {
      if (typeof mod.polyfill === 'function') mod.polyfill(document.body);
    })
    .catch(() => {
      // Graceful fallback handled by explicit click + arrow keyboard listeners below
    });
}

let currentLocale: SupportedLocale = detectInitialLocale();
let latestReport: ValidationReport | null = null;
let latestGeneratedXml = '';

function detectInitialLocale(): SupportedLocale {
  const pathMatch = window.location.pathname.match(/\/(de|fr|pl|en)(?:\/|$)/i);
  if (pathMatch) {
    const seg = pathMatch[1].toLowerCase();
    if (seg === 'de' || seg === 'fr' || seg === 'pl' || seg === 'en') return seg;
  }
  const params = new URLSearchParams(window.location.search);
  const q = params.get('lang')?.toLowerCase();
  if (q === 'de' || q === 'fr' || q === 'pl' || q === 'en') return q;
  const nav = (navigator.language || 'de').slice(0, 2).toLowerCase();
  if (nav === 'de' || nav === 'fr' || nav === 'pl' || nav === 'en') return nav;
  return 'de';
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node as T;
}

function setText(id: string, value: string): void {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

function formatMoney(amount: number | undefined, currency?: string): string {
  if (amount === undefined) return '—';
  return `${amount.toFixed(2)} ${currency ?? ''}`.trim();
}

/* ==================== Tabs (focusgroup + hidden="until-found" + beforematch) ==================== */
const tabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tab-btn'));
const tabPanels = [
  el<HTMLDivElement>('panel-validate'),
  el<HTMLDivElement>('panel-viewer'),
  el<HTMLDivElement>('panel-generate'),
];

function selectTab(index: number, focusTab = false): void {
  tabButtons.forEach((btn, i) => {
    const active = i === index;
    btn.setAttribute('aria-selected', String(active));
    btn.toggleAttribute('focusgroupstart', active);
    if (active) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focusTab) btn.focus();
    }
  });
  tabPanels.forEach((panel, i) => {
    const active = i === index;
    if (active) {
      panel.removeAttribute('hidden');
      panel.setAttribute('tabindex', '0');
    } else {
      panel.setAttribute('hidden', 'until-found');
      panel.removeAttribute('tabindex');
    }
  });
}

tabButtons.forEach((btn, i) => {
  btn.addEventListener('click', () => selectTab(i));
  btn.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      selectTab((i + 1) % tabButtons.length, true);
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      selectTab((i - 1 + tabButtons.length) % tabButtons.length, true);
    }
  });
});

tabPanels.forEach((panel, i) => {
  panel.addEventListener('beforematch', () => selectTab(i));
});

/* ==================== Light-Dismiss Modal Dialog + Safari Fallback ==================== */
const proDialog = el<HTMLDialogElement>('proDialog');
el<HTMLButtonElement>('openProBtn').addEventListener('click', () => {
  proDialog.showModal();
});

// MANDATORY fallback for browsers without <dialog closedby> support (e.g. Safari)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  proDialog.addEventListener('click', (event) => {
    if (event.target !== proDialog) return;
    const rect = proDialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) proDialog.close();
  });
}

/* ==================== Localization ==================== */
function applyLocale(locale: SupportedLocale): void {
  currentLocale = locale;
  const copy = TRANSLATIONS[locale];
  document.documentElement.lang = copy.htmlLang;
  document.title = copy.pageTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', copy.metaDescription);
  const canonEl = document.querySelector('link[rel="canonical"]');
  if (canonEl) {
    const hasLocalizedPath = /\/(de|fr|pl|en)(?:\/|$)/i.test(window.location.pathname);
    const hasLangParam = new URLSearchParams(window.location.search).has('lang');
    const targetHref =
      hasLocalizedPath || hasLangParam
        ? `https://y26s4824k264.github.io/euro-invoice-check/${locale}/`
        : 'https://y26s4824k264.github.io/euro-invoice-check/';
    canonEl.setAttribute('href', targetHref);
  }

  document.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === locale));
  });

  setText('brandSubtitle', copy.brandSubtitle);
  setText('privacyBadge', copy.privacyBadge);
  setText('deadlineBanner', copy.deadlineBanner);
  setText('heroTitle', copy.heroTitle);
  setText('heroSubtitle', copy.heroSubtitle);
  setText('openProBtn', copy.ctaPro);
  setText('tab-validate', copy.tabValidate);
  setText('tab-viewer', copy.tabViewer);
  setText('tab-generate', copy.tabGenerate);
  setText('dropzoneTitle', copy.dropzoneTitle);
  setText('dropzoneSub', copy.dropzoneSub);
  setText('chooseFileLabel', copy.chooseFile);
  setText('pasteLabel', copy.pasteLabel);
  el<HTMLTextAreaElement>('xmlInput').placeholder = copy.pastePlaceholder;
  setText('validateBtn', copy.btnValidate);
  setText('samplesHeading', copy.samplesHeading);
  setText('sampleDeBtn', copy.sampleDe);
  setText('sampleFrBtn', copy.sampleFr);
  setText('samplePlBtn', copy.samplePl);
  setText('sampleBrokenBtn', copy.sampleBroken);
  setText('formatLabel', copy.formatLabel);
  setText('scoreLabel', copy.scoreLabel);
  setText('errorsLabel', copy.errorsLabel);
  setText('warningsLabel', copy.warningsLabel);
  setText('issuesHeading', copy.issuesHeading);
  setText('noIssuesMsg', copy.noIssues);
  setText('thCode', copy.colCode);
  setText('thSeverity', copy.colSeverity);
  setText('thField', copy.colField);
  setText('thDetails', copy.colDetails);
  setText('viewerEmpty', copy.viewerEmpty);
  setText('sellerHeading', copy.sellerHeading);
  setText('buyerHeading', copy.buyerHeading);
  setText('metaHeading', copy.metaHeading);
  setText('linesHeading', copy.linesHeading);
  setText('thLineNo', copy.colLineNo);
  setText('thLineDesc', copy.colLineDesc);
  setText('thLineQty', copy.colLineQty);
  setText('thLineUnit', copy.colLineUnit);
  setText('thLineVat', copy.colLineVat);
  setText('thLineNet', copy.colLineNet);
  setText('netTotalLabel', copy.netTotal);
  setText('vatTotalLabel', copy.vatTotal);
  setText('grandTotalLabel', copy.grandTotal);
  setText('downloadJsonBtn', copy.btnDownloadJson);
  setText('printInvoiceBtn', copy.btnPrint);
  setText('genHeading', copy.genHeading);
  setText('genSub', copy.genSub);
  setText('genFormatLabel', copy.genFormatLabel);
  setText('genLoadPreset', copy.genLoadPreset);
  setText('genBtnGenerate', copy.genBtnGenerate);
  setText('genBtnDownload', copy.genBtnDownload);
  setText('genBtnValidateOutput', copy.genBtnValidateOutput);
  setText('partnersHeading', copy.partnersHeading);
  setText('partnersSub', copy.partnersSub);
  setText('proDialogTitle', copy.proTitle);
  setText('proDesc', copy.proDesc);
  setText('proCheckoutLink', copy.proCheckoutCta);
  setText('proApiLink', copy.proApiCta);
  setText('proCloseBtn', copy.proClose);
  setText('footerDisclaimer', copy.footerDisclaimer);

  // Sync stacked responsive table CSS label variables
  const issuesTable = el<HTMLTableElement>('issuesTable');
  issuesTable.style.setProperty('--label-2', JSON.stringify(copy.colSeverity));
  issuesTable.style.setProperty('--label-3', JSON.stringify(copy.colField));
  issuesTable.style.setProperty('--label-4', JSON.stringify(copy.colDetails));

  const linesTable = el<HTMLTableElement>('linesTable');
  linesTable.style.setProperty('--label-2', JSON.stringify(copy.colLineDesc));
  linesTable.style.setProperty('--label-3', JSON.stringify(copy.colLineQty));
  linesTable.style.setProperty('--label-4', JSON.stringify(copy.colLineUnit));
  linesTable.style.setProperty('--label-5', JSON.stringify(copy.colLineVat));
  linesTable.style.setProperty('--label-6', JSON.stringify(copy.colLineNet));

  // Pro modal links & list (pure DOM API, zero innerHTML)
  el<HTMLAnchorElement>('proCheckoutLink').href = MONETIZATION_CONFIG.proCheckoutUrl;
  el<HTMLAnchorElement>('proApiLink').href = MONETIZATION_CONFIG.apiMarketplaceUrl;
  const featureList = el<HTMLUListElement>('proFeaturesList');
  featureList.replaceChildren(
    ...copy.proFeatures.map((feat) => {
      const li = document.createElement('li');
      li.textContent = feat;
      return li;
    }),
  );

  // Localized Affiliate Partner cards
  const partnersGrid = el<HTMLDivElement>('partnersGrid');
  const partners = MONETIZATION_CONFIG.affiliates[locale];
  partnersGrid.replaceChildren(
    ...partners.map((p) => {
      const card = document.createElement('article');
      card.className = 'partner-card';

      const top = document.createElement('div');
      const badge = document.createElement('span');
      badge.className = 'partner-badge';
      badge.textContent = p.badge;
      const title = document.createElement('h3');
      title.textContent = p.name;
      title.style.marginTop = '0.5rem';
      const desc = document.createElement('p');
      desc.textContent = p.tagline;
      desc.style.marginTop = '0.35rem';
      top.append(badge, title, desc);

      const link = document.createElement('a');
      link.className = 'btn btn-secondary btn-sm';
      link.href = p.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer sponsored';
      link.textContent = p.cta;

      card.append(top, link);
      return card;
    }),
  );

  if (latestReport) renderReport(latestReport);
}

document.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const lang = btn.dataset.lang as SupportedLocale;
    if (lang) {
      const url = new URL(window.location.href);
      if (url.pathname.startsWith('/euro-invoice-check')) {
        url.pathname = `/euro-invoice-check/${lang}/`;
        url.searchParams.delete('lang');
      } else {
        url.searchParams.set('lang', lang);
      }
      window.history.replaceState({}, '', url.toString());
      applyLocale(lang);
    }
  });
});

/* ==================== Validation & Rendering (XSS-safe textContent only) ==================== */
function renderReport(report: ValidationReport): void {
  latestReport = report;
  const copy = TRANSLATIONS[currentLocale];
  const container = el<HTMLDivElement>('reportContainer');
  container.hidden = false;

  const banner = el<HTMLDivElement>('summaryBanner');
  banner.className = `summary-banner ${report.valid ? 'is-valid' : 'is-invalid'}`;
  banner.textContent = report.valid ? copy.statusValid : copy.statusInvalid;

  setText('kpiFormat', report.parsed.formatLabel);
  setText('kpiScore', `${report.score} / 100`);
  setText('kpiErrors', String(report.errorCount));
  setText('kpiWarnings', String(report.warningCount));

  const tbody = el<HTMLTableSectionElement>('issuesTbody');
  const noIssues = el<HTMLDivElement>('noIssuesMsg');
  const wrapper = el<HTMLDivElement>('issuesTableWrapper');

  if (report.issues.length === 0) {
    noIssues.hidden = false;
    wrapper.hidden = true;
    tbody.replaceChildren();
  } else {
    noIssues.hidden = true;
    wrapper.hidden = false;
    tbody.replaceChildren(
      ...report.issues.map((issue) => {
        const tr = document.createElement('tr');

        const th = document.createElement('th');
        th.textContent = issue.code;

        const tdSev = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = `badge badge-${issue.severity}`;
        badge.textContent = issue.severity;
        tdSev.append(badge);

        const tdField = document.createElement('td');
        tdField.textContent = issue.field;

        const tdDetails = document.createElement('td');
        tdDetails.textContent = issue.message;
        if (issue.hint) {
          const hint = document.createElement('span');
          hint.className = 'issue-hint';
          hint.textContent = issue.hint;
          tdDetails.append(hint);
        }

        tr.append(th, tdSev, tdField, tdDetails);
        return tr;
      }),
    );
  }

  renderViewer(report);
}

function formatPartyText(p: ValidationReport['parsed']['seller']): string {
  const parts = [
    p.name,
    p.street,
    [p.postalCode, p.city].filter(Boolean).join(' '),
    p.countryCode,
    p.vatId ? `VAT: ${p.vatId}` : undefined,
    p.nip ? `NIP: ${p.nip}` : undefined,
    p.email ? `Email: ${p.email}` : undefined,
    p.phone ? `Tel: ${p.phone}` : undefined,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join('\n') : '—';
}

function renderViewer(report: ValidationReport): void {
  const p = report.parsed;
  el<HTMLDivElement>('viewerEmpty').hidden = true;
  el<HTMLDivElement>('viewerContent').hidden = false;

  setText('sellerDetails', formatPartyText(p.seller));
  setText('buyerDetails', formatPartyText(p.buyer));

  const metaLines = [
    `Format: ${p.formatLabel}`,
    `No.: ${p.invoiceNumber ?? '—'}`,
    `Issue Date: ${p.issueDate ?? '—'}`,
    p.dueDate ? `Due Date: ${p.dueDate}` : undefined,
    p.buyerReference ? `Buyer Ref: ${p.buyerReference}` : undefined,
    p.iban ? `IBAN: ${p.iban}` : undefined,
  ].filter(Boolean);
  setText('metaDetails', metaLines.join('\n'));

  const tbody = el<HTMLTableSectionElement>('linesTbody');
  tbody.replaceChildren(
    ...p.lines.map((line) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.textContent = line.id;

      const tdName = document.createElement('td');
      tdName.textContent = line.name;

      const tdQty = document.createElement('td');
      tdQty.textContent = `${line.quantity}${line.unitCode ? ` ${line.unitCode}` : ''}`;

      const tdUnit = document.createElement('td');
      tdUnit.textContent = formatMoney(line.unitPrice, p.currency);

      const tdVat = document.createElement('td');
      tdVat.textContent = line.vatRate !== undefined ? `${line.vatRate}%` : '—';

      const tdNet = document.createElement('td');
      tdNet.textContent = formatMoney(line.lineNetAmount, p.currency);

      tr.append(th, tdName, tdQty, tdUnit, tdVat, tdNet);
      return tr;
    }),
  );

  setText('valNetTotal', formatMoney(p.totals.taxBasisTotal ?? p.totals.lineNetTotal, p.currency));
  setText('valVatTotal', formatMoney(p.totals.taxTotal, p.currency));
  setText('valGrandTotal', formatMoney(p.totals.grandTotal, p.currency));
}

async function handleFile(file: File): Promise<void> {
  const status = el<HTMLSpanElement>('fileStatus');
  status.textContent = `Reading ${file.name} locally...`;

  const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
  if (isPdf) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const extracted = await extractXmlFromPdfBytes(bytes);
    if (!extracted.found || !extracted.xml) {
      status.textContent = extracted.reason ?? 'No embedded XML found inside PDF.';
      return;
    }
    el<HTMLTextAreaElement>('xmlInput').value = extracted.xml;
    status.textContent = `Extracted ${extracted.embeddedFileName} from ${file.name} (100% local)`;
    renderReport(
      validateEInvoiceXml(extracted.xml, {
        sourceType: 'pdf-a3',
        embeddedFileName: extracted.embeddedFileName,
      }),
    );
    return;
  }

  const text = await file.text();
  el<HTMLTextAreaElement>('xmlInput').value = text;
  status.textContent = `Loaded ${file.name} (${bytesLabel(file.size)})`;
  renderReport(validateEInvoiceXml(text, { sourceType: 'xml' }));
}

function bytesLabel(size: number): string {
  return size < 1024 ? `${size} B` : `${(size / 1024).toFixed(1)} KB`;
}

// File input & Drag-and-Drop
const dropzone = el<HTMLDivElement>('dropzone');
const fileInput = el<HTMLInputElement>('fileInput');

fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (f) void handleFile(f);
});

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('drag-over');
});

dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('drag-over');
  const f = e.dataTransfer?.files?.[0];
  if (f) void handleFile(f);
});

el<HTMLButtonElement>('validateBtn').addEventListener('click', () => {
  const xml = el<HTMLTextAreaElement>('xmlInput').value;
  if (!xml.trim()) return;
  renderReport(validateEInvoiceXml(xml, { sourceType: 'xml' }));
});

// Sample buttons
document.querySelectorAll<HTMLButtonElement>('[data-sample]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.sample as keyof typeof SAMPLE_XMLS;
    const xml = SAMPLE_XMLS[key];
    if (!xml) return;
    el<HTMLTextAreaElement>('xmlInput').value = xml;
    setText('fileStatus', `Loaded sample: ${key}`);
    renderReport(validateEInvoiceXml(xml, { sourceType: 'xml' }));
  });
});

// Viewer Actions
el<HTMLButtonElement>('downloadJsonBtn').addEventListener('click', () => {
  if (!latestReport) return;
  const blob = new Blob([JSON.stringify(latestReport, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${latestReport.parsed.invoiceNumber ?? 'invoice'}-report.json`);
});

el<HTMLButtonElement>('printInvoiceBtn').addEventListener('click', () => window.print());

/* ==================== Generator Tab ==================== */
const genForm = el<HTMLFormElement>('generatorForm');

function populateGeneratorForm(preset: GenerateInvoiceInput): void {
  const setVal = (name: string, val: string | number) => {
    const input = genForm.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
    if (input) input.value = String(val);
  };
  setVal('targetFormat', preset.targetFormat);
  setVal('invoiceNumber', preset.invoiceNumber);
  setVal('issueDate', preset.issueDate);
  setVal('dueDate', preset.dueDate);
  setVal('currency', preset.currency);
  setVal('buyerReference', preset.buyerReference);
  setVal('sellerName', preset.sellerName);
  setVal('sellerVatOrNip', preset.sellerVatOrNip);
  setVal('sellerStreet', preset.sellerStreet);
  setVal('sellerPostalCode', preset.sellerPostalCode);
  setVal('sellerCity', preset.sellerCity);
  setVal('sellerCountry', preset.sellerCountry);
  setVal('sellerEmail', preset.sellerEmail);
  setVal('sellerPhone', preset.sellerPhone);
  setVal('sellerIban', preset.sellerIban);
  setVal('buyerName', preset.buyerName);
  setVal('buyerVatOrNip', preset.buyerVatOrNip);
  setVal('buyerStreet', preset.buyerStreet);
  setVal('buyerPostalCode', preset.buyerPostalCode);
  setVal('buyerCity', preset.buyerCity);
  setVal('buyerCountry', preset.buyerCountry);
  setVal('buyerEmail', preset.buyerEmail);
  const firstLine = preset.lines[0];
  if (firstLine) {
    setVal('lineName', firstLine.name);
    setVal('lineQty', firstLine.quantity);
    setVal('linePrice', firstLine.unitPrice);
    setVal('lineVat', firstLine.vatRate);
  }
}

document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = btn.dataset.preset;
    if (p === 'de') populateGeneratorForm(PRESET_DE_XRECHNUNG);
    if (p === 'fr') populateGeneratorForm(PRESET_FR_FACTURX);
    if (p === 'pl') populateGeneratorForm(PRESET_PL_KSEF);
  });
});

genForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(genForm);
  const s = (k: string) => String(fd.get(k) ?? '').trim();
  const input: GenerateInvoiceInput = {
    targetFormat: s('targetFormat') as GeneratorTargetFormat,
    invoiceNumber: s('invoiceNumber'),
    issueDate: s('issueDate'),
    dueDate: s('dueDate'),
    currency: s('currency'),
    buyerReference: s('buyerReference'),
    sellerName: s('sellerName'),
    sellerVatOrNip: s('sellerVatOrNip'),
    sellerStreet: s('sellerStreet'),
    sellerPostalCode: s('sellerPostalCode'),
    sellerCity: s('sellerCity'),
    sellerCountry: s('sellerCountry'),
    sellerEmail: s('sellerEmail'),
    sellerPhone: s('sellerPhone'),
    sellerIban: s('sellerIban'),
    buyerName: s('buyerName'),
    buyerVatOrNip: s('buyerVatOrNip'),
    buyerStreet: s('buyerStreet'),
    buyerPostalCode: s('buyerPostalCode'),
    buyerCity: s('buyerCity'),
    buyerCountry: s('buyerCountry'),
    buyerEmail: s('buyerEmail'),
    lines: [
      {
        name: s('lineName'),
        quantity: Number(s('lineQty')) || 1,
        unitCode: s('targetFormat') === 'ksef-fa3' ? 'szt' : 'C62',
        unitPrice: Number(s('linePrice')) || 0,
        vatRate: Number(s('lineVat')) || 0,
      },
    ],
  };

  latestGeneratedXml = generateEInvoiceXml(input);
  el<HTMLElement>('genOutputCode').textContent = latestGeneratedXml;
  el<HTMLDivElement>('genOutputWrap').hidden = false;
  el<HTMLButtonElement>('genBtnDownload').disabled = false;
  el<HTMLButtonElement>('genBtnValidateOutput').disabled = false;
});

el<HTMLButtonElement>('genBtnDownload').addEventListener('click', () => {
  if (!latestGeneratedXml) return;
  const format = (el<HTMLSelectElement>('genTargetFormat').value || 'einvoice');
  const blob = new Blob([latestGeneratedXml], { type: 'application/xml;charset=utf-8' });
  triggerDownload(blob, `${format}.xml`);
});

el<HTMLButtonElement>('genBtnValidateOutput').addEventListener('click', () => {
  if (!latestGeneratedXml) return;
  el<HTMLTextAreaElement>('xmlInput').value = latestGeneratedXml;
  renderReport(validateEInvoiceXml(latestGeneratedXml, { sourceType: 'xml' }));
  selectTab(0, true);
});

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Bootstrap defaults
populateGeneratorForm(PRESET_DE_XRECHNUNG);
applyLocale(currentLocale);
