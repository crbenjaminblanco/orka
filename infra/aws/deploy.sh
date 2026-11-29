#!/usr/bin/env bash
# Sube Orka a AWS a costo cero. Se puede correr varias veces (actualiza lo que ya existe).
#
#   AWS_PROFILE=default bash infra/aws/deploy.sh
#
# Antes, una sola vez: bash infra/aws/guardrails.sh tu@correo.com   (freno si algo empieza a cobrar)
#
# Pasos:
#   1. Pila de CloudFormation `orka` (infra/aws/orka.yaml): tabla, Cognito, Lambda con Function URL.
#      Sin S3: la plantilla va directo (pesa menos de 51 KB) y el código se sube directo a la Lambda.
#   2. Clave de Gemini en Parameter Store (SecureString estándar, gratis), tomada de backend/.env.
#   3. Empaqueta el backend (sin backend/data ni .env) y lo sube a la Lambda.
#   4. Muestra las URL y lo que va en ui/.env.
set -euo pipefail
cd "$(dirname "$0")/../.."
export AWS_PAGER=""
REGION="${AWS_REGION:-us-east-1}"
STACK="orka"
PARAM="/orka/gemini-api-key"
say() { printf '\n== %s\n' "$*"; }

say "Cuenta"
aws sts get-caller-identity --query '[Account,Arn]' --output text

say "1. Infraestructura (CloudFormation)"
aws cloudformation deploy --region "$REGION" --stack-name "$STACK" \
  --template-file infra/aws/orka.yaml --capabilities CAPABILITY_NAMED_IAM --no-fail-on-empty-changeset

say "2. Clave de Gemini"
KEY="$(sed -n 's/^GEMINI_API_KEY=//p' backend/.env 2>/dev/null | tr -d '\r' || true)"
if [[ -n "$KEY" ]]; then
  aws ssm put-parameter --region "$REGION" --name "$PARAM" --type SecureString --tier Standard \
    --value "$KEY" --overwrite >/dev/null
  echo "Guardada en $PARAM."
else
  echo "Sin GEMINI_API_KEY en backend/.env: el chat de Orka IA queda apagado."
fi

say "3. Código de la API"
bash infra/aws/package.sh
ZIP="infra/aws/.build/orka-api.zip"
aws lambda update-function-code --region "$REGION" --function-name orka-api \
  --zip-file "fileb://$ZIP" --query 'CodeSize' --output text
aws lambda wait function-updated --region "$REGION" --function-name orka-api

say "4. Listo"
out() { aws cloudformation describe-stacks --region "$REGION" --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
API="$(out ApiUrl)"
echo "API:      $API"
curl -s "${API%/}/health" && echo
cat <<ENV

Pon esto en ui/.env (y en los secretos de GitHub para Pages):
EXPO_PUBLIC_API_URL=${API%/}
EXPO_PUBLIC_COGNITO_DOMAIN=$(out AuthDomain)
EXPO_PUBLIC_COGNITO_CLIENT_ID=$(out ClientId)

Tu cuenta con tus datos actuales (una vez):
  AWS_PROFILE=\${AWS_PROFILE:-orka} bash infra/aws/create-owner.sh tu@correo.com
ENV
