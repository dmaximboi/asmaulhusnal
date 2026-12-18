const { wrap } = require('./_http.cjs');

module.exports = async function health(req, res) {
  const mod = await import('./_health.mjs');
  return wrap(mod.handler)(req, res);
};
