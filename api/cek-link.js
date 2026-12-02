/**
 * Placeholder: Vercel Serverless Function untuk validasi keamanan URL eksternal
 * sebelum tautan disimpan ke rak/gerbang rumah.
 *
 * Endpoint target: /api/cek-link
 */

export default function handler(req, res) {
  return res.status(501).json({
    ok: false,
    message: 'Endpoint /api/cek-link belum diimplementasikan (tahap kerangka awal).',
  });
}
