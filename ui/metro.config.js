// Metro (servidor de Expo) con un proxy hacia la API local.
// En web la app pide /api/... a su mismo origen (localhost:8081) y Metro lo reenvía a localhost:3001.
// Así no hay llamadas entre puertos: funciona en cualquier navegador sin depender de CORS.
const http = require('node:http');
const { getDefaultConfig } = require('expo/metro-config');

const API_PORT = Number(process.env.ORKA_API_PORT ?? 3001);
const PROXIED = ['/api/', '/health'];

const config = getDefaultConfig(__dirname);

// Se guarda la versión original antes de reemplazarla, para no llamarse a sí misma.
const originalEnhance = config.server?.enhanceMiddleware;

config.server = {
  ...config.server,
  enhanceMiddleware: (middleware, server) => {
    const base = originalEnhance ? originalEnhance(middleware, server) : middleware;
    return (req, res, next) => {
      if (!PROXIED.some((prefix) => req.url?.startsWith(prefix))) return base(req, res, next);
      const upstream = http.request(
        { host: '127.0.0.1', port: API_PORT, path: req.url, method: req.method, headers: { ...req.headers, host: `localhost:${API_PORT}` } },
        (apiRes) => {
          res.writeHead(apiRes.statusCode ?? 502, apiRes.headers);
          apiRes.pipe(res);
        },
      );
      upstream.on('error', () => {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'La API no responde en el puerto ' + API_PORT + '. ¿Está corriendo el backend?' }));
      });
      req.pipe(upstream);
    };
  },
};

module.exports = config;
