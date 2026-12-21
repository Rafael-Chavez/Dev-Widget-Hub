const assert = require('node:assert/strict');
const test = require('node:test');
const { fetchSales, readStore } = require('./decoNetworkSales');
const handler = require('../api/deconetwork-sales');

const now = Date.parse('2026-12-19T12:00:00Z');
const env = {
  DECONETWORK_SALES_STORES: JSON.stringify({
    'example-shop': {
      apiHost: 'example.secure-decoration.com', storeId: 42,
      username: 'mock-user', password: 'mock-password', products: { 7: 'Studio Tee' },
    },
  }),
  DECONETWORK_SALES_ID_SECRET: 'test-only-LkHrw7JxnzMJnPPp8YnTG3',
};
const store = readStore(env, 'example-shop');

function order(overrides = {}) {
  return {
    order_id: 'PRIVATE-1234', store: { id: 42 }, order_type: 0, source_type: 0,
    payment_status: 5, order_status: 1, outstanding_balance: 0,
    date_ordered: '2026-12-19T10:59:00',
    billing_details: { firstname: 'Private Customer', email: 'private@example.com' },
    shipping_details: { street: 'Private address' }, customer_id: 992,
    order_proof_pdf_url: 'https://example.secure-decoration.com/private/proof?token=PRIVATE',
    order_lines: [{ item_type: 0, product_id: 7, product_name: 'Private custom product', fields: ['Private field'] }],
    ...overrides,
  };
}

function upstream(orders, total = orders.length) {
  return { ok: true, json: async () => ({ response_status: { code: 10001 }, orders, total }) };
}

test('returns only public fields from completed purchases for the configured storefront', async () => {
  let calls = 0;
  const request = async (url, options) => {
    calls++;
    assert.equal(url.origin, 'https://example.secure-decoration.com');
    assert.equal(url.pathname, '/api/json/manage_orders/find');
    assert.equal(url.searchParams.get('username'), 'mock-user');
    assert.equal(url.searchParams.get('password'), 'mock-password');
    assert.equal(url.searchParams.get('skip_login_token'), '1');
    assert.equal(url.searchParams.get('date1'), '2026-12-12T12:00:00');
    assert.equal(options.redirect, 'error');
    return upstream([
      order(), order(), order({ order_id: 'OTHER-ID', order_lines: [{ item_type: 0, product_id: 8, product_name: 'Private' }] }),
      order({ order_id: 'other-store', store: { id: 43 } }),
      order({ order_id: 'quote', order_type: 2 }), order({ order_id: 'business-hub', source_type: 2 }),
      order({ order_id: 'awaiting-payment', payment_status: 3 }),
      order({ order_id: 'outstanding', outstanding_balance: 10 }),
      order({ order_id: 'cancelled', order_status: 4 }), order({ order_id: 'deleted', order_status: 6 }),
      order({ order_id: 'hold', order_status: 7 }),
      order({ order_id: 'refund', refunds: [{ refunded_amount: 2 }] }),
      order({ order_id: 'payment-refund', payments: [{ refunded_amount: 2 }] }),
      order({ order_id: 'old', date_ordered: '2026-12-10T10:59:00' }),
      order({ order_id: 'future', date_ordered: '2026-12-20T10:59:00' }),
    ]);
  };
  const sales = await fetchSales(store, { now, request });
  assert.equal(calls, 1);
  assert.deepEqual(sales.map(({ product }) => product), ['Studio Tee', 'Online order']);
  assert.deepEqual(Object.keys(sales[0]), ['id', 'product', 'purchasedAt']);
  assert.equal(sales[0].purchasedAt, '2026-12-19T00:00:00.000Z');
  assert.match(sales[0].id, /^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(sales).includes('Private'), false);
  assert.equal(JSON.stringify(sales).includes('PRIVATE'), false);
  assert.equal((await fetchSales(store, { now, request }))[0].id, sales[0].id);
  assert.notEqual((await fetchSales({ ...store, key: 'other-alias' }, { now, request }))[0].id, sales[0].id);
});

test('looks past other storefronts on the first API page', async () => {
  const offsets = [];
  const sales = await fetchSales(store, {
    now, request: async (url) => {
      const offset = url.searchParams.get('offset');
      offsets.push(offset);
      return offset === '0'
        ? upstream(Array.from({ length: 100 }, () => order({ store: { id: 111 } })), 101)
        : upstream([order()], 101);
    },
  });
  assert.deepEqual(offsets, ['0', '100']);
  assert.equal(sales.length, 1);
});

test('rejects malformed configuration and upstream errors', async () => {
  assert.equal(readStore(env, ['example-shop']), null);
  assert.equal(readStore(env, 'constructor'), null);
  assert.throws(() => readStore({ ...env, DECONETWORK_SALES_STORES: env.DECONETWORK_SALES_STORES.replace('example.secure-decoration.com', 'example.org') }, 'example-shop'));
  await assert.rejects(fetchSales(store, { now, request: async () => ({
    ok: true, json: async () => ({ response_status: { code: 30001, description: 'private' } }),
  }) }), /lookup unavailable/);
});

test('the HTTP feed isolates stores, caches a sanitized response, and returns generic failures', async (t) => {
  const saved = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  const savedFetch = global.fetch;
  Object.assign(process.env, { ...env, DECONETWORK_SALES_STORES: env.DECONETWORK_SALES_STORES.replace(/example-shop/g, 'api-test') });
  t.after(() => {
    global.fetch = savedFetch;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  let calls = 0;
  global.fetch = async () => {
    calls++;
    return upstream([order({ date_ordered: new Date(Date.now() - 1000).toISOString() })]);
  };
  async function call(method, storeKey) {
    const headers = {};
    const res = {
      setHeader(name, value) { headers[name] = value; },
      status(code) { this.code = code; return this; },
      json(body) { return { code: this.code, body, headers }; },
    };
    return handler({ method, query: { store: storeKey } }, res);
  }
  assert.equal((await call('POST', 'api-test')).code, 405);
  assert.equal((await call('GET', 'other-shop')).code, 404);
  assert.equal(calls, 0);
  const [first, second] = await Promise.all([call('GET', 'api-test'), call('GET', 'api-test')]);
  assert.equal(first.code, 200);
  assert.deepEqual(first, second);
  assert.equal(calls, 1);
  assert.equal(first.headers['Access-Control-Allow-Origin'], '*');
  assert.equal(first.body.sales[0].product, 'Studio Tee');
  assert.deepEqual(Object.keys(first.body.sales[0]), ['id', 'product', 'purchasedAt']);
  process.env.DECONETWORK_SALES_STORES = env.DECONETWORK_SALES_STORES;
  global.fetch = async () => { throw new Error('private request URL containing credentials'); };
  const failure = await call('GET', 'example-shop');
  assert.equal(failure.code, 503);
  assert.deepEqual(failure.body, { error: 'Store connection is temporarily unavailable.' });
  assert.equal(failure.headers['Vercel-CDN-Cache-Control'], undefined);
});
