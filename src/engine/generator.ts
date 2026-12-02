import type { GenerateInvoiceInput } from './types';

function esc(val: string): string {
  return val
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function fmt2(n: number): string {
  return round2(n).toFixed(2);
}

function stripDashes(s: string): string {
  return s.replace(/[\s-]/g, '');
}

interface TaxGroup {
  rate: number;
  category: string;
  taxable: number;
  tax: number;
}

function computeTotals(input: GenerateInvoiceInput) {
  const computedLines = input.lines.map((l, i) => {
    const net = round2(l.quantity * l.unitPrice);
    const vat = round2(net * (l.vatRate / 100));
    return {
      index: i + 1,
      ...l,
      net,
      vat,
      gross: round2(net + vat),
      category: l.vatRate === 0 ? 'Z' : 'S',
    };
  });

  const groupMap = new Map<number, TaxGroup>();
  for (const l of computedLines) {
    const existing = groupMap.get(l.vatRate);
    if (existing) {
      existing.taxable = round2(existing.taxable + l.net);
      existing.tax = round2(existing.tax + l.vat);
    } else {
      groupMap.set(l.vatRate, {
        rate: l.vatRate,
        category: l.category,
        taxable: l.net,
        tax: l.vat,
      });
    }
  }

  const taxGroups = Array.from(groupMap.values());
  const netTotal = round2(computedLines.reduce((s, l) => s + l.net, 0));
  const taxTotal = round2(taxGroups.reduce((s, g) => s + g.tax, 0));
  const grandTotal = round2(netTotal + taxTotal);

  return { computedLines, taxGroups, netTotal, taxTotal, grandTotal };
}

function generateXRechnungUbl(input: GenerateInvoiceInput): string {
  const { computedLines, taxGroups, netTotal, taxTotal, grandTotal } = computeTotals(input);
  const cur = esc(input.currency.toUpperCase());

  const taxSubtotalsXml = taxGroups
    .map(
      (g) => `    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="${cur}">${fmt2(g.taxable)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="${cur}">${fmt2(g.tax)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:ID>${g.category}</cbc:ID>
        <cbc:Percent>${g.rate}</cbc:Percent>
        <cac:TaxScheme>
          <cbc:ID>VAT</cbc:ID>
        </cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>`,
    )
    .join('\n');

  const linesXml = computedLines
    .map(
      (l) => `  <cac:InvoiceLine>
    <cbc:ID>${l.index}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="${esc(l.unitCode || 'C62')}">${l.quantity}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${cur}">${fmt2(l.net)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Name>${esc(l.name)}</cbc:Name>
      <cac:ClassifiedTaxCategory>
        <cbc:ID>${l.category}</cbc:ID>
        <cbc:Percent>${l.vatRate}</cbc:Percent>
        <cac:TaxScheme>
          <cbc:ID>VAT</cbc:ID>
        </cac:TaxScheme>
      </cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="${cur}">${fmt2(l.unitPrice)}</cbc:PriceAmount>
    </cac:Price>
  </cac:InvoiceLine>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</cbc:CustomizationID>
  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
  <cbc:ID>${esc(input.invoiceNumber)}</cbc:ID>
  <cbc:IssueDate>${esc(input.issueDate)}</cbc:IssueDate>
  <cbc:DueDate>${esc(input.dueDate)}</cbc:DueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>${cur}</cbc:DocumentCurrencyCode>
  <cbc:BuyerReference>${esc(input.buyerReference || 'B2B-REF-001')}</cbc:BuyerReference>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cbc:EndpointID schemeID="EM">${esc(input.sellerEmail)}</cbc:EndpointID>
      <cac:PostalAddress>
        <cbc:StreetName>${esc(input.sellerStreet)}</cbc:StreetName>
        <cbc:CityName>${esc(input.sellerCity)}</cbc:CityName>
        <cbc:PostalZone>${esc(input.sellerPostalCode)}</cbc:PostalZone>
        <cac:Country>
          <cbc:IdentificationCode>${esc(input.sellerCountry.toUpperCase())}</cbc:IdentificationCode>
        </cac:Country>
      </cac:PostalAddress>
      <cac:PartyTaxScheme>
        <cbc:CompanyID>${esc(input.sellerVatOrNip)}</cbc:CompanyID>
        <cac:TaxScheme>
          <cbc:ID>VAT</cbc:ID>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${esc(input.sellerName)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
      <cac:Contact>
        <cbc:Name>${esc(input.sellerName)}</cbc:Name>
        <cbc:Telephone>${esc(input.sellerPhone)}</cbc:Telephone>
        <cbc:ElectronicMail>${esc(input.sellerEmail)}</cbc:ElectronicMail>
      </cac:Contact>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cbc:EndpointID schemeID="EM">${esc(input.buyerEmail)}</cbc:EndpointID>
      <cac:PostalAddress>
        <cbc:StreetName>${esc(input.buyerStreet)}</cbc:StreetName>
        <cbc:CityName>${esc(input.buyerCity)}</cbc:CityName>
        <cbc:PostalZone>${esc(input.buyerPostalCode)}</cbc:PostalZone>
        <cac:Country>
          <cbc:IdentificationCode>${esc(input.buyerCountry.toUpperCase())}</cbc:IdentificationCode>
        </cac:Country>
      </cac:PostalAddress>
      <cac:PartyTaxScheme>
        <cbc:CompanyID>${esc(input.buyerVatOrNip)}</cbc:CompanyID>
        <cac:TaxScheme>
          <cbc:ID>VAT</cbc:ID>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${esc(input.buyerName)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>
    <cac:PayeeFinancialAccount>
      <cbc:ID>${esc(stripDashes(input.sellerIban))}</cbc:ID>
    </cac:PayeeFinancialAccount>
  </cac:PaymentMeans>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${cur}">${fmt2(taxTotal)}</cbc:TaxAmount>
${taxSubtotalsXml}
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${cur}">${fmt2(netTotal)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${cur}">${fmt2(netTotal)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${cur}">${fmt2(grandTotal)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="${cur}">${fmt2(grandTotal)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${linesXml}
</Invoice>
`;
}

function generateZugferdFacturXCii(input: GenerateInvoiceInput): string {
  const { computedLines, taxGroups, netTotal, taxTotal, grandTotal } = computeTotals(input);
  const cur = esc(input.currency.toUpperCase());
  const issue102 = esc(input.issueDate.replaceAll('-', ''));
  const due102 = esc(input.dueDate.replaceAll('-', ''));

  const linesXml = computedLines
    .map(
      (l) => `    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument>
        <ram:LineID>${l.index}</ram:LineID>
      </ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>${esc(l.name)}</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:NetPriceProductTradePrice>
          <ram:ChargeAmount>${fmt2(l.unitPrice)}</ram:ChargeAmount>
        </ram:NetPriceProductTradePrice>
      </ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery>
        <ram:BilledQuantity unitCode="${esc(l.unitCode || 'C62')}">${l.quantity}</ram:BilledQuantity>
      </ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:CategoryCode>${l.category}</ram:CategoryCode>
          <ram:RateApplicablePercent>${l.vatRate}</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation>
          <ram:LineTotalAmount>${fmt2(l.net)}</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>`,
    )
    .join('\n');

  const taxesXml = taxGroups
    .map(
      (g) => `      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>${fmt2(g.tax)}</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:BasisAmount>${fmt2(g.taxable)}</ram:BasisAmount>
        <ram:CategoryCode>${g.category}</ram:CategoryCode>
        <ram:RateApplicablePercent>${g.rate}</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice
    xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
    xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
    xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:en16931</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${esc(input.invoiceNumber)}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${issue102}</udt:DateTimeString>
    </ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
${linesXml}
    <ram:ApplicableHeaderTradeAgreement>
      <ram:BuyerReference>${esc(input.buyerReference || 'B2B-REF-001')}</ram:BuyerReference>
      <ram:SellerTradeParty>
        <ram:Name>${esc(input.sellerName)}</ram:Name>
        <ram:DefinedTradeContact>
          <ram:PersonName>${esc(input.sellerName)}</ram:PersonName>
          <ram:TelephoneUniversalCommunication>
            <ram:CompleteNumber>${esc(input.sellerPhone)}</ram:CompleteNumber>
          </ram:TelephoneUniversalCommunication>
          <ram:EmailURIUniversalCommunication>
            <ram:URIID>${esc(input.sellerEmail)}</ram:URIID>
          </ram:EmailURIUniversalCommunication>
        </ram:DefinedTradeContact>
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>${esc(input.sellerPostalCode)}</ram:PostcodeCode>
          <ram:LineOne>${esc(input.sellerStreet)}</ram:LineOne>
          <ram:CityName>${esc(input.sellerCity)}</ram:CityName>
          <ram:CountryID>${esc(input.sellerCountry.toUpperCase())}</ram:CountryID>
        </ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${esc(input.sellerVatOrNip)}</ram:ID>
        </ram:SpecifiedTaxRegistration>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${esc(input.buyerName)}</ram:Name>
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>${esc(input.buyerPostalCode)}</ram:PostcodeCode>
          <ram:LineOne>${esc(input.buyerStreet)}</ram:LineOne>
          <ram:CityName>${esc(input.buyerCity)}</ram:CityName>
          <ram:CountryID>${esc(input.buyerCountry.toUpperCase())}</ram:CountryID>
        </ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${esc(input.buyerVatOrNip)}</ram:ID>
        </ram:SpecifiedTaxRegistration>
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery />
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>${cur}</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementPaymentMeans>
        <ram:TypeCode>58</ram:TypeCode>
        <ram:PayeePartyCreditorFinancialAccount>
          <ram:IBANID>${esc(stripDashes(input.sellerIban))}</ram:IBANID>
        </ram:PayeePartyCreditorFinancialAccount>
      </ram:SpecifiedTradeSettlementPaymentMeans>
${taxesXml}
      <ram:SpecifiedTradePaymentTerms>
        <ram:DueDateDateTime>
          <udt:DateTimeString format="102">${due102}</udt:DateTimeString>
        </ram:DueDateDateTime>
      </ram:SpecifiedTradePaymentTerms>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${fmt2(netTotal)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${fmt2(netTotal)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="${cur}">${fmt2(taxTotal)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${fmt2(grandTotal)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${fmt2(grandTotal)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;
}

function generateKsefFa3(input: GenerateInvoiceInput): string {
  const { computedLines, netTotal, taxTotal, grandTotal } = computeTotals(input);
  const sellerNip = esc(stripDashes(input.sellerVatOrNip).replace(/^PL/i, ''));
  const buyerNip = esc(stripDashes(input.buyerVatOrNip).replace(/^PL/i, ''));
  const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  const linesXml = computedLines
    .map(
      (l) => `    <FaWiersz>
      <NrWierszaFa>${l.index}</NrWierszaFa>
      <P_7>${esc(l.name)}</P_7>
      <P_8A>${esc(l.unitCode || 'szt')}</P_8A>
      <P_8B>${l.quantity}</P_8B>
      <P_9A>${fmt2(l.unitPrice)}</P_9A>
      <P_11>${fmt2(l.net)}</P_11>
      <P_12>${l.vatRate}</P_12>
    </FaWiersz>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<Faktura xmlns="http://crd.gov.pl/wzor/2025/06/25/13775/">
  <Naglowek>
    <KodFormularza kodSystemowy="FA (3)" wersjaSchemy="1-0E">FA</KodFormularza>
    <WariantFormularza>3</WariantFormularza>
    <DataWytworzeniaFa>${nowIso}</DataWytworzeniaFa>
    <SystemInfo>EuroInvoiceCheck FA(3) Generator</SystemInfo>
  </Naglowek>
  <Podmiot1>
    <DaneIdentyfikacyjne>
      <NIP>${sellerNip}</NIP>
      <Nazwa>${esc(input.sellerName)}</Nazwa>
    </DaneIdentyfikacyjne>
    <Adres>
      <KodKraju>${esc(input.sellerCountry.toUpperCase() || 'PL')}</KodKraju>
      <AdresL1>${esc(input.sellerStreet)}</AdresL1>
      <AdresL2>${esc(`${input.sellerPostalCode} ${input.sellerCity}`.trim())}</AdresL2>
    </Adres>
    <DaneKontaktowe>
      <Email>${esc(input.sellerEmail)}</Email>
      <Telefon>${esc(input.sellerPhone)}</Telefon>
    </DaneKontaktowe>
  </Podmiot1>
  <Podmiot2>
    <DaneIdentyfikacyjne>
      <NIP>${buyerNip}</NIP>
      <Nazwa>${esc(input.buyerName)}</Nazwa>
    </DaneIdentyfikacyjne>
    <Adres>
      <KodKraju>${esc(input.buyerCountry.toUpperCase() || 'PL')}</KodKraju>
      <AdresL1>${esc(input.buyerStreet)}</AdresL1>
      <AdresL2>${esc(`${input.buyerPostalCode} ${input.buyerCity}`.trim())}</AdresL2>
    </Adres>
    <JST>2</JST>
    <GV>2</GV>
  </Podmiot2>
  <Fa>
    <KodWaluty>${esc(input.currency.toUpperCase() || 'PLN')}</KodWaluty>
    <P_1>${esc(input.issueDate)}</P_1>
    <P_2>${esc(input.invoiceNumber)}</P_2>
    <P_13_1>${fmt2(netTotal)}</P_13_1>
    <P_14_1>${fmt2(taxTotal)}</P_14_1>
    <P_15>${fmt2(grandTotal)}</P_15>
    <Adnotacje>
      <P_16>2</P_16>
      <P_17>2</P_17>
      <P_18>2</P_18>
      <P_18A>2</P_18A>
      <Zwolnienie>
        <P_19N>1</P_19N>
      </Zwolnienie>
      <NoweSrodkiTransportu>
        <P_22N>1</P_22N>
      </NoweSrodkiTransportu>
      <P_23>2</P_23>
      <PMarzy>
        <P_PMarzyN>1</P_PMarzyN>
      </PMarzy>
    </Adnotacje>
    <RodzajFaktury>VAT</RodzajFaktury>
${linesXml}
    <Platnosc>
      <TerminPlatnosci>
        <Termin>${esc(input.dueDate)}</Termin>
      </TerminPlatnosci>
      <RachunekBankowy>
        <NrRB>${esc(stripDashes(input.sellerIban))}</NrRB>
      </RachunekBankowy>
    </Platnosc>
  </Fa>
</Faktura>
`;
}

export function generateEInvoiceXml(input: GenerateInvoiceInput): string {
  switch (input.targetFormat) {
    case 'xrechnung-ubl':
      return generateXRechnungUbl(input);
    case 'zugferd-facturx-cii':
      return generateZugferdFacturXCii(input);
    case 'ksef-fa3':
      return generateKsefFa3(input);
  }
}
