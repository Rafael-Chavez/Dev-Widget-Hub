const { fetchSales, readStore } = require('../server/decoNetworkSales');

const CACHE_MS = 60000;
const feeds = new Map();

function getFeed(store) {
  const cached = feeds.get(store.key);
  if (cached && cached.expiresAt > Date.now()) return cached.sales;
  const entry = { expiresAt: Infinity, sales: null };
  entry.sales = fetchSales(store).finally(() => {
    entry.expiresAt = Date.now() + CACHE_MS;
  });
  feeds.set(store.key, entry);
  return entry.sales;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const store = readStore(process.env, req.query?.store);
    if (!store) return res.status(404).json({ error: 'Store connection not found.' });
    const sales = await getFeed(store);
    res.setHeader('Vercel-CDN-Cache-Control', 's-maxage=60');
    return res.status(200).json({ sales });
  } catch {
    return res.status(503).json({ error: 'Store connection is temporarily unavailable.' });
  }
};
