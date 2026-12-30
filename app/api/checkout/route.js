import { admin, prod } from '@/lib/server';

const fail = (error, status = 400) => Response.json({ error }, { status });

export async function POST(req) {
  if (!process.env.MIDTRANS_SERVER_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) return fail('Pembayaran belum dikonfigurasi', 503);
  const db = admin();
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  const { data: auth } = await db.auth.getUser(token);
  if (!auth?.user) return fail('Silakan masuk dulu', 401);

  const body = await req.json().catch(() => null);
  const items = body?.items;
  if (!Array.isArray(items) || !items.length || items.length > 30 ||
      !items.every((i) => Number.isInteger(i?.id) && Number.isInteger(i?.qty) && i.qty > 0 && i.qty <= 100))
    return fail('Keranjang tidak valid');

  // Harga, stok, dan diskon dihitung di database, bukan dari browser
  const { data: order, error } = await db.rpc('create_order', {
    p_user: auth.user.id, p_items: items, p_voucher: String(body.voucher || ''), p_note: String(body.note || ''),
  });
  if (error) return fail(error.code === 'P0001' ? error.message : 'Gagal membuat pesanan');

  const host = prod() ? 'app.midtrans.com' : 'app.sandbox.midtrans.com';
  const res = await fetch(`https://${host}/snap/v1/transactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', Accept: 'application/json',
      Authorization: 'Basic ' + Buffer.from(process.env.MIDTRANS_SERVER_KEY + ':').toString('base64'),
    },
    body: JSON.stringify({
      transaction_details: { order_id: order.number, gross_amount: order.total },
      customer_details: { email: auth.user.email },
      expiry: { unit: 'minutes', duration: 60 },
      page_expiry: { unit: 'minutes', duration: 60 },
      callbacks: { finish: `${process.env.NEXT_PUBLIC_SITE_URL}/pesanan/${order.id}` },
    }),
  }).catch(() => null);
  const pay = res?.ok ? await res.json() : null;
  if (!pay?.redirect_url) {
    await db.from('orders').update({ status: 'dibatalkan' }).eq('id', order.id);
    return fail('Gagal membuat tagihan, coba lagi', 502);
  }
  await db.from('orders').update({ payment_url: pay.redirect_url }).eq('id', order.id);
  return Response.json({ id: order.id, number: order.number });
}
