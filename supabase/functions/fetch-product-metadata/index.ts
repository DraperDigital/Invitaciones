// Best-effort Open Graph / JSON-LD metadata extractor for Gift Registry product links.
// Never blocks gift creation: if a store blocks scraping or times out, the client falls back
// gracefully to domain-inferred store name + manual entry.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function isSafePublicUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    // Block localhost and common private/link-local ranges (SSRF protection)
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host === '0.0.0.0' ||
      host.startsWith('[::1]')
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMeta(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
      new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, 'i'),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, 'i'),
    ];
    for (const re of patterns) {
      const m = html.match(re);
      if (m?.[1]) return decodeHtmlEntities(m[1]);
    }
  }
  return null;
}

function parsePrice(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (!raw) return null;
  const cleaned = String(raw).replace(/[^0-9.,]/g, '').replace(/,/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function extractJsonLdProduct(html: string): { title?: string; image?: string; price?: number } {
  const result: { title?: string; image?: string; price?: number } = {};
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const nodes = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
          ? parsed['@graph']
          : [parsed];

      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue;
        const type = Array.isArray(node['@type']) ? node['@type'].join(',') : String(node['@type'] || '');
        if (!/Product/i.test(type)) continue;

        if (!result.title && typeof node.name === 'string') {
          result.title = decodeHtmlEntities(node.name);
        }
        if (!result.image && node.image) {
          const img = Array.isArray(node.image) ? node.image[0] : node.image;
          if (typeof img === 'string') result.image = img;
          else if (typeof img?.url === 'string') result.image = img.url;
        }
        if (!result.price && node.offers) {
          const offer = Array.isArray(node.offers) ? node.offers[0] : node.offers;
          const p = parsePrice(offer?.price ?? offer?.lowPrice);
          if (p) result.price = p;
        }
      }
    } catch {
      // ignore malformed JSON-LD blocks
    }
  }
  return result;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const safeUrl = isSafePublicUrl(String(body?.url || ''));
    if (!safeUrl) {
      return new Response(JSON.stringify({ ok: false, error: 'invalid_url' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(safeUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; InvittoBot/1.0; +https://invitto.com.mx)',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'es-MX,es;q=0.9,en;q=0.8',
      },
    }).finally(() => clearTimeout(timeoutId));

    if (!res.ok) {
      return new Response(JSON.stringify({ ok: false, status: res.status }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const html = (await res.text()).slice(0, 250_000);
    const ld = extractJsonLdProduct(html);

    const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
    const title =
      ld.title ||
      extractMeta(html, ['og:title', 'twitter:title']) ||
      (titleTag ? decodeHtmlEntities(titleTag) : null);

    let image = ld.image || extractMeta(html, ['og:image', 'twitter:image', 'og:image:secure_url']);
    if (image && image.startsWith('/')) {
      image = `${safeUrl.origin}${image}`;
    }

    const price =
      ld.price ??
      parsePrice(extractMeta(html, ['product:price:amount', 'og:price:amount', 'twitter:data1']));

    return new Response(
      JSON.stringify({
        ok: true,
        title: title ? title.slice(0, 140) : null,
        image_url: image || null,
        price_mxn: price,
      }),
      {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  } catch {
    return new Response(JSON.stringify({ ok: false }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
