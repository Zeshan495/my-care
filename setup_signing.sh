#!/usr/bin/env bash
# One-time setup: stores the app's permanent signing key as GitHub secrets,
# so every APK GitHub builds can be installed as an UPDATE over the previous one.
# The key files in ./signing/ are never committed (see .gitignore).
set -euo pipefail
cd "$(dirname "$0")"

KS="signing/mycare-release.keystore"
ENV_FILE="signing/keystore.env"

if [[ ! -f "$KS" || ! -f "$ENV_FILE" ]]; then
  echo "✖ Signing files not found in ./signing/ — copy them from the MyCare zip first."
  exit 1
fi
gh auth status >/dev/null 2>&1 || { echo "✖ GitHub CLI is not logged in. Run: gh auth login"; exit 1; }

# shellcheck disable=SC1090
source "$ENV_FILE"

echo "💗 Saving signing key as GitHub secrets…"
base64 < "$KS" | tr -d '\n' | gh secret set MYCARE_KEYSTORE_BASE64
printf '%s' "$KEYSTORE_PASSWORD" | gh secret set MYCARE_KEYSTORE_PASSWORD
printf '%s' "${KEY_ALIAS:-mycare}" | gh secret set MYCARE_KEY_ALIAS
echo "✔ Secrets saved: MYCARE_KEYSTORE_BASE64, MYCARE_KEYSTORE_PASSWORD, MYCARE_KEY_ALIAS"
echo
echo "⚠️  Keep a backup of the ./signing folder somewhere safe (e.g. a USB drive or a private cloud folder)."
echo "    Without this key, future versions cannot be installed as updates."
