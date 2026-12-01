<?php
declare(strict_types=1);

/**
 * Dynamic Open Graph / WhatsApp / Social preview renderer for Invitto public invitations.
 * Invoked via .htaccess ONLY for social/messaging link-preview crawlers requesting /i/:slug.
 * Regular browsers always load the React SPA (/index.html) directly.
 */

header('Content-Type: text/html; charset=utf-8');
header('Vary: User-Agent');

$SITE_ORIGIN = 'https://invitto.com.mx';
$DEFAULT_OG_IMAGE = $SITE_ORIGIN . '/og-invitation.jpg';
$SUPABASE_URL = 'https://supabase.drapersystems.online';
$SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzg3ODc4NTY3LCJleHAiOjIxMDMyMzg1Njd9.4q4MMElCLvG_Rt5HZcDpTHda_oT0ISq2jsA6EogABCA';

$rawSlug = isset($_GET['slug']) ? (string) $_GET['slug'] : '';
$slug = trim(rawurldecode($rawSlug));

if ($slug === '' || mb_strlen($slug, 'UTF-8') > 160) {
    http_response_code(404);
    echo '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Invitación no encontrada · Invitto</title><meta name="robots" content="noindex"></head><body>Invitación no encontrada.</body></html>';
    exit;
}

function h(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function fetchEventByExactSlug(string $supabaseUrl, string $anonKey, string $slug): ?array {
    $endpoint = rtrim($supabaseUrl, '/') . '/rest/v1/events'
        . '?slug=eq.' . rawurlencode($slug)
        . '&is_published=eq.true'
        . '&select=title,event_type,date_time,venue_name,venue_address,theme_config,slug'
        . '&limit=1';

    $headers = [
        'apikey: ' . $anonKey,
        'Authorization: Bearer ' . $anonKey,
        'Accept-Profile: invitto',
        'Accept: application/json',
    ];

    $body = null;
    $status = 0;

    if (function_exists('curl_init')) {
        $ch = curl_init($endpoint);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_TIMEOUT => 3,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_SSL_VERIFYPEER => true,
        ]);
        $resp = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if (is_string($resp) && $status >= 200 && $status < 300) {
            $body = $resp;
        }
    } else {
        $ctx = stream_context_create([
            'http' => [
                'method' => 'GET',
                'header' => implode("\r\n", $headers) . "\r\n",
                'timeout' => 3,
                'ignore_errors' => true,
            ],
        ]);
        $resp = @file_get_contents($endpoint, false, $ctx);
        if (is_string($resp)) {
            $body = $resp;
        }
    }

    if (!$body) {
        return null;
    }

    $decoded = json_decode($body, true);
    if (!is_array($decoded) || empty($decoded) || !is_array($decoded[0])) {
        return null;
    }

    return $decoded[0];
}

function formatDateSpanish(?string $isoDate): ?string {
    if (!$isoDate) return null;
    try {
        $dt = new DateTimeImmutable($isoDate);
        $mxTz = new DateTimeZone('America/Mexico_City');
        $dt = $dt->setTimezone($mxTz);

        $days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        $months = [
            1 => 'enero', 2 => 'febrero', 3 => 'marzo', 4 => 'abril',
            5 => 'mayo', 6 => 'junio', 7 => 'julio', 8 => 'agosto',
            9 => 'septiembre', 10 => 'octubre', 11 => 'noviembre', 12 => 'diciembre',
        ];

        $dayName = $days[(int) $dt->format('w')] ?? '';
        $dayNum = (int) $dt->format('j');
        $monthName = $months[(int) $dt->format('n')] ?? '';
        $year = $dt->format('Y');

        return trim("{$dayName} {$dayNum} de {$monthName} de {$year}");
    } catch (Throwable $e) {
        return null;
    }
}

function normalizeImageUrl(?string $raw, string $siteOrigin): ?string {
    if (!$raw) return null;
    $trimmed = trim($raw);
    if ($trimmed === '') return null;

    // Skip videos, data URIs, and SVGs (WhatsApp/Facebook ignore SVG/video as og:image)
    if (preg_match('/^(data:|blob:)/i', $trimmed)) return null;
    $pathOnly = parse_url($trimmed, PHP_URL_PATH) ?: '';
    if (preg_match('/\.(svg|mp4|webm|mov|m4v)(\?|$)/i', $pathOnly)) return null;

    if (preg_match('#^https?://#i', $trimmed)) {
        return $trimmed;
    }
    if (substr($trimmed, 0, 2) === '//') {
        return 'https:' . $trimmed;
    }
    if (substr($trimmed, 0, 1) === '/') {
        return rtrim($siteOrigin, '/') . $trimmed;
    }
    return rtrim($siteOrigin, '/') . '/' . ltrim($trimmed, '/');
}

function extractBestEventImage(array $cfg, string $siteOrigin, string $fallbackImage): array {
    $candidates = [];

    if (!empty($cfg['og_image_url']) && is_string($cfg['og_image_url'])) {
        $candidates[] = $cfg['og_image_url'];
    }
    if (!empty($cfg['hero_image_url']) && is_string($cfg['hero_image_url'])) {
        $candidates[] = $cfg['hero_image_url'];
    }
    if (!empty($cfg['heroImage']) && is_string($cfg['heroImage'])) {
        $candidates[] = $cfg['heroImage'];
    }

    // Check first valid photo from gallery if no explicit hero image was uploaded
    $galleryKeys = ['gallery_images', 'galleryImages', 'gallery'];
    foreach ($galleryKeys as $gk) {
        if (!empty($cfg[$gk]) && is_array($cfg[$gk])) {
            foreach ($cfg[$gk] as $item) {
                if (is_string($item) && trim($item) !== '') {
                    $candidates[] = $item;
                    break 2;
                }
                if (is_array($item) && !empty($item['url']) && is_string($item['url'])) {
                    $candidates[] = $item['url'];
                    break 2;
                }
            }
        }
    }

    foreach ($candidates as $candidate) {
        $url = normalizeImageUrl($candidate, $siteOrigin);
        if ($url !== null) {
            return ['url' => $url, 'is_default' => false];
        }
    }

    // Special illustrated themes with name-free custom covers
    $theme = isset($cfg['theme']) && is_string($cfg['theme']) ? strtolower(trim($cfg['theme'])) : '';
    if ($theme === 'dulce-espera') {
        return ['url' => rtrim($siteOrigin, '/') . '/images/templates/dulce-espera.jpg', 'is_default' => false];
    }

    return ['url' => $fallbackImage, 'is_default' => true];
}

function guessImageMime(string $url): string {
    $path = strtolower((string) (parse_url($url, PHP_URL_PATH) ?: ''));
    if (substr($path, -4) === '.png') return 'image/png';
    if (substr($path, -5) === '.webp') return 'image/webp';
    return 'image/jpeg';
}

function truncateClean(string $text, int $maxLen = 180): string {
    $text = preg_replace('/\s+/u', ' ', trim($text)) ?? trim($text);
    if (mb_strlen($text, 'UTF-8') <= $maxLen) {
        return $text;
    }
    $slice = mb_substr($text, 0, $maxLen - 1, 'UTF-8');
    $lastSpace = mb_strrpos($slice, ' ', 0, 'UTF-8');
    if ($lastSpace !== false && $lastSpace > (int) ($maxLen * 0.6)) {
        $slice = mb_substr($slice, 0, $lastSpace, 'UTF-8');
    }
    return rtrim($slice, " .,;:-·") . '…';
}

$event = fetchEventByExactSlug($SUPABASE_URL, $SUPABASE_ANON_KEY, $slug);

if (!$event) {
    http_response_code(404);
    header('Cache-Control: no-cache, no-store, must-revalidate');
    echo '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Invitación no encontrada · Invitto</title><meta name="robots" content="noindex"></head><body>Invitación no encontrada.</body></html>';
    exit;
}

$cfg = is_array($event['theme_config'] ?? null) ? $event['theme_config'] : [];
$title = trim((string) ($event['title'] ?? 'Invitación Digital'));
if ($title === '') {
    $title = 'Invitación Digital';
}

$dateText = formatDateSpanish(isset($event['date_time']) ? (string) $event['date_time'] : null);
$venueText = trim((string) ($event['venue_name'] ?? ''));
$quoteText = '';
if (!empty($cfg['welcome_quote']) && is_string($cfg['welcome_quote'])) {
    $quoteText = trim($cfg['welcome_quote']);
} elseif (!empty($cfg['welcome_message']) && is_string($cfg['welcome_message'])) {
    $quoteText = trim($cfg['welcome_message']);
}

$descParts = [];
if ($dateText) $descParts[] = $dateText;
if ($venueText !== '') $descParts[] = $venueText;

if ($quoteText !== '') {
    $descParts[] = $quoteText;
} else {
    $descParts[] = '¡Estás invitado! Abre tu invitación y confirma tu asistencia.';
}

$description = truncateClean(implode(' · ', $descParts), 190);
$imgInfo = extractBestEventImage($cfg, $SITE_ORIGIN, $DEFAULT_OG_IMAGE);
$imageUrl = $imgInfo['url'];
$imageMime = guessImageMime($imageUrl);
$canonicalUrl = $SITE_ORIGIN . '/i/' . rawurlencode($slug);

header('Cache-Control: public, max-age=300');
http_response_code(200);
?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title><?= h($title) ?> · Invitación Digital</title>
  <meta name="description" content="<?= h($description) ?>" />
  <link rel="canonical" href="<?= h($canonicalUrl) ?>" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Invitto" />
  <meta property="og:locale" content="es_MX" />
  <meta property="og:url" content="<?= h($canonicalUrl) ?>" />
  <meta property="og:title" content="<?= h($title) ?>" />
  <meta property="og:description" content="<?= h($description) ?>" />
  <meta property="og:image" content="<?= h($imageUrl) ?>" />
  <meta property="og:image:secure_url" content="<?= h($imageUrl) ?>" />
  <meta property="og:image:type" content="<?= h($imageMime) ?>" />
  <meta property="og:image:alt" content="<?= h($title) ?>" />
<?php if ($imgInfo['is_default']): ?>
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
<?php endif; ?>

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="<?= h($title) ?>" />
  <meta name="twitter:description" content="<?= h($description) ?>" />
  <meta name="twitter:image" content="<?= h($imageUrl) ?>" />
</head>
<body>
  <h1><?= h($title) ?></h1>
  <p><?= h($description) ?></p>
  <p><a href="<?= h($canonicalUrl) ?>">Abrir invitación</a></p>
</body>
</html>
