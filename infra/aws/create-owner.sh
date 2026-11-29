#!/usr/bin/env bash
# Crea tu cuenta de Cognito y le carga tus datos actuales (backend/data → DynamoDB de AWS).
# Se corre una vez, después de infra/aws/deploy.sh. Si la cuenta ya existe, solo recarga los datos.
#
#   AWS_PROFILE=orka bash infra/aws/create-owner.sh tu@correo.com
#
# Cognito te envía un correo con una contraseña temporal; al entrar por primera vez la cambias.
# Si la olvidas: "Olvidé mi contraseña" en la app (código por correo).
set -euo pipefail
cd "$(dirname "$0")/../.."
export AWS_PAGER=""
EMAIL="${1:-}"
if [[ -z "$EMAIL" ]]; then echo "Uso: bash infra/aws/create-owner.sh tu@correo.com"; exit 1; fi
REGION="${AWS_REGION:-us-east-1}"
POOL=$(aws cloudformation describe-stacks --region "$REGION" --stack-name orka \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text)
say() { printf '\n== %s\n' "$*"; }

say "1. Cuenta de Cognito"
if aws cognito-idp admin-get-user --region "$REGION" --user-pool-id "$POOL" --username "$EMAIL" >/dev/null 2>&1; then
  echo "Ya existe: $EMAIL"
else
  aws cognito-idp admin-create-user --region "$REGION" --user-pool-id "$POOL" --username "$EMAIL" \
    --user-attributes Name=email,Value="$EMAIL" Name=email_verified,Value=true \
    --desired-delivery-mediums EMAIL >/dev/null
  echo "Creada. Revisa tu correo: llega una contraseña temporal de Cognito."
fi
SUB=$(aws cognito-idp admin-get-user --region "$REGION" --user-pool-id "$POOL" --username "$EMAIL" \
  --query "UserAttributes[?Name=='sub'].Value" --output text)
echo "Usuario (sub): $SUB"

say "2. Tus datos"
# --replace: si ya había datos de este usuario, los reemplaza por los de backend/data.
npm run --silent db:migrate --prefix backend -- --aws --user "$SUB" --replace
