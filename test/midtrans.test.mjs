import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { validSignature, mapStatus } from '../lib/midtrans.js';

const n = { order_id: 'BLK-1', status_code: '200', gross_amount: '10000.00' };
n.signature_key = crypto.createHash('sha512').update('BLK-120010000.00kunci').digest('hex');

test('tanda tangan webhook', () => {
  assert.ok(validSignature(n, 'kunci'));
  assert.ok(!validSignature({ ...n, gross_amount: '1.00' }, 'kunci'));
  assert.ok(!validSignature(n, ''));
  assert.ok(!validSignature(null, 'kunci'));
});
test('pemetaan status', () => {
  assert.equal(mapStatus({ transaction_status: 'settlement' }), 'paid');
  assert.equal(mapStatus({ transaction_status: 'capture', fraud_status: 'challenge' }), 'capture');
  assert.equal(mapStatus({ transaction_status: 'expire' }), 'failed');
});
