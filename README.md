# 01 — EuroInvoiceCheck (EU 2027 E-Invoice Hub)

100% browser-local EU e-invoice validator, human-readable viewer, and XML generator targeting the **2027 mandatory e-invoicing deadlines**:
- **Germany**: `XRechnung 3.0` (UBL 2.1 / CII) & `ZUGFeRD 2.x` PDF/A-3 (mandatory B2B issuing for >€800k from **Jan 1, 2027**)
- **France**: `Factur-X` PDF/A-3 & CII (ETIs 2026, SMEs **Sep 1, 2027**)
- **Poland**: `KSeF FA(3)` (`http://crd.gov.pl/wzor/2025/06/25/13775/`, mandatory **Jan 1, 2027**)

## Key Highlights
- **0% Server Upload / GDPR-Safe**: Even hybrid `ZUGFeRD` / `Factur-X` `.pdf` files are decompressed (`FlateDecode`) and validated directly in-browser.
- **Zero Server Cost**: Deploys as pure static assets to **Cloudflare Pages** (free global CDN), or via Docker on your Silicon Valley VPS.
- **Built-in Monetization**: Configure your Creem/Paddle checkout URL, Apify API Actor link, and DE/FR/PL accounting affiliate links in `src/config/monetization.ts`.

## Local Development & Tests
```bash
npm install
npm test
npm run dev
npm run build
```

## Deploy Option A — Cloudflare Pages ($0/month, Recommended)
1. Push this folder to GitHub or run `npx wrangler pages deploy dist --project-name=euro-invoice-check`.
2. Bind your custom domain in Cloudflare DNS.

## Deploy Option B — Your Silicon Valley VPS (Docker)
```bash
docker build -t eu-einvoice-hub .
docker run -d --restart=always -p 8081:80 eu-einvoice-hub
```
Then proxy via Nginx/Caddy with HTTPS (Let's Encrypt) + Cloudflare CDN.
