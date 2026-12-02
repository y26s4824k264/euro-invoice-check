import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { isValidIban, isValidPolishNip, validateEInvoiceXml } from '../src/engine/einvoice';
import { generateEInvoiceXml } from '../src/engine/generator';
import { extractXmlFromPdfBytes } from '../src/engine/pdfExtract';
import { PRESET_DE_XRECHNUNG, PRESET_FR_FACTURX, PRESET_PL_KSEF, SAMPLE_XMLS } from '../src/engine/samples';

describe('EU E-Invoice Engine (XRechnung / ZUGFeRD / Factur-X / KSeF FA(3))', () => {
  it('validates Polish NIP modulo-11 and IBAN modulo-97 checksums', () => {
    expect(isValidPolishNip('5261040828')).toBe(true);
    expect(isValidPolishNip('PL526-104-08-28')).toBe(true);
    expect(isValidPolishNip('5261040829')).toBe(false);
    expect(isValidIban('DE89370400440532013000')).toBe(true);
    expect(isValidIban('DE00123456789012345678')).toBe(false);
  });

  it('round-trips German XRechnung 3.0 UBL with zero errors', () => {
    const xml = generateEInvoiceXml(PRESET_DE_XRECHNUNG);
    const report = validateEInvoiceXml(xml);
    expect(report.valid).toBe(true);
    expect(report.errorCount).toBe(0);
    expect(report.parsed.format).toBe('xrechnung-ubl');
    expect(report.parsed.totals.grandTotal).toBe(2118.2);
  });

  it('round-trips French/German Factur-X / ZUGFeRD CII with zero errors', () => {
    const xml = generateEInvoiceXml(PRESET_FR_FACTURX);
    const report = validateEInvoiceXml(xml);
    expect(report.valid).toBe(true);
    expect(report.errorCount).toBe(0);
    expect(report.parsed.format).toBe('zugferd-facturx-cii');
    expect(report.parsed.totals.grandTotal).toBe(2040);
  });

  it('round-trips Poland KSeF FA(3) XML with zero errors', () => {
    const xml = generateEInvoiceXml(PRESET_PL_KSEF);
    const report = validateEInvoiceXml(xml);
    expect(report.valid).toBe(true);
    expect(report.errorCount).toBe(0);
    expect(report.parsed.format).toBe('ksef-fa3');
    expect(report.parsed.rootNamespace).toBe('http://crd.gov.pl/wzor/2025/06/25/13775/');
    expect(report.parsed.totals.grandTotal).toBe(6519);
  });

  it('catches multiple errors in intentionally broken XRechnung sample', () => {
    const report = validateEInvoiceXml(SAMPLE_XMLS.broken);
    expect(report.valid).toBe(false);
    const codes = report.issues.map((i) => i.code);
    expect(codes).toContain('BT-2');
    expect(codes).toContain('BT-31');
    expect(codes).toContain('BR-DE-15');
    expect(codes).toContain('IBAN-01');
    expect(codes).toContain('BR-CO-10');
    expect(codes).toContain('BR-CO-15');
  });

  it('extracts compressed FlateDecode factur-x.xml from synthetic PDF/A-3 container', async () => {
    const xml = generateEInvoiceXml(PRESET_FR_FACTURX);
    const compressed = deflateSync(Buffer.from(xml, 'utf8'));
    const header = Buffer.from(
      '%PDF-1.7\n1 0 obj\n<< /F (factur-x.xml) /Filter /FlateDecode >>\nstream\n',
      'latin1',
    );
    const footer = Buffer.from('\nendstream\nendobj\n%%EOF', 'latin1');
    const fakePdf = Buffer.concat([header, compressed, footer]);

    const extracted = await extractXmlFromPdfBytes(new Uint8Array(fakePdf));
    expect(extracted.found).toBe(true);
    expect(extracted.embeddedFileName).toBe('factur-x.xml');
    const report = validateEInvoiceXml(extracted.xml!, {
      sourceType: 'pdf-a3',
      embeddedFileName: extracted.embeddedFileName,
    });
    expect(report.valid).toBe(true);
    expect(report.parsed.invoiceNumber).toBe('FAC-2027-0088');
  });
});
