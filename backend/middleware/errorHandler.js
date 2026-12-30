export function notFoundApiHandler(req, res) {
  return res.status(404).json({
    ok: false,
    error: `API route not found: ${req.method} ${req.originalUrl}`,
  })
}

export function errorHandler(err, _req, res, _next) {
  console.error(err)
  const status = err.statusCode || (err.message === 'Origin not allowed by CORS' ? 403 : 500)
  return res.status(status).json({
    ok: false,
    error: status === 403 ? err.message : 'Something broke on the server.',
  })
}
