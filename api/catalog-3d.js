/**
 * Vercel Serverless Function — Katalog publik Rumah Memori 3D (`GET /api/catalog-3d`).
 *
 * Mengembalikan JSON read-only untuk pemilih tautan Mindmapper:
 * `{ version, source, generatedAt, items: [{ id, title, url, kind, updatedAt? }] }`
 *
 * - Tempat tetap disusun dari konfigurasi lokal (0 pembacaan Firebase).
 * - Rumah publik (`isPublic == true`) dibaca lewat Firestore REST tanpa login.
 * - Hanya nama rumah, slug, jenis, dan waktu pembaruan. Tanpa pemilik, email, atau isi kamar.
 * - Jika pembacaan rumah gagal, tempat tetap tetap dikirim.
 */

import { CATALOG_3D_FIXED_PLACES } from '../src/config/catalog-3d-places.js';

const DEFAULT_BASE_URL = 'https://rumah-memori-3d.vercel.app';
const DEFAULT_HOUSE_LIMIT = 100;
const MAX_HOUSE_LIMIT = 100;
const MAX_HOUSE_TITLE_LENGTH = 60;
const HOUSE_SLUG_PATTERN = /^[a-z0-9-]{3,40}$/;
const FIRESTORE_TIMEOUT_MS = 5000;
const SUCCESS_CACHE_CONTROL =
  'public, s-maxage=21600, stale-while-revalidate=86400';
const FALLBACK_CACHE_CONTROL =
  'public, s-maxage=60, stale-while-revalidate=300';

function readEnv(name) {
  return String(process.env[name] || '').trim();
}

function resolveBaseUrl() {
  const raw = readEnv('CATALOG_3D_BASE_URL') || DEFAULT_BASE_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return DEFAULT_BASE_URL;
    if (parsed.username || parsed.password) return DEFAULT_BASE_URL;
    return parsed.origin;
  } catch {
    return DEFAULT_BASE_URL;
  }
}

function resolveHouseLimit() {
  const raw = Number.parseInt(readEnv('CATALOG_3D_HOUSE_LIMIT'), 10);
  if (!Number.isFinite(raw) || raw < 1) return DEFAULT_HOUSE_LIMIT;
  return Math.min(raw, MAX_HOUSE_LIMIT);
}

function resolveFirebaseConfig() {
  // Kunci web Firebase sudah publik di bundel klien. Fallback ini hanya dipakai
  // jika env Vercel/lokal belum terpasang, supaya katalog rumah publik tetap bisa dibaca.
  return {
    projectId:
      readEnv('FIREBASE_PROJECT_ID') ||
      readEnv('VITE_FIREBASE_PROJECT_ID') ||
      'the-mother-earth-project',
    apiKey:
      readEnv('FIREBASE_API_KEY') ||
      readEnv('VITE_FIREBASE_API_KEY') ||
      'AIzaSyBZFqYz4WTwI5q6woU1052hboLWfzbGQ3c',
  };
}

function sanitizeTitle(rawTitle, fallback) {
  const cleaned = String(rawTitle || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_HOUSE_TITLE_LENGTH);
  return cleaned || fallback;
}

function sanitizeSlug(raw) {
  const slug = String(raw || '')
    .trim()
    .toLowerCase();
  return HOUSE_SLUG_PATTERN.test(slug) ? slug : '';
}

function readStringField(fields, key) {
  const value = fields?.[key]?.stringValue;
  return typeof value === 'string' ? value : '';
}

function readBoolField(fields, key) {
  return fields?.[key]?.booleanValue === true;
}

function readTimestampField(fields, key) {
  const value = fields?.[key]?.timestampValue;
  return typeof value === 'string' && value ? value : '';
}

function buildPlaceUrl(baseUrl, query) {
  if (!query) return `${baseUrl}/`;
  return `${baseUrl}/?${query}`;
}

function buildFixedItems(baseUrl) {
  return CATALOG_3D_FIXED_PLACES.map((place) => ({
    id: place.id,
    title: place.title,
    url: buildPlaceUrl(baseUrl, place.query),
    kind: place.kind,
  }));
}

function houseItemFromDocument(document, baseUrl) {
  if (!document || typeof document !== 'object') return null;
  const fields = document.fields && typeof document.fields === 'object' ? document.fields : {};
  if (!readBoolField(fields, 'isPublic')) return null;

  const docId = String(document.name || '')
    .split('/')
    .pop();
  const slug = sanitizeSlug(readStringField(fields, 'slug') || docId);
  if (!slug) return null;

  const title = sanitizeTitle(
    readStringField(fields, 'nama') || readStringField(fields, 'name'),
    `Rumah ${slug}`
  );
  const updatedAt = readTimestampField(fields, 'updatedAt');

  const item = {
    id: slug,
    title,
    url: `${baseUrl}/?rumah=${encodeURIComponent(slug)}`,
    kind: 'rumah',
  };
  if (updatedAt) item.updatedAt = updatedAt;
  return item;
}

async function fetchPublicHouseItems(baseUrl) {
  const { projectId, apiKey } = resolveFirebaseConfig();
  if (!projectId || !apiKey) {
    return { ok: false, items: [], reason: 'firebase-unconfigured' };
  }

  const limit = resolveHouseLimit();
  const endpoint =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents:runQuery?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FIRESTORE_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'rumah_users' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'isPublic' },
              op: 'EQUAL',
              value: { booleanValue: true },
            },
          },
          limit,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { ok: false, items: [], reason: `firestore-http-${response.status}` };
    }

    const rows = await response.json();
    if (!Array.isArray(rows)) {
      return { ok: false, items: [], reason: 'firestore-invalid-payload' };
    }

    const items = [];
    const seen = new Set();
    for (const row of rows) {
      if (items.length >= limit) break;
      const item = houseItemFromDocument(row?.document, baseUrl);
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }

    items.sort((a, b) => {
      const timeA = Date.parse(a.updatedAt || '') || 0;
      const timeB = Date.parse(b.updatedAt || '') || 0;
      if (timeA !== timeB) return timeB - timeA;
      return a.title.localeCompare(b.title, 'id');
    });

    return { ok: true, items, reason: '' };
  } catch (err) {
    return {
      ok: false,
      items: [],
      reason: err?.name === 'AbortError' ? 'firestore-timeout' : 'firestore-error',
    };
  } finally {
    clearTimeout(timer);
  }
}

function applyCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  applyCors(res);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(405).json({
      ok: false,
      error: 'Metode tidak diizinkan. Gunakan GET.',
    });
  }

  const baseUrl = resolveBaseUrl();
  const generatedAt = new Date().toISOString();
  const items = buildFixedItems(baseUrl);
  const houses = await fetchPublicHouseItems(baseUrl);

  if (houses.ok) {
    items.push(...houses.items);
    res.setHeader('Cache-Control', SUCCESS_CACHE_CONTROL);
    res.setHeader('CDN-Cache-Control', SUCCESS_CACHE_CONTROL);
  } else {
    res.setHeader('Cache-Control', FALLBACK_CACHE_CONTROL);
    res.setHeader('CDN-Cache-Control', FALLBACK_CACHE_CONTROL);
  }

  return res.status(200).json({
    version: 1,
    source: 'rumah-memori-3d',
    generatedAt,
    items,
  });
}
