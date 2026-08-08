export function requireAuth(req, _res, next) {
  req.userId = 'local'
  next()
}
