const { wrap } = require('./_http.cjs');

module.exports = async function appReport(req, res) {
  const mod = await import('./_app-report.mjs');
  return wrap(mod.handler)(req, res);
};
