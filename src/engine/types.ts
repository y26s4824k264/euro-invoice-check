export type InvoiceFormat =
  | 'xrechnung-ubl'
  | 'peppol-ubl'
  | 'ubl-generic'
  | 'zugferd-facturx-cii'
  | 'xrechnung-cii'
  | 'cii-generic'
  | 'ksef-fa3'
  | 'ksef-fa2-legacy'
  | 'unknown';

export type IssueSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  code: string;
  severity: IssueSeverity;
  field: string;
  message: string;
  hint?: string;
}

export interface InvoiceParty {
  name?: string;
  vatId?: string;
  taxId?: string;
  nip?: string;
  street?: string;
  city?: string;
  postalCode?: string;
  countryCode?: string;
  email?: string;
  phone?: string;
  electronicAddress?: string;
}

export interface InvoiceLineItem {
  id: string;
  name: string;
  quantity: number;
  unitCode?: string;
  unitPrice: number;
  lineNetAmount: number;
  vatRate?: number;
  vatCategory?: string;
}

export interface InvoiceTotals {
  lineNetTotal?: number;
  taxBasisTotal?: number;
  taxTotal?: number;
  grandTotal?: number;
  duePayableAmount?: number;
}

export interface ParsedInvoice {
  format: InvoiceFormat;
  formatLabel: string;
  sourceType: 'xml' | 'pdf-a3';
  embeddedFileName?: string;
  rootNamespace?: string;
  customizationId?: string;
  profileId?: string;
  invoiceNumber?: string;
  issueDate?: string;
  dueDate?: string;
  typeCode?: string;
  currency?: string;
  buyerReference?: string;
  paymentMeansCode?: string;
  iban?: string;
  seller: InvoiceParty;
  buyer: InvoiceParty;
  lines: InvoiceLineItem[];
  totals: InvoiceTotals;
}

export interface ValidationReport {
  valid: boolean;
  score: number; // 0-100 compliance readiness score
  errorCount: number;
  warningCount: number;
  infoCount: number;
  parsed: ParsedInvoice;
  issues: ValidationIssue[];
  rawXml: string;
}

export type GeneratorTargetFormat = 'xrechnung-ubl' | 'zugferd-facturx-cii' | 'ksef-fa3';

export interface GenerateInvoiceInput {
  targetFormat: GeneratorTargetFormat;
  invoiceNumber: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string;   // YYYY-MM-DD
  currency: string;
  buyerReference: string;
  sellerName: string;
  sellerVatOrNip: string;
  sellerStreet: string;
  sellerPostalCode: string;
  sellerCity: string;
  sellerCountry: string;
  sellerEmail: string;
  sellerPhone: string;
  sellerIban: string;
  buyerName: string;
  buyerVatOrNip: string;
  buyerStreet: string;
  buyerPostalCode: string;
  buyerCity: string;
  buyerCountry: string;
  buyerEmail: string;
  lines: Array<{
    name: string;
    quantity: number;
    unitCode: string;
    unitPrice: number;
    vatRate: number;
  }>;
}
