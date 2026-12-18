function toEvent(req) {
  const headers = Object.assign({}, req.headers || {});
  const ip = headers['x-real-ip'] || headers['x-vercel-forwarded-for'];
  if (ip) headers['x-asma-client-ip'] = String(ip).split(',')[0].trim();
  const host = headers.host || headers.Host || '';
  let query = {};
  let pathname = req.url || '/';
  try {
    const url = new URL(req.url || '/', 'https://' + (host || 'localhost'));
    pathname = url.pathname;
    query = Object.fromEntries(url.searchParams.entries());
  } catch (_) {}
  let body = req.body;
  if (body && typeof body !== 'string') {
    try { body = JSON.stringify(body); } catch (_) { body = ''; }
  }
  return {
    httpMethod: String(req.method || 'GET').toUpperCase(),
    path: pathname,
    rawUrl: req.url,
    headers: headers,
    queryStringParameters: query,
    body: body || '',
    isBase64Encoded: false
  };
}

function send(res, result) {
  const out = result || { statusCode: 500, body: '' };
  const headers = out.headers || {};
  Object.keys(headers).forEach(name => {
    res.setHeader(name, headers[name]);
  });
  res.statusCode = out.statusCode || 500;
  if (out.isBase64Encoded) {
    res.end(Buffer.from(out.body || '', 'base64'));
    return;
  }
  res.end(out.body || '');
}

function wrap(handler) {
  return async function route(req, res) {
    const result = await handler(toEvent(req));
    send(res, result);
  };
}

function attach(handler) {
  const route = wrap(handler);
  route.handler = handler;
  return route;
}

module.exports = { toEvent, send, wrap, attach };
