const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

const { generatePrivateKey, getClientBody, sortObjectAlphabetically } = require('../src/lib/utils');
const OPay = require('../src/OPay');

test('generatePrivateKey creates the expected HMAC-SHA512 signature', () => {
  const key = 'test-private-key';
  const payload = { amount: '100', reference: 'ref-1' };
  const expected = crypto.createHmac('sha512', key)
    .update(JSON.stringify(payload))
    .digest('hex');
  assert.equal(generatePrivateKey(key, payload), expected);
});

test('sortObjectAlphabetically returns stable top-level key order', () => {
  assert.deepEqual(sortObjectAlphabetically({ z: 1, a: 2, m: 3 }), { a: 2, m: 3, z: 1 });
});

test('getClientBody serializes required nested transfer fields', () => {
  const config = {
    body: {
      amount$: String,
      receiver$: Object,
      'receiver.name$': String,
      reference$: String,
    },
  };
  const result = JSON.parse(getClientBody(config, {
    amount: '250.00',
    receiver: { name: 'Test Recipient' },
    reference: 'order-123',
  }));
  assert.equal(result.amount, '250.00');
  assert.equal(result.receiver.name, 'Test Recipient');
  assert.equal(result.reference, 'order-123');
});

test('getClientBody rejects missing required fields', () => {
  const config = { body: { amount$: String, reference$: String } };
  assert.throws(() => getClientBody(config, { amount: '100' }));
});

test('sandbox mode refuses unencrypted or missing sandbox endpoints', () => {
  const previous = process.env.OPAY_SANDBOX_BASE_URL;
  delete process.env.OPAY_SANDBOX_BASE_URL;
  assert.throws(() => new OPay('public', 'private', 'merchant', 'development'), /valid HTTPS endpoint/);
  process.env.OPAY_SANDBOX_BASE_URL = 'http://sandbox.invalid/api/v3/';
  assert.throws(() => new OPay('public', 'private', 'merchant', 'sandbox'), /valid HTTPS endpoint/);
  process.env.OPAY_SANDBOX_BASE_URL = 'https://sandbox.example.test/api/v3/';
  const sandbox = new OPay('public', 'private', 'merchant', 'sandbox');
  assert.equal(sandbox.httpClient.defaults.options.prefixUrl, 'https://sandbox.example.test/api/v3/');
  if (previous === undefined) delete process.env.OPAY_SANDBOX_BASE_URL;
  else process.env.OPAY_SANDBOX_BASE_URL = previous;
});

test('production mode uses the HTTPS production endpoint', () => {
  const client = new OPay('public', 'private', 'merchant', 'production');
  assert.equal(client.httpClient.defaults.options.prefixUrl, 'https://cashierapi.opayweb.com/api/v3/');
});
