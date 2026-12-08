#!/usr/bin/env bash
# Deploy del front de Vitae a Cloud Run (proyecto porfolio).
# El Dockerfile vive en la raíz del repo (no en deploy/) porque
# `gcloud run deploy --source` solo lo detecta ahí.
set -euo pipefail

PROJECT_ID="porfolio-516623"
REGION="us-east1"
SERVICE="vitae-front"
SERVICE_ACCOUNT="vitae-front@${PROJECT_ID}.iam.gserviceaccount.com"
AGENT_URL="https://vitae-192373594210.us-east1.run.app"

cd "$(dirname "$0")/.."

gcloud run deploy "$SERVICE" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --source=. \
  --service-account="$SERVICE_ACCOUNT" \
  --allow-unauthenticated \
  --set-env-vars="VITAE_AGENT_URL=${AGENT_URL}"
