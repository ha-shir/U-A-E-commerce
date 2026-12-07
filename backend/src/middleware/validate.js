export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.parse(req[source]);
    req[source] = parsed;
    next();
  };
}

function stripDollarKeys(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(stripDollarKeys);
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('$') || k.includes('.')) continue;
    clean[k] = stripDollarKeys(v);
  }
  return clean;
}

export function sanitizeNoSql(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDollarKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripDollarKeys(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = stripDollarKeys(req.params);
  }
  next();
}
