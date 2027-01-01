// Vercel Edge Function: chỉ trả mã quốc gia từ header của CDN, không đọc IP, không lưu gì.
export const config = { runtime: 'edge' };

export default function handler(request: Request): Response {
  const country = request.headers.get('x-vercel-ip-country') ?? request.headers.get('cf-ipcountry') ?? '';
  return Response.json({ country: /^[A-Z]{2}$/.test(country) ? country : '' }, { headers: { 'cache-control': 'no-store' } });
}
