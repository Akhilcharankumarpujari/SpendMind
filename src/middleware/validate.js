function formatZodIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = formatZodIssues(result.error);
      return res.status(400).json({
        error: details[0]?.message || 'Validation failed',
        details,
      });
    }
    res.locals.body = result.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query ?? {});
    if (!result.success) {
      const details = formatZodIssues(result.error);
      return res.status(400).json({
        error: details[0]?.message || 'Invalid query parameters',
        details,
      });
    }
    res.locals.query = result.data;
    return next();
  };
}

export function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params ?? {});
    if (!result.success) {
      const details = formatZodIssues(result.error);
      return res.status(400).json({
        error: details[0]?.message || 'Invalid route parameter',
        details,
      });
    }
    res.locals.params = result.data;
    return next();
  };
}
