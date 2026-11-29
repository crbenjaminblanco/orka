#!/usr/bin/env bash
# Empaqueta el backend para Lambda en infra/aws/.build/orka-api.zip.
# Solo código y dependencias de producción: nunca backend/data (tus finanzas) ni backend/.env.
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="infra/aws/.build"
rm -rf "$OUT" && mkdir -p "$OUT/api"
cp -R backend/src "$OUT/api/src"
cp backend/package.json backend/package-lock.json "$OUT/api/"
( cd "$OUT/api" && npm ci --omit=dev --no-audit --no-fund --ignore-scripts >/dev/null )
( cd "$OUT/api" && zip -qr ../orka-api.zip . -x '*.map' -x '*/test/*' -x '*.md' )
echo "Paquete: $OUT/orka-api.zip ($(du -h "$OUT/orka-api.zip" | cut -f1))"
