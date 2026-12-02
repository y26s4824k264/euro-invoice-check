import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type {
  InvoiceFormat,
  InvoiceLineItem,
  ParsedInvoice,
  ValidationIssue,
  ValidationReport,
} from './types';

const KSEF_FA3_NAMESPACE = 'http://crd.gov.pl/wzor/2025/06/25/13775/';
const KSEF_FA2_NAMESPACE = 'http://crd.gov.pl/wzor/2023/06/29/12648/';
const UBL_INVOICE_NS = 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2';
const UBL_CREDIT_NS = 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2';
const CII_NS = 'urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100';

const VALID_TYPE_CODES = new Set(['380', '381', '384', '389', '386', '751', '82', '83', '84']);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,
  trimValues: true,
  parseTagValue: false,
});

function asArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function textOf(val: unknown): string | undefined {
  if (val === undefined || val === null) return undefined;
  if (typeof val === 'string') return val.trim() || undefined;
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object' && '#text' in (val as Record<string, unknown>)) {
    const t = (val as Record<string, unknown>)['#text'];
    return t !== undefined && t !== null ? String(t).trim() || undefined : undefined;
  }
  return undefined;
}

function numOf(val: unknown): number | undefined {
  const s = textOf(val);
  if (!s) return undefined;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Validate Polish 10-digit NIP tax ID using official modulo-11 checksum. */
export function isValidPolishNip(raw: string): boolean {
  const digits = raw.replace(/^PL/i, '').replace(/[\s-]/g, '');
  if (!/^\d{10}$/.test(digits)) return false;
  const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * weights[i];
  }
  const check = sum % 11;
  return check !== 10 && check === Number(digits[9]);
}

/** Validate IBAN structure and ISO 7064 Mod-97 checksum. */
export function isValidIban(raw: string): boolean {
  const iban = raw.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const code = ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
    for (const digit of code) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder === 1;
}

function formatDateNormalized(raw?: string): string | undefined {
  if (!raw) return undefined;
  if (/^\d{8}$/.test(raw)) {
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  }
  return raw;
}

function isValidIsoDate(raw?: string): boolean {
  if (!raw) return false;
  const norm = formatDateNormalized(raw);
  if (!norm || !/^\d{4}-\d{2}-\d{2}$/.test(norm)) return false;
  const d = new Date(`${norm}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(norm);
}

function extractRootNamespace(xml: string): string | undefined {
  const match = xml.match(/<[\w:-]+[^>]*\bxmlns(?::rsm|:ubl)?="([^"]+)"/);
  return match?.[1];
}

function detectFormat(rootKey: string, rootObj: Record<string, unknown>, xml: string): {
  format: InvoiceFormat;
  label: string;
  namespace?: string;
} {
  const ns = extractRootNamespace(xml) ?? textOf(rootObj['@_xmlns']);

  if (rootKey === 'Faktura') {
    if (ns === KSEF_FA3_NAMESPACE) {
      return { format: 'ksef-fa3', label: 'Poland KSeF FA(3)', namespace: ns };
    }
    if (ns === KSEF_FA2_NAMESPACE || xml.includes('FA (2)')) {
      return { format: 'ksef-fa2-legacy', label: 'Poland KSeF FA(2) [Legacy]', namespace: ns };
    }
    return { format: 'ksef-fa3', label: 'Poland KSeF XML', namespace: ns };
  }

  if (rootKey === 'Invoice' || rootKey === 'CreditNote') {
    const defaultNs = rootKey === 'CreditNote' ? UBL_CREDIT_NS : UBL_INVOICE_NS;
    const custId = textOf(rootObj['CustomizationID']) ?? '';
    if (custId.includes('xrechnung')) {
      return { format: 'xrechnung-ubl', label: 'Germany XRechnung (UBL 2.1)', namespace: ns ?? defaultNs };
    }
    if (custId.includes('peppol')) {
      return { format: 'peppol-ubl', label: 'Peppol BIS Billing 3.0 (UBL 2.1)', namespace: ns ?? defaultNs };
    }
    return { format: 'ubl-generic', label: 'EN 16931 UBL 2.1 Invoice', namespace: ns ?? defaultNs };
  }

  if (rootKey === 'CrossIndustryInvoice') {
    const ctx = rootObj['ExchangedDocumentContext'] as Record<string, unknown> | undefined;
    const guideline = textOf(
      (ctx?.['GuidelineSpecifiedDocumentContextParameter'] as Record<string, unknown> | undefined)?.['ID'],
    ) ?? '';
    if (guideline.includes('xrechnung')) {
      return { format: 'xrechnung-cii', label: 'Germany XRechnung (CII)', namespace: ns ?? CII_NS };
    }
    if (guideline.includes('factur-x') || guideline.includes('zugferd') || guideline.includes('en16931')) {
      return { format: 'zugferd-facturx-cii', label: 'ZUGFeRD 2.x / Factur-X (CII)', namespace: ns ?? CII_NS };
    }
    return { format: 'cii-generic', label: 'UN/CEFACT CII Invoice', namespace: ns ?? CII_NS };
  }

  return { format: 'unknown', label: 'Unknown XML Format', namespace: ns };
}

function parseUbl(root: Record<string, unknown>, base: ParsedInvoice): void {
  base.customizationId = textOf(root['CustomizationID']);
  base.profileId = textOf(root['ProfileID']);
  base.invoiceNumber = textOf(root['ID']);
  base.issueDate = formatDateNormalized(textOf(root['IssueDate']));
  base.dueDate = formatDateNormalized(textOf(root['DueDate']));
  base.typeCode = textOf(root['InvoiceTypeCode']) ?? textOf(root['CreditNoteTypeCode']);
  base.currency = textOf(root['DocumentCurrencyCode']);
  base.buyerReference = textOf(root['BuyerReference']);

  const supplier = (root['AccountingSupplierParty'] as Record<string, unknown> | undefined)?.['Party'] as
    | Record<string, unknown>
    | undefined;
  if (supplier) {
    const legal = supplier['PartyLegalEntity'] as Record<string, unknown> | undefined;
    const partyName = supplier['PartyName'] as Record<string, unknown> | undefined;
    const addr = supplier['PostalAddress'] as Record<string, unknown> | undefined;
    const contact = supplier['Contact'] as Record<string, unknown> | undefined;
    const taxSchemes = asArray(supplier['PartyTaxScheme'] as Record<string, unknown> | Record<string, unknown>[]);
    base.seller = {
      name: textOf(legal?.['RegistrationName']) ?? textOf(partyName?.['Name']),
      vatId: taxSchemes.map((t) => textOf(t?.['CompanyID'])).find((id) => id && /^[A-Z]{2}/.test(id)),
      taxId: taxSchemes.map((t) => textOf(t?.['CompanyID'])).find((id) => id && !/^[A-Z]{2}/.test(id)),
      street: textOf(addr?.['StreetName']),
      city: textOf(addr?.['CityName']),
      postalCode: textOf(addr?.['PostalZone']),
      countryCode: textOf((addr?.['Country'] as Record<string, unknown> | undefined)?.['IdentificationCode']),
      email: textOf(contact?.['ElectronicMail']),
      phone: textOf(contact?.['Telephone']),
      electronicAddress: textOf(supplier['EndpointID']),
    };
  }

  const customer = (root['AccountingCustomerParty'] as Record<string, unknown> | undefined)?.['Party'] as
    | Record<string, unknown>
    | undefined;
  if (customer) {
    const legal = customer['PartyLegalEntity'] as Record<string, unknown> | undefined;
    const partyName = customer['PartyName'] as Record<string, unknown> | undefined;
    const addr = customer['PostalAddress'] as Record<string, unknown> | undefined;
    const taxSchemes = asArray(customer['PartyTaxScheme'] as Record<string, unknown> | Record<string, unknown>[]);
    base.buyer = {
      name: textOf(legal?.['RegistrationName']) ?? textOf(partyName?.['Name']),
      vatId: taxSchemes.map((t) => textOf(t?.['CompanyID'])).find(Boolean),
      street: textOf(addr?.['StreetName']),
      city: textOf(addr?.['CityName']),
      postalCode: textOf(addr?.['PostalZone']),
      countryCode: textOf((addr?.['Country'] as Record<string, unknown> | undefined)?.['IdentificationCode']),
      electronicAddress: textOf(customer['EndpointID']),
    };
  }

  const pm = asArray(root['PaymentMeans'] as Record<string, unknown> | Record<string, unknown>[])[0];
  if (pm) {
    base.paymentMeansCode = textOf(pm['PaymentMeansCode']);
    base.iban = textOf((pm['PayeeFinancialAccount'] as Record<string, unknown> | undefined)?.['ID']);
  }

  const taxTotal = asArray(root['TaxTotal'] as Record<string, unknown> | Record<string, unknown>[])[0];
  const monetary = root['LegalMonetaryTotal'] as Record<string, unknown> | undefined;
  base.totals = {
    lineNetTotal: numOf(monetary?.['LineExtensionAmount']),
    taxBasisTotal: numOf(monetary?.['TaxExclusiveAmount']),
    taxTotal: numOf(taxTotal?.['TaxAmount']),
    grandTotal: numOf(monetary?.['TaxInclusiveAmount']),
    duePayableAmount: numOf(monetary?.['PayableAmount']),
  };

  const rawLines = asArray(
    (root['InvoiceLine'] ?? root['CreditNoteLine']) as Record<string, unknown> | Record<string, unknown>[],
  );
  base.lines = rawLines.map((line, idx): InvoiceLineItem => {
    const item = line['Item'] as Record<string, unknown> | undefined;
    const price = line['Price'] as Record<string, unknown> | undefined;
    const taxCat = item?.['ClassifiedTaxCategory'] as Record<string, unknown> | undefined;
    const qtyObj = (line['InvoicedQuantity'] ?? line['CreditedQuantity']) as Record<string, unknown> | string | undefined;
    return {
      id: textOf(line['ID']) ?? String(idx + 1),
      name: textOf(item?.['Name']) ?? '(Unnamed item)',
      quantity: numOf(qtyObj) ?? 0,
      unitCode: typeof qtyObj === 'object' && qtyObj ? textOf(qtyObj['@_unitCode']) : undefined,
      unitPrice: numOf(price?.['PriceAmount']) ?? 0,
      lineNetAmount: numOf(line['LineExtensionAmount']) ?? 0,
      vatRate: numOf(taxCat?.['Percent']),
      vatCategory: textOf(taxCat?.['ID']),
    };
  });
}

function parseCii(root: Record<string, unknown>, base: ParsedInvoice): void {
  const ctx = root['ExchangedDocumentContext'] as Record<string, unknown> | undefined;
  base.customizationId = textOf(
    (ctx?.['GuidelineSpecifiedDocumentContextParameter'] as Record<string, unknown> | undefined)?.['ID'],
  );
  base.profileId = textOf(
    (ctx?.['BusinessProcessSpecifiedDocumentContextParameter'] as Record<string, unknown> | undefined)?.['ID'],
  );

  const doc = root['ExchangedDocument'] as Record<string, unknown> | undefined;
  base.invoiceNumber = textOf(doc?.['ID']);
  base.typeCode = textOf(doc?.['TypeCode']);
  base.issueDate = formatDateNormalized(
    textOf((doc?.['IssueDateTime'] as Record<string, unknown> | undefined)?.['DateTimeString']),
  );

  const tx = root['SupplyChainTradeTransaction'] as Record<string, unknown> | undefined;
  const agreement = tx?.['ApplicableHeaderTradeAgreement'] as Record<string, unknown> | undefined;
  const settlement = tx?.['ApplicableHeaderTradeSettlement'] as Record<string, unknown> | undefined;

  base.buyerReference = textOf(agreement?.['BuyerReference']);
  base.currency = textOf(settlement?.['InvoiceCurrencyCode']);

  const sellerParty = agreement?.['SellerTradeParty'] as Record<string, unknown> | undefined;
  if (sellerParty) {
    const addr = sellerParty['PostalTradeAddress'] as Record<string, unknown> | undefined;
    const contact = asArray(sellerParty['DefinedTradeContact'] as Record<string, unknown> | Record<string, unknown>[])[0];
    const regs = asArray(sellerParty['SpecifiedTaxRegistration'] as Record<string, unknown> | Record<string, unknown>[]);
    const vatReg = regs.find((r) => textOf((r['ID'] as Record<string, unknown> | undefined)?.['@_schemeID']) === 'VA');
    const fcReg = regs.find((r) => textOf((r['ID'] as Record<string, unknown> | undefined)?.['@_schemeID']) === 'FC');
    base.seller = {
      name: textOf(sellerParty['Name']),
      vatId: textOf(vatReg?.['ID']) ?? textOf(regs[0]?.['ID']),
      taxId: textOf(fcReg?.['ID']),
      street: textOf(addr?.['LineOne']),
      city: textOf(addr?.['CityName']),
      postalCode: textOf(addr?.['PostcodeCode']),
      countryCode: textOf(addr?.['CountryID']),
      email: textOf((contact?.['EmailURIUniversalCommunication'] as Record<string, unknown> | undefined)?.['URIID']),
      phone: textOf(
        (contact?.['TelephoneUniversalCommunication'] as Record<string, unknown> | undefined)?.['CompleteNumber'],
      ),
      electronicAddress: textOf(
        (sellerParty['URIUniversalCommunication'] as Record<string, unknown> | undefined)?.['URIID'],
      ),
    };
  }

  const buyerParty = agreement?.['BuyerTradeParty'] as Record<string, unknown> | undefined;
  if (buyerParty) {
    const addr = buyerParty['PostalTradeAddress'] as Record<string, unknown> | undefined;
    const regs = asArray(buyerParty['SpecifiedTaxRegistration'] as Record<string, unknown> | Record<string, unknown>[]);
    base.buyer = {
      name: textOf(buyerParty['Name']),
      vatId: textOf(regs[0]?.['ID']),
      street: textOf(addr?.['LineOne']),
      city: textOf(addr?.['CityName']),
      postalCode: textOf(addr?.['PostcodeCode']),
      countryCode: textOf(addr?.['CountryID']),
      electronicAddress: textOf(
        (buyerParty['URIUniversalCommunication'] as Record<string, unknown> | undefined)?.['URIID'],
      ),
    };
  }

  const pm = asArray(settlement?.['SpecifiedTradeSettlementPaymentMeans'] as Record<string, unknown> | Record<string, unknown>[])[0];
  if (pm) {
    base.paymentMeansCode = textOf(pm['TypeCode']);
    base.iban = textOf((pm['PayeePartyCreditorFinancialAccount'] as Record<string, unknown> | undefined)?.['IBANID']);
  }

  const terms = asArray(settlement?.['SpecifiedTradePaymentTerms'] as Record<string, unknown> | Record<string, unknown>[])[0];
  base.dueDate = formatDateNormalized(
    textOf((terms?.['DueDateDateTime'] as Record<string, unknown> | undefined)?.['DateTimeString']),
  );

  const summary = settlement?.['SpecifiedTradeSettlementHeaderMonetarySummation'] as Record<string, unknown> | undefined;
  base.totals = {
    lineNetTotal: numOf(summary?.['LineTotalAmount']),
    taxBasisTotal: numOf(summary?.['TaxBasisTotalAmount']),
    taxTotal: numOf(summary?.['TaxTotalAmount']),
    grandTotal: numOf(summary?.['GrandTotalAmount']),
    duePayableAmount: numOf(summary?.['DuePayableAmount']),
  };

  const rawLines = asArray(tx?.['IncludedSupplyChainTradeLineItem'] as Record<string, unknown> | Record<string, unknown>[]);
  base.lines = rawLines.map((line, idx): InvoiceLineItem => {
    const lineDoc = line['AssociatedDocumentLineDocument'] as Record<string, unknown> | undefined;
    const prod = line['SpecifiedTradeProduct'] as Record<string, unknown> | undefined;
    const lineAgr = line['SpecifiedLineTradeAgreement'] as Record<string, unknown> | undefined;
    const lineDel = line['SpecifiedLineTradeDelivery'] as Record<string, unknown> | undefined;
    const lineSet = line['SpecifiedLineTradeSettlement'] as Record<string, unknown> | undefined;
    const lineTax = asArray(lineSet?.['ApplicableTradeTax'] as Record<string, unknown> | Record<string, unknown>[])[0];
    const netPrice = (lineAgr?.['NetPriceProductTradePrice'] as Record<string, unknown> | undefined)?.['ChargeAmount'];
    const qtyObj = lineDel?.['BilledQuantity'] as Record<string, unknown> | string | undefined;
    const sumObj = lineSet?.['SpecifiedTradeSettlementLineMonetarySummation'] as Record<string, unknown> | undefined;
    return {
      id: textOf(lineDoc?.['LineID']) ?? String(idx + 1),
      name: textOf(prod?.['Name']) ?? '(Unnamed item)',
      quantity: numOf(qtyObj) ?? 0,
      unitCode: typeof qtyObj === 'object' && qtyObj ? textOf(qtyObj['@_unitCode']) : undefined,
      unitPrice: numOf(netPrice) ?? 0,
      lineNetAmount: numOf(sumObj?.['LineTotalAmount']) ?? 0,
      vatRate: numOf(lineTax?.['RateApplicablePercent']),
      vatCategory: textOf(lineTax?.['CategoryCode']),
    };
  });
}

function parseKsef(root: Record<string, unknown>, base: ParsedInvoice): void {
  const naglowek = root['Naglowek'] as Record<string, unknown> | undefined;
  const kodForm = naglowek?.['KodFormularza'] as Record<string, unknown> | string | undefined;
  if (typeof kodForm === 'object' && kodForm) {
    base.customizationId = `${textOf(kodForm['@_kodSystemowy']) ?? 'FA'} / ${textOf(kodForm['@_wersjaSchemy']) ?? ''}`.trim();
  }
  base.profileId = textOf(naglowek?.['WariantFormularza']);

  const p1 = root['Podmiot1'] as Record<string, unknown> | undefined;
  const p1Id = p1?.['DaneIdentyfikacyjne'] as Record<string, unknown> | undefined;
  const p1Addr = p1?.['Adres'] as Record<string, unknown> | undefined;
  const p1Contact = asArray(p1?.['DaneKontaktowe'] as Record<string, unknown> | Record<string, unknown>[])[0];
  base.seller = {
    name: textOf(p1Id?.['Nazwa']),
    nip: textOf(p1Id?.['NIP']),
    vatId: textOf(p1Id?.['NIP']) ? `PL${textOf(p1Id?.['NIP'])}` : undefined,
    countryCode: textOf(p1Addr?.['KodKraju']),
    street: textOf(p1Addr?.['AdresL1']),
    city: textOf(p1Addr?.['AdresL2']),
    email: textOf(p1Contact?.['Email']),
    phone: textOf(p1Contact?.['Telefon']),
  };

  const p2 = root['Podmiot2'] as Record<string, unknown> | undefined;
  const p2Id = p2?.['DaneIdentyfikacyjne'] as Record<string, unknown> | undefined;
  const p2Addr = p2?.['Adres'] as Record<string, unknown> | undefined;
  base.buyer = {
    name: textOf(p2Id?.['Nazwa']),
    nip: textOf(p2Id?.['NIP']),
    vatId: textOf(p2Id?.['NrVatUE']) ?? (textOf(p2Id?.['NIP']) ? `PL${textOf(p2Id?.['NIP'])}` : undefined),
    countryCode: textOf(p2Addr?.['KodKraju']),
    street: textOf(p2Addr?.['AdresL1']),
    city: textOf(p2Addr?.['AdresL2']),
  };

  const fa = root['Fa'] as Record<string, unknown> | undefined;
  base.currency = textOf(fa?.['KodWaluty']);
  base.issueDate = textOf(fa?.['P_1']);
  base.invoiceNumber = textOf(fa?.['P_2']);
  base.typeCode = textOf(fa?.['RodzajFaktury']);

  const platnosc = fa?.['Platnosc'] as Record<string, unknown> | undefined;
  const termin = asArray(platnosc?.['TerminPlatnosci'] as Record<string, unknown> | Record<string, unknown>[])[0];
  base.dueDate = textOf(termin?.['Termin']);
  const bank = asArray(platnosc?.['RachunekBankowy'] as Record<string, unknown> | Record<string, unknown>[])[0];
  base.iban = textOf(bank?.['NrRB']);

  const netSum = (numOf(fa?.['P_13_1']) ?? 0) + (numOf(fa?.['P_13_2']) ?? 0) + (numOf(fa?.['P_13_3']) ?? 0) + (numOf(fa?.['P_13_6_1']) ?? 0) + (numOf(fa?.['P_13_7']) ?? 0);
  const vatSum = (numOf(fa?.['P_14_1']) ?? 0) + (numOf(fa?.['P_14_2']) ?? 0) + (numOf(fa?.['P_14_3']) ?? 0);
  const gross = numOf(fa?.['P_15']);

  base.totals = {
    lineNetTotal: netSum > 0 ? round2(netSum) : undefined,
    taxBasisTotal: netSum > 0 ? round2(netSum) : undefined,
    taxTotal: round2(vatSum),
    grandTotal: gross,
    duePayableAmount: gross,
  };

  const wiersze = asArray(fa?.['FaWiersz'] as Record<string, unknown> | Record<string, unknown>[]);
  base.lines = wiersze.map((w, idx): InvoiceLineItem => ({
    id: textOf(w['NrWierszaFa']) ?? String(idx + 1),
    name: textOf(w['P_7']) ?? '(Unnamed line)',
    unitCode: textOf(w['P_8A']),
    quantity: numOf(w['P_8B']) ?? 0,
    unitPrice: numOf(w['P_9A']) ?? 0,
    lineNetAmount: numOf(w['P_11']) ?? 0,
    vatRate: numOf(w['P_12']),
  }));
}

function validateEn16931(parsed: ParsedInvoice, issues: ValidationIssue[]): void {
  const push = (code: string, severity: ValidationIssue['severity'], field: string, message: string, hint?: string) => {
    issues.push({ code, severity, field, message, hint });
  };

  if (!parsed.invoiceNumber) {
    push('BT-1', 'error', 'Invoice Number', 'Missing mandatory invoice number (BT-1).', 'Provide a unique invoice identifier.');
  }
  if (!parsed.issueDate || !isValidIsoDate(parsed.issueDate)) {
    push('BT-2', 'error', 'Issue Date', `Missing or invalid issue date (BT-2): "${parsed.issueDate ?? ''}".`, 'Use ISO format YYYY-MM-DD (UBL) or YYYYMMDD with format="102" (CII).');
  }
  if (!parsed.typeCode) {
    push('BT-3', 'error', 'Invoice Type Code', 'Missing invoice type code (BT-3).', 'Use 380 for a standard commercial invoice or 381 for a credit note.');
  } else if (!VALID_TYPE_CODES.has(parsed.typeCode)) {
    push('BT-3', 'warning', 'Invoice Type Code', `Uncommon UNTDID 1001 type code "${parsed.typeCode}".`, 'Standard EN 16931 invoices typically use 380 (Invoice) or 381 (Credit Note).');
  }
  if (!parsed.currency || !/^[A-Z]{3}$/.test(parsed.currency)) {
    push('BT-5', 'error', 'Currency Code', `Missing or invalid ISO 4217 currency code (BT-5): "${parsed.currency ?? ''}".`, 'Use 3-letter code such as EUR, PLN, USD.');
  }
  if (!parsed.customizationId) {
    push('BT-24', 'warning', 'Specification ID', 'Missing CustomizationID / Guideline ID (BT-24).', 'Declare EN 16931 / XRechnung 3.0 / Factur-X profile URI.');
  }

  // Seller
  if (!parsed.seller.name) {
    push('BT-27', 'error', 'Seller Name', 'Missing seller legal name (BT-27).');
  }
  if (!parsed.seller.vatId && !parsed.seller.taxId) {
    push('BT-31', 'error', 'Seller Tax/VAT ID', 'Missing seller VAT ID (BT-31) or local tax registration ID (BT-32).');
  }
  if (!parsed.seller.countryCode || !/^[A-Z]{2}$/.test(parsed.seller.countryCode)) {
    push('BT-40', 'error', 'Seller Country', 'Missing or invalid 2-letter seller country code (BT-40).');
  }

  // Buyer
  if (!parsed.buyer.name) {
    push('BT-44', 'error', 'Buyer Name', 'Missing buyer legal name (BT-44).');
  }
  if (!parsed.buyer.countryCode || !/^[A-Z]{2}$/.test(parsed.buyer.countryCode)) {
    push('BT-55', 'error', 'Buyer Country', 'Missing or invalid 2-letter buyer country code (BT-55).');
  }

  // German XRechnung specific rules (KoSIT BR-DE)
  const isGermanProfile =
    parsed.format === 'xrechnung-ubl' ||
    parsed.format === 'xrechnung-cii' ||
    parsed.seller.countryCode === 'DE';

  if (isGermanProfile) {
    if (!parsed.buyerReference) {
      push(
        'BR-DE-15',
        parsed.format.startsWith('xrechnung') ? 'error' : 'warning',
        'Buyer Reference (BT-10)',
        'Missing BuyerReference / Leitweg-ID (BT-10).',
        'Mandatory for German XRechnung (B2G Leitweg-ID or B2B buyer reference).',
      );
    }
    if (!parsed.seller.email && !parsed.seller.phone) {
      push(
        'BR-DE-2',
        parsed.format.startsWith('xrechnung') ? 'error' : 'warning',
        'Seller Contact',
        'Missing seller contact email (BT-43) or telephone (BT-42).',
        'German XRechnung requires seller contact details (name, phone, email).',
      );
    }
    if (!parsed.paymentMeansCode) {
      push('BR-DE-1', 'warning', 'Payment Means (BT-81)', 'Missing PaymentMeansCode (BT-81).', 'Use 58 (SEPA Credit Transfer) or 30 (Credit Transfer).');
    }
  }

  if (parsed.iban && !isValidIban(parsed.iban)) {
    push('IBAN-01', 'error', 'Payee IBAN (BT-84)', `Invalid IBAN checksum: "${parsed.iban}".`, 'Verify IBAN formatting and check digits.');
  }

  // Lines & Arithmetic
  if (parsed.lines.length === 0) {
    push('BG-25', 'error', 'Invoice Lines', 'Invoice must contain at least one line item (BG-25).');
  } else {
    let computedLinesSum = 0;
    for (const line of parsed.lines) {
      computedLinesSum += line.lineNetAmount;
      const expected = round2(line.quantity * line.unitPrice);
      if (Math.abs(expected - round2(line.lineNetAmount)) > 0.05) {
        push(
          'BR-LINE-CALC',
          'warning',
          `Line #${line.id}`,
          `Line amount (${line.lineNetAmount.toFixed(2)}) differs from qty × unit price (${line.quantity} × ${line.unitPrice} = ${expected.toFixed(2)}).`,
          'Check for undeclared line allowances/charges or rounding drift.',
        );
      }
    }
    if (parsed.totals.lineNetTotal !== undefined && Math.abs(round2(computedLinesSum) - round2(parsed.totals.lineNetTotal)) > 0.02) {
      push(
        'BR-CO-10',
        'error',
        'Line Net Total (BT-106)',
        `Sum of line net amounts (${round2(computedLinesSum).toFixed(2)}) does not match declared LineTotalAmount (${parsed.totals.lineNetTotal.toFixed(2)}).`,
      );
    }
  }

  if (
    parsed.totals.taxBasisTotal !== undefined &&
    parsed.totals.taxTotal !== undefined &&
    parsed.totals.grandTotal !== undefined
  ) {
    const expectedGrand = round2(parsed.totals.taxBasisTotal + parsed.totals.taxTotal);
    if (Math.abs(expectedGrand - round2(parsed.totals.grandTotal)) > 0.02) {
      push(
        'BR-CO-15',
        'error',
        'Grand Total (BT-112)',
        `TaxExclusive (${parsed.totals.taxBasisTotal.toFixed(2)}) + TaxTotal (${parsed.totals.taxTotal.toFixed(2)}) = ${expectedGrand.toFixed(2)}, but GrandTotal is ${parsed.totals.grandTotal.toFixed(2)}.`,
      );
    }
  } else {
    push('BG-22', 'error', 'Monetary Totals', 'Missing one or more required monetary totals (BT-109, BT-110, BT-112).');
  }

  if (parsed.sourceType === 'pdf-a3') {
    push('PDFA3-OK', 'info', 'PDF/A-3 Container', `Successfully extracted embedded XML (${parsed.embeddedFileName ?? 'factur-x.xml'}) locally in browser.`);
  }
}

function validateKsef(root: Record<string, unknown>, parsed: ParsedInvoice, issues: ValidationIssue[]): void {
  const push = (code: string, severity: ValidationIssue['severity'], field: string, message: string, hint?: string) => {
    issues.push({ code, severity, field, message, hint });
  };

  if (parsed.rootNamespace !== KSEF_FA3_NAMESPACE) {
    push(
      'KSEF-NS-01',
      'error',
      'Root Namespace',
      `Expected KSeF FA(3) namespace "${KSEF_FA3_NAMESPACE}", found "${parsed.rootNamespace ?? 'none'}".`,
      'Poland KSeF mandatory schema for 2026/2027 is FA(3). FA(2) invoices will be rejected.',
    );
  }

  const naglowek = root['Naglowek'] as Record<string, unknown> | undefined;
  if (!naglowek) {
    push('KSEF-HDR-01', 'error', 'Naglowek', 'Missing mandatory <Naglowek> header element.');
  } else {
    if (textOf(naglowek['WariantFormularza']) !== '3') {
      push('KSEF-FA3-01', 'error', 'WariantFormularza', `Expected <WariantFormularza>3</WariantFormularza>, got "${textOf(naglowek['WariantFormularza']) ?? ''}".`);
    }
    const createdAt = textOf(naglowek['DataWytworzeniaFa']);
    if (!createdAt || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(createdAt)) {
      push('KSEF-HDR-02', 'error', 'DataWytworzeniaFa', 'Missing or invalid ISO-8601 UTC timestamp in <DataWytworzeniaFa>.');
    }
  }

  if (!parsed.seller.nip) {
    push('KSEF-P1-NIP', 'error', 'Podmiot1 / NIP', 'Missing mandatory Seller NIP in <Podmiot1><DaneIdentyfikacyjne><NIP>.');
  } else if (!isValidPolishNip(parsed.seller.nip)) {
    push('KSEF-P1-NIP-CHK', 'error', 'Podmiot1 / NIP', `Invalid Polish NIP checksum: "${parsed.seller.nip}".`, 'Polish NIP must be 10 digits without dashes and pass modulo-11 check.');
  }
  if (!parsed.seller.name) {
    push('KSEF-P1-NAME', 'error', 'Podmiot1 / Nazwa', 'Missing Seller name in <Podmiot1>.');
  }

  if (!parsed.buyer.name && !parsed.buyer.nip && !parsed.buyer.vatId) {
    push('KSEF-P2-ID', 'error', 'Podmiot2', 'Missing Buyer identification in <Podmiot2>.');
  } else if (parsed.buyer.nip && !isValidPolishNip(parsed.buyer.nip)) {
    push('KSEF-P2-NIP-CHK', 'error', 'Podmiot2 / NIP', `Invalid Buyer Polish NIP checksum: "${parsed.buyer.nip}".`);
  }

  const p2 = root['Podmiot2'] as Record<string, unknown> | undefined;
  if (p2 && (textOf(p2['JST']) === undefined || textOf(p2['GV']) === undefined)) {
    push(
      'KSEF-FA3-JSTGV',
      'warning',
      'Podmiot2 / JST & GV',
      'FA(3) recommends explicit <JST> and <GV> markers (1 or 2) inside <Podmiot2>.',
      'Set <JST>2</JST> and <GV>2</GV> for standard non-government, non-VAT-group buyers.',
    );
  }

  const fa = root['Fa'] as Record<string, unknown> | undefined;
  if (!fa) {
    push('KSEF-FA-01', 'error', 'Fa', 'Missing mandatory <Fa> invoice body element.');
  } else {
    if (!parsed.currency || !/^[A-Z]{3}$/.test(parsed.currency)) {
      push('KSEF-CUR', 'error', 'Fa / KodWaluty', 'Missing or invalid 3-letter <KodWaluty> (e.g., PLN, EUR).');
    }
    if (!parsed.issueDate || !isValidIsoDate(parsed.issueDate)) {
      push('KSEF-P1-DATE', 'error', 'Fa / P_1', 'Missing or invalid issue date <P_1> (YYYY-MM-DD).');
    }
    if (!parsed.invoiceNumber) {
      push('KSEF-P2-NUM', 'error', 'Fa / P_2', 'Missing invoice number <P_2>.');
    }
    if (parsed.totals.grandTotal === undefined) {
      push('KSEF-P15', 'error', 'Fa / P_15', 'Missing mandatory total gross amount <P_15>.');
    }
    if (!fa['Adnotacje']) {
      push('KSEF-ADNOT', 'error', 'Fa / Adnotacje', 'Missing mandatory <Adnotacje> statutory annotations block.');
    }
    if (!parsed.typeCode) {
      push('KSEF-TYPE', 'error', 'Fa / RodzajFaktury', 'Missing <RodzajFaktury> (e.g., VAT, KOR, ZAL).');
    }
    if (parsed.lines.length === 0) {
      push('KSEF-LINES', 'warning', 'Fa / FaWiersz', 'No <FaWiersz> line items found.');
    } else if (parsed.totals.lineNetTotal !== undefined) {
      const sumLines = round2(parsed.lines.reduce((acc, l) => acc + l.lineNetAmount, 0));
      if (Math.abs(sumLines - parsed.totals.lineNetTotal) > 0.02) {
        push(
          'KSEF-CALC',
          'error',
          'Fa / P_13 vs FaWiersz',
          `Sum of <FaWiersz><P_11> (${sumLines.toFixed(2)}) does not match declared net total P_13 (${parsed.totals.lineNetTotal.toFixed(2)}).`,
        );
      }
    }
  }
}

export function validateEInvoiceXml(
  xml: string,
  options?: { sourceType?: 'xml' | 'pdf-a3'; embeddedFileName?: string },
): ValidationReport {
  const issues: ValidationIssue[] = [];
  const trimmed = xml.replace(/^\uFEFF/, '').trim();
  const base: ParsedInvoice = {
    format: 'unknown',
    formatLabel: 'Unknown XML',
    sourceType: options?.sourceType ?? 'xml',
    embeddedFileName: options?.embeddedFileName,
    seller: {},
    buyer: {},
    lines: [],
    totals: {},
  };

  const syntax = XMLValidator.validate(trimmed);
  if (syntax !== true) {
    issues.push({
      code: 'XML-SYNTAX',
      severity: 'error',
      field: `Line ${syntax.err.line}`,
      message: `Malformed XML syntax: ${syntax.err.msg}`,
      hint: 'Fix unclosed tags, broken attributes, or unescaped characters (&, <, >).',
    });
    return {
      valid: false,
      score: 0,
      errorCount: 1,
      warningCount: 0,
      infoCount: 0,
      parsed: base,
      issues,
      rawXml: trimmed,
    };
  }

  const parsedTree = parser.parse(trimmed) as Record<string, unknown>;
  const rootKey = Object.keys(parsedTree).find((k) => !k.startsWith('?'));
  if (!rootKey || typeof parsedTree[rootKey] !== 'object' || !parsedTree[rootKey]) {
    issues.push({
      code: 'XML-ROOT',
      severity: 'error',
      field: 'Root Element',
      message: 'Could not locate an XML root element.',
    });
    return {
      valid: false,
      score: 0,
      errorCount: 1,
      warningCount: 0,
      infoCount: 0,
      parsed: base,
      issues,
      rawXml: trimmed,
    };
  }

  const rootObj = parsedTree[rootKey] as Record<string, unknown>;
  const detected = detectFormat(rootKey, rootObj, trimmed);
  base.format = detected.format;
  base.formatLabel = detected.label;
  base.rootNamespace = detected.namespace;

  if (detected.format === 'xrechnung-ubl' || detected.format === 'peppol-ubl' || detected.format === 'ubl-generic') {
    parseUbl(rootObj, base);
    validateEn16931(base, issues);
  } else if (
    detected.format === 'zugferd-facturx-cii' ||
    detected.format === 'xrechnung-cii' ||
    detected.format === 'cii-generic'
  ) {
    parseCii(rootObj, base);
    validateEn16931(base, issues);
  } else if (detected.format === 'ksef-fa3' || detected.format === 'ksef-fa2-legacy') {
    parseKsef(rootObj, base);
    validateKsef(rootObj, base, issues);
  } else {
    issues.push({
      code: 'FORMAT-UNSUPPORTED',
      severity: 'error',
      field: 'Root Element',
      message: `Unrecognized root element <${rootKey}>. Expected UBL <Invoice>, CII <CrossIndustryInvoice>, or Poland KSeF <Faktura>.`,
    });
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;
  const score = Math.max(0, 100 - errorCount * 20 - warningCount * 7);

  return {
    valid: errorCount === 0,
    score,
    errorCount,
    warningCount,
    infoCount,
    parsed: base,
    issues,
    rawXml: trimmed,
  };
}
