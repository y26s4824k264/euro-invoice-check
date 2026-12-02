/**
 * Pure client-side PDF/A-3 embedded e-invoice XML extractor.
 * Extracts embedded factur-x.xml / zugferd-invoice.xml / xrechnung.xml
 * directly from PDF bytes in-memory without uploading anything to a server.
 */

export interface PdfExtractionResult {
  found: boolean;
  xml?: string;
  embeddedFileName?: string;
  reason?: string;
}

const KNOWN_XML_NAMES = [
  'factur-x.xml',
  'zugferd-invoice.xml',
  'ZUGFeRD-invoice.xml',
  'xrechnung.xml',
  'order-x.xml',
  'invoice.xml',
];

const XML_MARKERS = [
  '<rsm:CrossIndustryInvoice',
  '<CrossIndustryInvoice',
  '<ubl:Invoice',
  '<Invoice',
  '<CreditNote',
  '<Faktura',
];

function indexOfBytes(haystack: Uint8Array, needle: Uint8Array, start = 0): number {
  const limit = haystack.length - needle.length;
  outer: for (let i = start; i <= limit; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

function looksLikeInvoiceXml(text: string): boolean {
  const head = text.slice(0, 1200);
  return XML_MARKERS.some((m) => head.includes(m));
}

function cleanXmlString(raw: string): string {
  const cleaned = raw.replace(/^\uFEFF/, '').trim();
  const xmlStart = cleaned.indexOf('<?xml');
  if (xmlStart >= 0) return cleaned.slice(xmlStart).trim();
  const tagStart = cleaned.indexOf('<');
  return tagStart >= 0 ? cleaned.slice(tagStart).trim() : cleaned;
}

async function inflateZlib(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  for (const format of ['deflate', 'deflate-raw'] as const) {
    try {
      const ds = new DecompressionStream(format);
      const writer = ds.writable.getWriter();
      writer.write(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) as unknown as BufferSource);
      writer.close();
      const reader = ds.readable.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        chunks.push(value);
        total += value.byteLength;
      }
      const out = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        out.set(c, offset);
        offset += c.byteLength;
      }
      if (out.byteLength > 0) return out;
    } catch {
      // Try next stream format
    }
  }
  return null;
}

export async function extractXmlFromPdfBytes(pdfBytes: Uint8Array): Promise<PdfExtractionResult> {
  const decoderLatin1 = new TextDecoder('latin1');
  const decoderUtf8 = new TextDecoder('utf-8', { fatal: false });
  const asciiHeader = decoderLatin1.decode(pdfBytes.subarray(0, 16));
  if (!asciiHeader.startsWith('%PDF-')) {
    return { found: false, reason: 'File does not start with a valid %PDF- header.' };
  }

  // Detect embedded filename hint from PDF catalog
  const fullLatin1 = decoderLatin1.decode(pdfBytes);
  let detectedName: string | undefined;
  for (const name of KNOWN_XML_NAMES) {
    if (fullLatin1.toLowerCase().includes(name.toLowerCase())) {
      detectedName = name;
      break;
    }
  }

  const streamToken = new TextEncoder().encode('stream');
  const endstreamToken = new TextEncoder().encode('endstream');

  let pos = 0;
  while (pos < pdfBytes.length) {
    const sIdx = indexOfBytes(pdfBytes, streamToken, pos);
    if (sIdx < 0) break;

    // Ensure token is followed by LF or CRLF
    let dataStart = sIdx + streamToken.length;
    if (pdfBytes[dataStart] === 0x0d && pdfBytes[dataStart + 1] === 0x0a) {
      dataStart += 2;
    } else if (pdfBytes[dataStart] === 0x0a) {
      dataStart += 1;
    } else {
      pos = sIdx + 1;
      continue;
    }

    const eIdx = indexOfBytes(pdfBytes, endstreamToken, dataStart);
    if (eIdx < 0) break;

    // Trim trailing CR/LF before endstream
    let dataEnd = eIdx;
    while (dataEnd > dataStart && (pdfBytes[dataEnd - 1] === 0x0a || pdfBytes[dataEnd - 1] === 0x0d)) {
      dataEnd--;
    }

    const slice = pdfBytes.subarray(dataStart, dataEnd);
    pos = eIdx + endstreamToken.length;

    if (slice.byteLength < 60) continue;

    // 1. Check uncompressed UTF-8 stream
    const rawText = decoderUtf8.decode(slice);
    if (looksLikeInvoiceXml(rawText)) {
      return {
        found: true,
        xml: cleanXmlString(rawText),
        embeddedFileName: detectedName ?? 'embedded-invoice.xml',
      };
    }

    // 2. Check zlib / FlateDecode compressed stream
    if (slice[0] === 0x78 || (slice[0] & 0x0f) === 0x08) {
      const inflated = await inflateZlib(slice);
      if (inflated) {
        const inflatedText = decoderUtf8.decode(inflated);
        if (looksLikeInvoiceXml(inflatedText)) {
          return {
            found: true,
            xml: cleanXmlString(inflatedText),
            embeddedFileName: detectedName ?? 'factur-x.xml',
          };
        }
      }
    }
  }

  return {
    found: false,
    embeddedFileName: detectedName,
    reason:
      'No embedded ZUGFeRD / Factur-X / XRechnung XML stream found in this PDF. Plain PDFs without embedded XML are not valid EU structured e-invoices under EN 16931.',
  };
}
