export type SupportedLocale = 'de' | 'fr' | 'pl' | 'en';

export interface AffiliatePartner {
  name: string;
  tagline: string;
  cta: string;
  url: string;
  badge: string;
}

const APIFY_EINVOICE_URL = 'https://apify.com/eurocompliance_dev/eu-einvoice-validator-generator';
const APIFY_TENDERS_URL = 'https://apify.com/eurocompliance_dev/eu-tenders-fr-companies';
const APIFY_STORE_PROFILE = 'https://apify.com/eurocompliance_dev';
const SURFSHARK_CJ_URL = 'https://www.kqzyfj.com/click-101948434-15438547';

/**
 * Monetization config:
 * - Currently wired 100% to live, monetized Pay-Per-Event Apify Actors (zero dead links).
 * - When your Creem checkout or DE/FR/PL accounting affiliate links (Impact / CJ -> WorldFirst)
 *   are approved, swap `proCheckoutUrl` and any partner `url` below and push to redeploy automatically.
 */
export const MONETIZATION_CONFIG = {
  proCheckoutUrl: APIFY_EINVOICE_URL,
  apiMarketplaceUrl: APIFY_EINVOICE_URL,
  storeProfileUrl: APIFY_STORE_PROFILE,
  affiliates: {
    de: [
      {
        name: 'EU E-Invoice Batch & MCP API',
        tagline: 'Automatisierte Massenprüfung, ZUGFeRD PDF/A-3 Extraktion & XRechnung-Generierung via REST API, n8n oder Make ($0.005/Rechnung).',
        cta: 'API auf Apify starten',
        url: APIFY_EINVOICE_URL,
        badge: 'DE 2027 API',
      },
      {
        name: 'EU-Ausschreibungen (TED) & B2B API',
        tagline: 'Aktive öffentliche Ausschreibungen aus 27 EU-Ländern (TED API v3) inkl. deutscher & französischer Vergabedaten automatisch abrufen.',
        cta: 'TED API entdecken',
        url: APIFY_TENDERS_URL,
        badge: 'EU B2B Daten',
      },
      {
        name: 'Surfshark VPN für Remote-Buchhaltung',
        tagline: 'Schützen Sie Online-Banking, Steuerportal-Logins und E-Rechnungs-Workflows im Hotel- oder Café-WLAN auf unbegrenzt vielen Geräten. (Anzeige / Affiliate-Link)',
        cta: 'Surfshark ansehen',
        url: SURFSHARK_CJ_URL,
        badge: 'Partnerlink · Schutz',
      },
    ],
    fr: [
      {
        name: 'API Factur-X & E-Invoice Batch',
        tagline: 'Extraction automatique PDF/A-3 Factur-X, validation EN 16931 et génération XML pour n8n, Make et agents IA (0,005 $/facture).',
        cta: 'Ouvrir l’API Apify',
        url: APIFY_EINVOICE_URL,
        badge: 'Prêt 2026–2027',
      },
      {
        name: 'API Marchés Publics EU (TED) & SIRENE',
        tagline: 'Extrayez les appels d’offres européens (TED v3) enrichis avec les données officielles SIRENE (CA, dirigeants, effectifs, code NAF).',
        cta: 'Explorer l’API B2B',
        url: APIFY_TENDERS_URL,
        badge: 'SIRENE + TED',
      },
      {
        name: 'Surfshark VPN pour freelances & PME',
        tagline: 'Sécurisez vos accès comptables, bancaires et Factur-X sur les Wi-Fi publics, sur un nombre illimité d’appareils. (Lien affilié)',
        cta: 'Découvrir Surfshark',
        url: SURFSHARK_CJ_URL,
        badge: 'Lien partenaire',
      },
    ],
    pl: [
      {
        name: 'API KSeF FA(3) & E-Faktury Batch',
        tagline: 'Masowa walidacja XML KSeF FA(3), sprawdzanie sumy kontrolnej NIP i generowanie e-faktur przez REST API, n8n lub Make ($0.005/plik).',
        cta: 'Uruchom API na Apify',
        url: APIFY_EINVOICE_URL,
        badge: 'Gotowe na KSeF',
      },
      {
        name: 'API Przetargi UE (TED) & B2B',
        tagline: 'Automatyczne pobieranie aktywnych zamówień publicznych z 27 krajów UE (TED API v3) w formacie JSON gotowym do CRM.',
        cta: 'Sprawdź API TED',
        url: APIFY_TENDERS_URL,
        badge: 'Przetargi UE',
      },
      {
        name: 'Surfshark VPN dla firm i zdalnej księgowości',
        tagline: 'Chroń logowania do bankowości, KSeF i poczty firmowej w publicznych sieciach Wi-Fi na dowolnej liczbie urządzeń. (Link partnerski / Reklama)',
        cta: 'Sprawdź Surfshark',
        url: SURFSHARK_CJ_URL,
        badge: 'Link partnerski',
      },
    ],
    en: [
      {
        name: 'EU E-Invoice Batch & MCP API (Apify)',
        tagline: 'Automate bulk XRechnung 3.0, Factur-X PDF/A-3 & Poland KSeF FA(3) validation/generation in n8n, Make, or AI Agents ($0.005/invoice).',
        cta: 'Open E-Invoice API',
        url: APIFY_EINVOICE_URL,
        badge: 'Pay-Per-Event API',
      },
      {
        name: 'EU Public Tenders (TED) & France SIRENE API',
        tagline: 'Pull live 27-country EU government procurement notices via TED API v3 and enrich French company financials/directors via SIRENE.',
        cta: 'Open Tenders API',
        url: APIFY_TENDERS_URL,
        badge: 'B2B Open Data',
      },
      {
        name: 'Surfshark VPN for Cross-Border SMBs',
        tagline: 'Protect online banking, tax portals, and remote invoicing sessions on hotel or cafe Wi-Fi across unlimited devices. (Affiliate link)',
        cta: 'Visit Surfshark',
        url: SURFSHARK_CJ_URL,
        badge: 'Partner · Privacy',
      },
    ],
  } satisfies Record<SupportedLocale, AffiliatePartner[]>,
};
