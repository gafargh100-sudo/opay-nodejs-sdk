'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const OPay = require('../src/OPay');
const transfers = require('../src/apis/transfers');
const { getClientBody } = require('../src/lib/utils');

const walletParams = () => ({
  amount: '2500',
  reason: 'SDK test',
  reference: 'wallet-test-001',
  receiver: {
    type: 'USER',
    phoneNumber: '+2348000000000',
    name: 'Test Receiver',
  },
});

test('wallet transfer sends a sorted JSON string and matching HMAC signature', async () => {
  const privateKey = 'test-private-key';
  const opay = new OPay('test-public-key', privateKey, 'test-merchant', 'production');
  let captured;

  opay.httpClient = {
    post: (path, options) => {
      captured = { path, options };
      return captured;
    },
  };

  await opay.transferToUserWallet(walletParams());

  assert.equal(captured.path, 'transfer/toWallet');
  assert.equal(typeof captured.options.body, 'string');

  const payload = JSON.parse(captured.options.body);
  assert.deepEqual(Object.keys(payload), ['amount', 'country', 'currency', 'reason', 'receiver', 'reference']);
  assert.deepEqual(Object.keys(payload.receiver), ['name', 'phoneNumber', 'type']);
  assert.equal(payload.amount, '2500');
  assert.equal(payload.country, 'NG');
  assert.equal(payload.currency, 'NGN');

  const expectedSignature = crypto
    .createHmac('sha512', privateKey)
    .update(JSON.stringify(payload))
    .digest('hex');
  assert.equal(captured.options.headers.Authorization, `Bearer ${expectedSignature}`);
});

test('wallet transfer rejects an invalid nested receiver field before making a request', () => {
  const opay = new OPay('test-public-key', 'test-private-key', 'test-merchant', 'production');
  let called = false;
  opay.httpClient = {
    post: () => {
      called = true;
      return {};
    },
  };

  const params = walletParams();
  params.receiver.phoneNumber = 2348000000000;

  assert.throws(
    () => opay.transferToUserWallet(params),
    /receiver\.phoneNumber.*not of type String/
  );
  assert.equal(called, false);
});

test('request body validation reports missing nested required fields cleanly', () => {
  const params = walletParams();
  delete params.receiver.name;

  assert.throws(
    () => getClientBody(transfers.transferToUserWallet, params),
    /receiver\.name is required/
  );
});
