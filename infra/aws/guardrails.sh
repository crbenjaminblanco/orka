#!/usr/bin/env bash
# Protecciones de costo para Orka en tu cuenta de AWS. Se puede correr varias veces: lo que ya existe no se duplica.
#
#   AWS_PROFILE=default bash infra/aws/guardrails.sh tu@correo.com
#
# Hace:
#   1. Toma el usuario IAM de tu sesión (o ORKA_USER) como el usuario a frenar.
#   2. Política `orka-freno-de-costos` (niega todo) y el rol que AWS Budgets usa para aplicarla.
#   3. En tu presupuesto de 0,01 USD: acción automática que aplica el freno a ese usuario al llegar al 100 %.
#   4. Monitor de anomalías de costo por servicio con aviso diario a tu correo.
# No toca nada fuera de Orka. Para deshacer: ver el final del archivo.
set -euo pipefail

EMAIL="${1:-}"
if [[ -z "$EMAIL" ]]; then echo "Uso: bash infra/aws/guardrails.sh tu@correo.com"; exit 1; fi
export AWS_PAGER=""
REGION="us-east-1"
POLICY_NAME="orka-freno-de-costos"
ROLE_NAME="orka-budgets-acciones"

say() { printf '\n== %s\n' "$*"; }

say "Cuenta"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
WHO=$(aws sts get-caller-identity --query Arn --output text)
echo "Cuenta $ACCOUNT_ID como $WHO"

say "1. Usuario"
# El freno se aplica al usuario IAM con el que corres el script (tu perfil de Orka).
USER_NAME="${ORKA_USER:-$(aws sts get-caller-identity --query Arn --output text | sed -n 's#^arn:aws:iam::[0-9]*:user/##p')}"
if [[ -z "$USER_NAME" ]]; then
  echo "No estás usando un usuario IAM (¿usuario raíz o rol?). Indica cuál frenar: ORKA_USER=NombreDeUsuario bash infra/aws/guardrails.sh $EMAIL"
  exit 1
fi
echo "Usuario a frenar: $USER_NAME"
if [[ "$USER_NAME" != "orka-dev" ]] && aws iam get-user --user-name orka-dev >/dev/null 2>&1; then
  echo "Aviso: existe el usuario 'orka-dev' (lo creó una versión anterior de este script). Si no lo usas, bórralo:"
  echo "  aws iam detach-user-policy --user-name orka-dev --policy-arn arn:aws:iam::aws:policy/AdministratorAccess"
  echo "  aws iam list-access-keys --user-name orka-dev   # y borra cada una con: aws iam delete-access-key --user-name orka-dev --access-key-id <id>"
  echo "  aws iam delete-user --user-name orka-dev"
fi

say "2. Política de freno y rol para Budgets"
POLICY_ARN="arn:aws:iam::${ACCOUNT_ID}:policy/${POLICY_NAME}"
if aws iam get-policy --policy-arn "$POLICY_ARN" >/dev/null 2>&1; then
  echo "La política ya existe."
else
  aws iam create-policy --policy-name "$POLICY_NAME" --description "Orka: niega todo cuando el presupuesto llega al limite" \
    --tags Key=proyecto,Value=orka \
    --policy-document '{"Version":"2012-10-17","Statement":[{"Sid":"FrenoDeCostos","Effect":"Deny","Action":"*","Resource":"*"}]}' >/dev/null
  echo "Política creada: $POLICY_ARN"
fi
ROLE_ARN="arn:aws:iam::${ACCOUNT_ID}:role/${ROLE_NAME}"
if aws iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  echo "El rol ya existe."
else
  aws iam create-role --role-name "$ROLE_NAME" --tags Key=proyecto,Value=orka \
    --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"budgets.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  echo "Rol creado: $ROLE_ARN"
fi
# Solo puede poner o quitar ESTA política, a usuarios, grupos o roles.
aws iam put-role-policy --role-name "$ROLE_NAME" --policy-name aplicar-freno --policy-document "{
  \"Version\":\"2012-10-17\",
  \"Statement\":[{\"Effect\":\"Allow\",
    \"Action\":[\"iam:AttachUserPolicy\",\"iam:DetachUserPolicy\",\"iam:AttachRolePolicy\",\"iam:DetachRolePolicy\",\"iam:AttachGroupPolicy\",\"iam:DetachGroupPolicy\"],
    \"Resource\":\"*\",
    \"Condition\":{\"ArnEquals\":{\"iam:PolicyARN\":\"${POLICY_ARN}\"}}}]}"
echo "Permisos del rol listos."
sleep 10 # IAM tarda unos segundos en propagar el rol nuevo

say "3. Acción en el presupuesto"
BUDGET_NAME=$(aws budgets describe-budgets --account-id "$ACCOUNT_ID" \
  --query "Budgets[?BudgetType=='COST' && to_number(BudgetLimit.Amount) <= \`1\`] | [0].BudgetName" --output text)
if [[ -z "$BUDGET_NAME" || "$BUDGET_NAME" == "None" ]]; then
  echo "No encontré un presupuesto de costo de 1 USD o menos. Créalo primero (paso 1) y vuelve a correr el script."
  exit 1
fi
echo "Presupuesto: $BUDGET_NAME"
EXISTING=$(aws budgets describe-budget-actions-for-budget --account-id "$ACCOUNT_ID" --budget-name "$BUDGET_NAME" \
  --query "length(Actions[?Definition.IamActionDefinition.PolicyArn=='${POLICY_ARN}'])" --output text)
if [[ "$EXISTING" != "0" ]]; then
  ACTION_ID=$(aws budgets describe-budget-actions-for-budget --account-id "$ACCOUNT_ID" --budget-name "$BUDGET_NAME" \
    --query "Actions[?Definition.IamActionDefinition.PolicyArn=='${POLICY_ARN}'] | [0].ActionId" --output text)
  aws budgets update-budget-action --account-id "$ACCOUNT_ID" --budget-name "$BUDGET_NAME" --action-id "$ACTION_ID" \
    --definition "{\"IamActionDefinition\":{\"PolicyArn\":\"${POLICY_ARN}\",\"Users\":[\"${USER_NAME}\"]}}" \
    --subscribers SubscriptionType=EMAIL,Address="$EMAIL" >/dev/null
  echo "La acción ya existía: ahora frena a $USER_NAME."
else
  aws budgets create-budget-action --account-id "$ACCOUNT_ID" --budget-name "$BUDGET_NAME" \
    --notification-type ACTUAL --action-type APPLY_IAM_POLICY \
    --action-threshold ActionThresholdValue=100,ActionThresholdType=PERCENTAGE \
    --definition "{\"IamActionDefinition\":{\"PolicyArn\":\"${POLICY_ARN}\",\"Users\":[\"${USER_NAME}\"]}}" \
    --execution-role-arn "$ROLE_ARN" --approval-model AUTOMATIC \
    --subscribers SubscriptionType=EMAIL,Address="$EMAIL" >/dev/null
  echo "Acción creada: al 100 % del presupuesto, $USER_NAME queda bloqueado (automático)."
fi

say "4. Detección de anomalías"
MONITOR_ARN=$(aws ce get-anomaly-monitors --query "AnomalyMonitors[?MonitorType=='DIMENSIONAL' && MonitorDimension=='SERVICE'] | [0].MonitorArn" --output text --region "$REGION")
if [[ -z "$MONITOR_ARN" || "$MONITOR_ARN" == "None" ]]; then
  MONITOR_ARN=$(aws ce create-anomaly-monitor --region "$REGION" \
    --anomaly-monitor '{"MonitorName":"orka-servicios","MonitorType":"DIMENSIONAL","MonitorDimension":"SERVICE"}' \
    --query MonitorArn --output text)
  echo "Monitor creado."
else
  echo "Ya había un monitor por servicio; lo reutilizo."
fi
SUBS=$(aws ce get-anomaly-subscriptions --region "$REGION" --query "length(AnomalySubscriptions[?SubscriptionName=='orka-avisos'])" --output text)
if [[ "$SUBS" != "0" ]]; then
  echo "La suscripción de avisos ya existe."
else
  aws ce create-anomaly-subscription --region "$REGION" --anomaly-subscription "{
    \"SubscriptionName\":\"orka-avisos\",
    \"MonitorArnList\":[\"${MONITOR_ARN}\"],
    \"Subscribers\":[{\"Address\":\"${EMAIL}\",\"Type\":\"EMAIL\"}],
    \"Frequency\":\"DAILY\",
    \"ThresholdExpression\":{\"Dimensions\":{\"Key\":\"ANOMALY_TOTAL_IMPACT_ABSOLUTE\",\"MatchOptions\":[\"GREATER_THAN_OR_EQUAL\"],\"Values\":[\"0.01\"]}}
  }" >/dev/null
  echo "Avisos de anomalías creados (diarios, desde 0,01 USD)."
fi

say "Listo"
aws sts get-caller-identity --profile orka --query Arn --output text | sed 's/^/Perfil orka funciona: /'
echo "Si no lo hiciste: Facturación → Preferencias de facturación → Alertas de la capa gratuita de AWS (no tiene comando)."

# Para deshacer (en este orden):
#   aws budgets delete-budget-action --account-id <cuenta> --budget-name <presupuesto> --action-id <id>
#   aws iam delete-role-policy --role-name orka-budgets-acciones --policy-name aplicar-freno
#   aws iam delete-role --role-name orka-budgets-acciones
#   aws iam delete-policy --policy-arn arn:aws:iam::<cuenta>:policy/orka-freno-de-costos
