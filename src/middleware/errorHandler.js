export function errorHandler(err, req, res, _next) {
  // Handle malformed JSON request bodies
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON request body' });
  }

  // Map MySQL error codes cleanly
  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'A duplicate record already exists' });
  }

  if (err?.code === 'ER_ROW_IS_REFERENCED_2' || err?.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({ error: 'Cannot delete record because it is referenced by existing data' });
  }

  if (err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({ error: 'Referenced record does not exist' });
  }

  if (err?.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({ error: 'Value violates database constraint' });
  }

  const rawStatus = Number(err?.statusCode || err?.status || 500);
  const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
  const isProduction = process.env.NODE_ENV === 'production';

  if (status >= 500) {
    console.error('[API Error]', isProduction ? err?.message : err);
  }

  const message =
    status >= 500 && isProduction
      ? 'Internal server error'
      : err?.message || 'Internal server error';

  const payload = { error: message };
  if (!isProduction && status >= 500 && err?.stack) {
    payload.stack = err.stack;
  }

  return res.status(status).json(payload);
}
