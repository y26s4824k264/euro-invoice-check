import { generateEInvoiceXml } from './generator';
import type { GenerateInvoiceInput } from './types';

export const PRESET_DE_XRECHNUNG: GenerateInvoiceInput = {
  targetFormat: 'xrechnung-ubl',
  invoiceNumber: 'RE-2027-0104',
  issueDate: '2027-01-05',
  dueDate: '2027-01-19',
  currency: 'EUR',
  buyerReference: '04011000-12345-03',
  sellerName: 'Nordic Cloud Systems GmbH',
  sellerVatOrNip: 'DE298765432',
  sellerStreet: 'Friedrichstraße 114',
  sellerPostalCode: '10117',
  sellerCity: 'Berlin',
  sellerCountry: 'DE',
  sellerEmail: 'billing@nordic-cloud-example.de',
  sellerPhone: '+49 30 5550192',
  sellerIban: 'DE89370400440532013000',
  buyerName: 'Rheinland Maschinenbau AG',
  buyerVatOrNip: 'DE123456789',
  buyerStreet: 'Königsallee 45',
  buyerPostalCode: '40212',
  buyerCity: 'Düsseldorf',
  buyerCountry: 'DE',
  buyerEmail: 'ap@rheinland-example.de',
  lines: [
    { name: 'Cloud Infrastructure Hosting (Q1 2027)', quantity: 1, unitCode: 'C62', unitPrice: 1200, vatRate: 19 },
    { name: 'EN 16931 Compliance Integration Support', quantity: 4, unitCode: 'HUR', unitPrice: 145, vatRate: 19 },
  ],
};

export const PRESET_FR_FACTURX: GenerateInvoiceInput = {
  targetFormat: 'zugferd-facturx-cii',
  invoiceNumber: 'FAC-2027-0088',
  issueDate: '2027-01-12',
  dueDate: '2027-02-11',
  currency: 'EUR',
  buyerReference: 'CMD-FR-7721',
  sellerName: 'Atelier Digital Lumière SAS',
  sellerVatOrNip: 'FR40303265045',
  sellerStreet: '24 Rue du Faubourg Saint-Honoré',
  sellerPostalCode: '75008',
  sellerCity: 'Paris',
  sellerCountry: 'FR',
  sellerEmail: 'facturation@lumiere-example.fr',
  sellerPhone: '+33 1 42 68 55 00',
  sellerIban: 'FR7630006000011234567890189',
  buyerName: 'Lyon Logistique SARL',
  buyerVatOrNip: 'FR76412345678',
  buyerStreet: '12 Place Bellecour',
  buyerPostalCode: '69002',
  buyerCity: 'Lyon',
  buyerCountry: 'FR',
  buyerEmail: 'compta@lyon-logistique-example.fr',
  lines: [
    { name: 'Audit conformité Factur-X & PDP', quantity: 2, unitCode: 'DAY', unitPrice: 850, vatRate: 20 },
  ],
};

export const PRESET_PL_KSEF: GenerateInvoiceInput = {
  targetFormat: 'ksef-fa3',
  invoiceNumber: 'FV/2027/01/0019',
  issueDate: '2027-01-03',
  dueDate: '2027-01-17',
  currency: 'PLN',
  buyerReference: 'ZAM-2027-19',
  sellerName: 'Vistula Software Sp. z o.o.',
  sellerVatOrNip: '5261040828', // Valid modulo-11 Polish NIP
  sellerStreet: 'ul. Marszałkowska 84/92',
  sellerPostalCode: '00-514',
  sellerCity: 'Warszawa',
  sellerCountry: 'PL',
  sellerEmail: 'faktury@vistula-example.pl',
  sellerPhone: '+48 22 555 01 23',
  sellerIban: 'PL61109010140000071219812874',
  buyerName: 'Kraków Handel S.A.',
  buyerVatOrNip: '6762483661', // Valid modulo-11 Polish NIP
  buyerStreet: 'ul. Floriańska 15',
  buyerPostalCode: '31-019',
  buyerCity: 'Kraków',
  buyerCountry: 'PL',
  buyerEmail: 'ksiegowosc@krakow-example.pl',
  lines: [
    { name: 'Usługa wdrożenia API KSeF FA(3)', quantity: 1, unitCode: 'usl', unitPrice: 4500, vatRate: 23 },
    { name: 'Wsparcie techniczne (abonament)', quantity: 1, unitCode: 'msc', unitPrice: 800, vatRate: 23 },
  ],
};

export const SAMPLE_XMLS = {
  xrechnung: generateEInvoiceXml(PRESET_DE_XRECHNUNG),
  facturx: generateEInvoiceXml(PRESET_FR_FACTURX),
  ksef: generateEInvoiceXml(PRESET_PL_KSEF),
  broken: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</cbc:CustomizationID>
  <cbc:ID>RE-BROKEN-999</cbc:ID>
  <cbc:IssueDate>2027-13-45</cbc:IssueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PostalAddress>
        <cbc:CityName>Berlin</cbc:CityName>
        <cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      <cac:PartyLegalEntity><cbc:RegistrationName>Demo Broken GmbH</cbc:RegistrationName></cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PostalAddress>
        <cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      <cac:PartyLegalEntity><cbc:RegistrationName>Buyer AG</cbc:RegistrationName></cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>
    <cac:PayeeFinancialAccount><cbc:ID>DE00123456789012345678</cbc:ID></cac:PayeeFinancialAccount>
  </cac:PaymentMeans>
  <cac:TaxTotal><cbc:TaxAmount currencyID="EUR">190.00</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="EUR">1000.00</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="EUR">1000.00</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="EUR">1250.00</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="EUR">1250.00</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="C62">2</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="EUR">900.00</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>Consulting Service</cbc:Name></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="EUR">500.00</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
</Invoice>`,
};
