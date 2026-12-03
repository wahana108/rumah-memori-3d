/**
 * Vercel Serverless Function — Validasi Keamanan Tautan Eksternal (/api/cek-link).
 *
 * Menerima request POST dengan JSON body `{ url }`:
 * 1. Validasi ketat sisi server:
 *    - Wajib protokol `https://` dan format URL valid
 *    - Menolak skrip/skema berbahaya (`javascript:`, `data:`, `vbscript:`, `file:`, dll.)
 *    - Menolak IP/host lokal & jaringan privat (`localhost`, `127.0.0.1`, `10.x`, `192.168.x`, `172.16-31.x`, `169.254.x`, `::1`, dll.)
 * 2. Jika `GOOGLE_SAFE_BROWSING_API_KEY` tersedia di Environment Variables Vercel,
 *    memeriksa tautan ke Google Safe Browsing API v4.
 *    Jika key belum dipasang, meloloskan URL valid dengan `verified: true, mode: "basic-validation"`.
 */

const MAX_URL_LENGTH = 500;

const DANGEROUS_SCHEME_PATTERN = /^\s*(javascript|data|vbscript|file|blob|ftp):/i;

function isPrivateOrLocalHostname(rawHost) {
  const host = String(rawHost || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '');

  if (!host) return true;

  // Nama host lokal / jaringan internal
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '::' ||
    host === '::1'
  ) {
    return true;
  }

  // IPv6 private / link-local (fc00::/7, fe80::/10, ::ffff:127.x, dll.)
  if (host.includes(':')) {
    if (
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe8') ||
      host.startsWith('fe9') ||
      host.startsWith('fea') ||
      host.startsWith('feb') ||
      host.startsWith('::ffff:127.') ||
      host.startsWith('::ffff:10.') ||
      host.startsWith('::ffff:192.168.') ||
      host.startsWith('::ffff:169.254.') ||
      host === '0:0:0:0:0:0:0:1'
    ) {
      return true;
    }
    return false;
  }

  // IPv4 numerik standar (misal 127.0.0.1, 10.0.0.1, 192.168.1.1, 172.16-31.x.x, 169.254.x.x)
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b, c, d] = ipv4Match.slice(1).map(Number);
    if ([a, b, c, d].some((n) => Number.isNaN(n) || n > 255)) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }

  // Tolak IP integer tunggal / heksadesimal (misal https://2130706433 atau https://0x7f000001)
  if (/^(0x[0-9a-f]+|\d+)$/i.test(host)) {
    return true;
  }

  // Domain publik minimal memiliki satu titik (tolak hostname intranet tanpa TLD)
  if (!host.includes('.')) {
    return true;
  }

  return false;
}

function validateUrlServerSide(rawInput) {
  if (typeof rawInput !== 'string') {
    return { ok: false, error: 'Parameter url wajib berupa string.' };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'URL tidak boleh kosong.' };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      error: `Panjang URL melebihi batas maksimal (${MAX_URL_LENGTH} karakter).`,
    };
  }

  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) {
    return {
      ok: false,
      error: 'URL mengandung karakter kontrol atau spasi yang tidak valid.',
    };
  }

  if (DANGEROUS_SCHEME_PATTERN.test(trimmed)) {
    return {
      ok: false,
      error: 'Skema URL berbahaya (javascript:, data:, dll.) tidak diizinkan.',
    };
  }

  if (!/^https:\/\//i.test(trimmed)) {
    return {
      ok: false,
      error: 'URL wajib menggunakan protokol https://.',
    };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Format URL tidak valid.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Hanya protokol https:// yang diizinkan.' };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: 'URL tidak boleh menyertakan kredensial login di dalam alamat.',
    };
  }

  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return {
      ok: false,
      error: 'Alamat lokal atau IP privat (localhost, 127.0.0.1, jaringan internal) ditolak.',
    };
  }

  return { ok: true, normalizedUrl: parsed.toString() };
}

async function checkGoogleSafeBrowsing(url, apiKey) {
  const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(
    apiKey
  )}`;

  const payload = {
    client: {
      clientId: 'rumah-memori-3d',
      clientVersion: '1.0.0',
    },
    threatInfo: {
      threatTypes: [
        'MALWARE',
        'SOCIAL_ENGINEERING',
        'UNWANTED_SOFTWARE',
        'POTENTIALLY_HARMFUL_APPLICATION',
      ],
      platformTypes: ['ANY_PLATFORM'],
      threatEntryTypes: ['URL'],
      threatEntries: [{ url }],
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { checked: false, safe: true, reason: `HTTP ${response.status}` };
    }

    const data = await response.json();
    const matches = Array.isArray(data?.matches) ? data.matches : [];
    if (matches.length > 0) {
      return {
        checked: true,
        safe: false,
        threatType: matches[0]?.threatType || 'THREAT_DETECTED',
      };
    }

    return { checked: true, safe: true };
  } catch (err) {
    return { checked: false, safe: true, reason: err?.message || 'timeout' };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      ok: false,
      verified: false,
      error: 'Metode tidak diizinkan. Gunakan POST dengan body JSON { url }.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({
        ok: false,
        verified: false,
        error: 'Body request harus berupa JSON valid.',
      });
    }
  }

  const check = validateUrlServerSide(body?.url);
  if (!check.ok) {
    return res.status(400).json({
      ok: false,
      verified: false,
      mode: 'basic-validation',
      error: check.error,
    });
  }

  const safeBrowsingKey = (process.env.GOOGLE_SAFE_BROWSING_API_KEY || '').trim();
  if (!safeBrowsingKey) {
    return res.status(200).json({
      ok: true,
      verified: true,
      mode: 'basic-validation',
      url: check.normalizedUrl,
    });
  }

  const sbResult = await checkGoogleSafeBrowsing(check.normalizedUrl, safeBrowsingKey);
  if (!sbResult.safe) {
    return res.status(400).json({
      ok: false,
      verified: false,
      mode: 'google-safe-browsing',
      threatType: sbResult.threatType,
      error: 'Tautan terdeteksi berbahaya oleh Google Safe Browsing dan ditolak.',
    });
  }

  return res.status(200).json({
    ok: true,
    verified: true,
    mode: sbResult.checked ? 'google-safe-browsing' : 'basic-validation',
    url: check.normalizedUrl,
  });
}
