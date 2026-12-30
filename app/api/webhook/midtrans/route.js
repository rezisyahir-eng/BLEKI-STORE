import { admin } from '@/lib/server';
import { validSignature, mapStatus } from '@/lib/midtrans';

export async function POST(req) {
  const n = await req.json().catch(() => null);
  if (!validSignature(n, process.env.MIDTRANS_SERVER_KEY)) return new Response('Tanda tangan tidak valid', { status: 403 });
  const { error } = await admin().rpc('apply_payment', {
    p_number: n.order_id, p_status: mapStatus(n), p_method: n.payment_type || '', p_amount: Math.round(Number(n.gross_amount)),
  });
  // status 500 membuat Midtrans mengirim ulang
  if (error) return new Response('Gagal', { status: 500 });
  return new Response('OK');
}
