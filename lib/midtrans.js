import crypto from 'node:crypto';

export function validSignature(n, serverKey) {
  if (!serverKey || typeof n?.signature_key !== 'string') return false;
  const expected = crypto.createHash('sha512').update(`${n.order_id}${n.status_code}${n.gross_amount}${serverKey}`).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(n.signature_key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function mapStatus(n) {
  const s = n.transaction_status;
  if (s === 'settlement' || (s === 'capture' && n.fraud_status === 'accept')) return 'paid';
  if (s === 'expire' || s === 'cancel') return 'failed';
  if (s === 'refund') return 'refund';
  return s; // pending, deny, challenge: hanya dicatat
}
