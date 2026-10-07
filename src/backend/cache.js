const NodeCache = require('node-cache');

// Standard TTL of 10 minutes (600 seconds), check period of 2 minutes
const appCache = new NodeCache({ stdTTL: 600, checkperiod: 120 });

module.exports = {
  get: (key) => appCache.get(key),
  set: (key, val, ttl) => appCache.set(key, val, ttl),
  del: (key) => appCache.del(key),
  flush: () => appCache.flushAll(),
  instance: appCache
};
