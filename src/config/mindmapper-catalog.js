/**
 * Katalog log publik Mindmapper untuk pemilih tautan di Rumah Memori 3D.
 *
 * - Diambil hanya saat pemilih dibuka (lazy), tanpa polling atau timer.
 * - Disimpan di localStorage sekitar 6 jam.
 * - Jika gagal, timeout, atau bentuk JSON tidak valid, pemanggil mendapat hasil gagal
 *   tanpa melempar error, sehingga formulir tautan manual tetap berjalan.
 */

import { LIMITS } from './limits.js';

export const DEFAULT_MINDMAPPER_CATALOG_URL =
  'https://mindmapper-with-auth.vercel.app/api/public-catalog';

export const MINDMAPPER_PRODUCTION_HOSTS = Object.freeze([
  'mindmapper-with-auth.vercel.app',
  'mindmapper-with-auth-r5ts.vercel.app',
]);

const MINDMAPPER_LEGACY_HOST = 'mindmapper-with-auth-r5ts.vercel.app';
const MINDMAPPER_CURRENT_HOST = 'mindmapper-with-auth.vercel.app';

const CACHE_KEY_PREFIX = 'rumah-memori-3d:mindmapper-public-catalog:v2:';
const LEGACY_CACHE_KEYS = Object.freeze([
  'rumah-memori-3d:mindmapper-public-catalog:v1',
]);
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 5000;
const MAX_CATALOG_ITEMS = 50;
const MAX_RESPONSE_CHARS = 256_000;
const MAX_RAW_TITLE_LENGTH = 150;
const MAX_ID_LENGTH = 80;

const RAW_CATALOG_URL = String(import.meta.env.VITE_MINDMAPPER_CATALOG_URL || '').trim();
const RAW_EXTRA_HOSTS = String(import.meta.env.VITE_MINDMAPPER_ALLOWED_HOSTS || '');

let memoryCache = null;

function nowMs() {
  return Date.now();
}

function isLocalHttpHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1';
}

/**
 * Alamat katalog: env jika diisi, jika tidak memakai URL produksi Mindmapper.
 * @returns {string}
 */
export function getMindmapperCatalogUrl() {
  return RAW_CATALOG_URL || DEFAULT_MINDMAPPER_CATALOG_URL;
}

function resolveCatalogRequestUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '';

  try {
    if (value.startsWith('/')) {
      if (typeof window === 'undefined' || !window.location?.origin) return '';
      return new URL(value, window.location.origin).toString();
    }

    const parsed = new URL(value);
    if (parsed.protocol === 'https:' && parsed.hostname) {
      return parsed.toString();
    }
    if (parsed.protocol === 'http:' && isLocalHttpHost(parsed.hostname)) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function collectAllowedItemHosts() {
  const hosts = new Set(MINDMAPPER_PRODUCTION_HOSTS);

  RAW_EXTRA_HOSTS.split(',')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .forEach((host) => hosts.add(host));

  const catalogUrl = resolveCatalogRequestUrl(getMindmapperCatalogUrl());
  if (catalogUrl) {
    try {
      const parsed = new URL(catalogUrl);
      if (parsed.protocol === 'https:' && parsed.hostname) {
        hosts.add(parsed.hostname.toLowerCase());
      }
    } catch {
      // Abaikan URL katalog yang tidak bisa diurai
    }
  }

  return hosts;
}

function sanitizeTitle(rawTitle) {
  return String(rawTitle || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_RAW_TITLE_LENGTH);
}

/**
 * Menulis ulang hanya URL https dengan host persis
 * `mindmapper-with-auth-r5ts.vercel.app` ke host produksi saat ini.
 * Path, query, dan hash dipertahankan. URL lain dikembalikan tanpa diubah.
 * Tidak menulis ke Firestore.
 * @param {unknown} url
 * @returns {unknown}
 */
export function normalizeMindmapperUrl(url) {
  if (typeof url !== 'string' || !url) return url;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return url;
    if (parsed.hostname.toLowerCase() !== MINDMAPPER_LEGACY_HOST) return url;
    parsed.hostname = MINDMAPPER_CURRENT_HOST;
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Menerima hanya URL https pada domain Mindmapper yang diharapkan.
 * @param {string} rawUrl
 * @returns {string}
 */
export function getSafeMindmapperItemUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value || value.length > LIMITS.maxUrlLength) return '';
  if (!/^https:\/\//i.test(value)) return '';

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return '';
    if (parsed.username || parsed.password) return '';
    const host = parsed.hostname.toLowerCase();
    if (!collectAllowedItemHosts().has(host)) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function normalizeCatalogItem(rawItem) {
  if (!rawItem || typeof rawItem !== 'object') return null;

  const id = String(rawItem.id || '')
    .trim()
    .slice(0, MAX_ID_LENGTH);
  const title = sanitizeTitle(rawItem.title);
  const url = normalizeMindmapperUrl(getSafeMindmapperItemUrl(rawItem.url));
  if (!id || !title || !url) return null;

  const updatedAt = String(rawItem.updatedAt || '').trim().slice(0, 40);
  return { id, title, url, updatedAt };
}

/**
 * Memeriksa bentuk katalog dan menyaring item yang aman.
 * @param {unknown} payload
 * @returns {{ ok: true, items: Array<{id: string, title: string, url: string, updatedAt: string}>, generatedAt: string } | { ok: false }}
 */
export function validateMindmapperCatalogPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false };
  }
  if (Number(payload.version) !== 1) return { ok: false };
  if (String(payload.source || '') !== 'mindmapper') return { ok: false };
  if (!Array.isArray(payload.items)) return { ok: false };

  const items = [];
  const seenIds = new Set();
  const seenUrls = new Set();

  for (const rawItem of payload.items) {
    if (items.length >= MAX_CATALOG_ITEMS) break;
    const item = normalizeCatalogItem(rawItem);
    if (!item) continue;
    if (seenIds.has(item.id) || seenUrls.has(item.url)) continue;
    seenIds.add(item.id);
    seenUrls.add(item.url);
    items.push(item);
  }

  return {
    ok: true,
    items,
    generatedAt: String(payload.generatedAt || '').trim().slice(0, 40),
  };
}

function cacheStorageKey(catalogUrl) {
  return `${CACHE_KEY_PREFIX}${catalogUrl}`;
}

function clearLegacyCacheKeys() {
  try {
    LEGACY_CACHE_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

function readStoredCache(catalogUrl) {
  clearLegacyCacheKeys();
  try {
    const raw = localStorage.getItem(cacheStorageKey(catalogUrl));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (String(parsed.catalogUrl || '') !== catalogUrl) return null;
    const fetchedAt = Number(parsed.fetchedAt);
    if (!Number.isFinite(fetchedAt) || nowMs() - fetchedAt > CACHE_TTL_MS) return null;
    const checked = validateMindmapperCatalogPayload(parsed.payload);
    if (!checked.ok || !checked.items.length) return null;
    return {
      catalogUrl,
      fetchedAt,
      items: checked.items,
      generatedAt: checked.generatedAt,
    };
  } catch {
    return null;
  }
}

function writeStoredCache(entry) {
  if (!Array.isArray(entry?.items) || entry.items.length === 0) return;
  try {
    localStorage.setItem(
      cacheStorageKey(entry.catalogUrl),
      JSON.stringify({
        catalogUrl: entry.catalogUrl,
        fetchedAt: entry.fetchedAt,
        payload: {
          version: 1,
          source: 'mindmapper',
          generatedAt: entry.generatedAt,
          items: entry.items,
        },
      })
    );
  } catch {
    // localStorage penuh atau diblokir: katalog tetap bisa dipakai dari memori sesi
  }
}

function readFreshCache(catalogUrl) {
  if (
    memoryCache &&
    memoryCache.catalogUrl === catalogUrl &&
    nowMs() - memoryCache.fetchedAt <= CACHE_TTL_MS &&
    Array.isArray(memoryCache.items) &&
    memoryCache.items.length > 0
  ) {
    return memoryCache;
  }
  const stored = readStoredCache(catalogUrl);
  if (stored) {
    memoryCache = stored;
    return stored;
  }
  return null;
}

async function fetchCatalogJson(requestUrl) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(requestUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false };

    const text = await response.text();
    if (!text || text.length > MAX_RESPONSE_CHARS) return { ok: false };

    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      return { ok: false };
    }

    const checked = validateMindmapperCatalogPayload(payload);
    if (!checked.ok) return { ok: false };
    return { ok: true, items: checked.items, generatedAt: checked.generatedAt };
  } catch {
    return { ok: false };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Mengambil katalog Mindmapper. Cache dipakai jika masih segar.
 * Tidak melempar error ke pemanggil.
 * @returns {Promise<{ ok: boolean, items: Array, fromCache: boolean }>}
 */
export async function loadMindmapperCatalog() {
  const catalogUrl = resolveCatalogRequestUrl(getMindmapperCatalogUrl());
  if (!catalogUrl) {
    return { ok: false, items: [], fromCache: false };
  }

  const cached = readFreshCache(catalogUrl);
  if (cached?.items?.length) {
    return { ok: true, items: cached.items, fromCache: true };
  }

  const fetched = await fetchCatalogJson(catalogUrl);
  if (!fetched.ok) {
    return { ok: false, items: [], fromCache: false };
  }

  const entry = {
    catalogUrl,
    fetchedAt: nowMs(),
    items: fetched.items,
    generatedAt: fetched.generatedAt,
  };
  if (entry.items.length) {
    memoryCache = entry;
    writeStoredCache(entry);
  }
  return { ok: true, items: entry.items, fromCache: false };
}

/**
 * Memotong judul katalog agar sesuai batas kolom tautan 3D.
 * @param {string} title
 * @param {number} maxLength
 * @returns {string}
 */
export function clipMindmapperTitle(title, maxLength = LIMITS.maxTitleLength) {
  const limit = Number.isFinite(maxLength) && maxLength > 0 ? maxLength : LIMITS.maxTitleLength;
  return sanitizeTitle(title).slice(0, limit);
}
