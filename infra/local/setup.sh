#!/usr/bin/env bash
# Deja Orka corriendo con DynamoDB Local y sube la rama del velero como borrador de PR.
#
#   bash infra/local/setup.sh
#
# Pasos: dependencias del backend → DynamoDB en Docker → tabla → migración de tus JSON →
# DATA_SOURCE=dynamo en backend/.env → push de ui/velero-y-contraste y PR en borrador.
# Se puede correr varias veces.
set -euo pipefail
cd "$(dirname "$0")/../.."
say() { printf '\n== %s\n' "$*"; }

say "1. Dependencias del backend"
npm install --prefix backend --no-audit --no-fund

say "2. DynamoDB Local (Rancher/Docker)"
docker compose up -d
printf 'Esperando a DynamoDB'
for _ in $(seq 1 30); do
  if curl -s -o /dev/null http://localhost:8000; then echo ' listo.'; break; fi
  printf '.'; sleep 1
done

say "3. Tabla"
npm run --silent db:init

say "4. Migración de backend/data a DynamoDB (usuario local)"
npm run --silent db:migrate -- --replace

say "5. Usar DynamoDB en la API"
if grep -q '^DATA_SOURCE=' backend/.env; then
  sed -i '' 's/^DATA_SOURCE=.*/DATA_SOURCE=dynamo/' backend/.env
else
  printf '\nDATA_SOURCE=dynamo\nDYNAMO_ENDPOINT=http://localhost:8000\nDYNAMO_TABLE=orka\nAWS_REGION=us-east-1\n' >> backend/.env
fi
grep '^DATA_SOURCE=' backend/.env

say "6. Rama del velero en GitHub (borrador de PR)"
if git push -u origin ui/velero-y-contraste; then
  if command -v gh >/dev/null 2>&1; then
    gh pr view ui/velero-y-contraste >/dev/null 2>&1 \
      && echo "El PR ya existe: $(gh pr view ui/velero-y-contraste --json url -q .url)" \
      || gh pr create --draft --base main --head ui/velero-y-contraste --fill
  else
    echo "No tienes 'gh'. Abre el PR en borrador desde el enlace que mostró git push (o instala con: brew install gh && gh auth login)."
  fi
else
  echo "No pude subir la rama (¿sesión de GitHub?). Sigue con lo demás y súbela luego."
fi
git push -u origin multiusuario || true

say "Listo"
echo "Reinicia la app: Ctrl+C en la terminal de 'npm run dev' y vuelve a correr npm run dev."
echo "Ver la tabla: http://localhost:8001"
