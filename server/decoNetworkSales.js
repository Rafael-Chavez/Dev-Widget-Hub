const { createHmac } = require('node:crypto');

const DAY = 86400000;
const PAGE_SIZE = 100;
const MAX_PAGES = 3;
const MAX_ALERTS = 20;
const ACTIVE_ORDER_STATUSES = new Set([1, 2, 3, 8, 9, 10]);
const STORE_KEY = /^[a-z0-9][a-z0-9-]{0,62}$/;
const API_HOST = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.secure-decoration\.com$/;

function readStore(env, key) {
  if (typeof key !== 'string' || !STORE_KEY.test(key)) return null;
  const stores = JSON.parse(env.DECONETWORK_SALES_STORES || '{}');
  if (!stores || !Object.prototype.hasOwnProperty.call(stores, key)) return null;
  const store = stores[key];
  const secret = env.DECONETWORK_SALES_ID_SECRET;
  if (!store || typeof store.apiHost !== 'string' || !API_HOST.test(store.apiHost) ||
      !Number.isSafeInteger(store.storeId) || store.storeId < 1 ||
      typeof store.username !== 'string' || !store.username.trim() ||
      typeof store.password !== 'string' || !store.password ||
      typeof secret !== 'string' || secret.length < 32) {
    throw new Error('Invalid DecoNetwork sales configuration');
  }
  return { ...store, key, secret };
}

function dateOrdered(value) {
  if (typeof value !== 'string') return NaN;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(value)) return Date.parse(value + 'Z');
  return /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? Date.parse(value) : NaN;
}

function publicProduct(lines, products) {
  if (!Array.isArray(lines) || !products || typeof products !== 'object') return 'Online order';
  for (const line of lines) {
    if (line?.item_type !== 0 || !Number.isSafeInteger(line.product_id)) continue;
    const name = products[line.product_id];
    if (typeof name === 'string' && name.trim()) return name.trim().slice(0, 120);
  }
  return 'Online order';
}

function toAlert(order, store, now) {
  if (!order || order.store?.id !== store.storeId || order.order_type !== 0 || order.source_type !== 0 ||
      order.payment_status !== 5 || order.outstanding_balance !== 0 ||
      !ACTIVE_ORDER_STATUSES.has(order.order_status) ||
      typeof order.order_id !== 'string' || !order.order_id.trim()) return null;
  const refunded = (entry) => Number(entry?.refunded_amount) > 0;
  if ([order.refunds, order.payments].some((list) => Array.isArray(list) && list.some(refunded))) return null;

  const ordered = dateOrdered(order.date_ordered);
  if (!Number.isFinite(ordered) || ordered > now || ordered < now - 7 * DAY) return null;
  const day = Math.floor(ordered / DAY) * DAY;
  if (day < now - 7 * DAY) return null;

  // Do not publish invoice IDs, timestamps finer than a day, or order-provided product text.
  const id = createHmac('sha256', store.secret)
    .update(JSON.stringify([store.key, store.storeId, order.order_id]))
    .digest('hex');
  return {
    ordered,
    publicSale: { id, product: publicProduct(order.order_lines, store.products), purchasedAt: new Date(day).toISOString() },
  };
}

async function fetchSales(store, { request = fetch, now = Date.now() } = {}) {
  const url = new URL('https://' + store.apiHost + '/api/json/manage_orders/find');
  url.search = new URLSearchParams({
    username: store.username,
    password: store.password,
    field: '1',
    condition: '6',
    date1: new Date(now - 7 * DAY).toISOString().slice(0, 19),
    sortby: '1',
    limit: String(PAGE_SIZE),
    skip_login_token: '1',
  });
  const sales = new Map();
  const signal = AbortSignal.timeout(7500);
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const offset = page * PAGE_SIZE;
    url.searchParams.set('offset', String(offset));
    const response = await request(url, { redirect: 'error', signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('DecoNetwork order lookup unavailable');
    const result = await response.json();
    if (result?.response_status?.code !== 10001 || !Array.isArray(result.orders)) {
      throw new Error('DecoNetwork order lookup unavailable');
    }
    for (const order of result.orders.slice(0, PAGE_SIZE)) {
      const alert = toAlert(order, store, now);
      if (alert) sales.set(alert.publicSale.id, alert);
    }
    if (result.orders.length < PAGE_SIZE || offset + result.orders.length >= result.total) break;
  }
  return [...sales.values()].sort((a, b) => b.ordered - a.ordered)
    .slice(0, MAX_ALERTS).map(({ publicSale }) => publicSale);
}

module.exports = { fetchSales, readStore };
