#!/bin/sh
# Render invokes this trusted entry point before any Node or npm process.
# Replace the shell so installation and compilation share only public inputs.
set -eu
for file in .env .env.local .env.production .env.production.local .npmrc /etc/secrets/*; do
  if [ -e "$file" ] || [ -L "$file" ]; then
    echo "P0 #536: unexpected build configuration or mounted file; refusing build." >&2
    exit 1
  fi
done

exec /usr/bin/env -i \
  PATH="$PATH" \
  "NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL:?missing public Supabase URL}" \
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:?missing publishable key}" \
  "NEXT_PUBLIC_AUTH_CAPTCHA_PROVIDER=${NEXT_PUBLIC_AUTH_CAPTCHA_PROVIDER:-}" \
  "NEXT_PUBLIC_AUTH_CAPTCHA_SITE_KEY=${NEXT_PUBLIC_AUTH_CAPTCHA_SITE_KEY:-}" \
  "NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV:-production}" \
  "NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL:-https://academiaarcana.onrender.com}" \
  "NEXT_PUBLIC_ADOBE_FONTS_KIT_ID=${NEXT_PUBLIC_ADOBE_FONTS_KIT_ID:-}" \
  "NEXT_PUBLIC_HONEYBADGER_API_KEY=${NEXT_PUBLIC_HONEYBADGER_API_KEY:-}" \
  "NEXT_PUBLIC_HONEYBADGER_ASSETS_URL=${NEXT_PUBLIC_HONEYBADGER_ASSETS_URL:-}" \
  "NEXT_PUBLIC_HONEYBADGER_REVISION=${NEXT_PUBLIC_HONEYBADGER_REVISION:-}" \
  NPM_CONFIG_IGNORE_SCRIPTS=true NEXT_TELEMETRY_DISABLED=1 NODE_USE_SYSTEM_CA=1 \
  /bin/sh -eu -c '
    HOME=$(mktemp -d /tmp/aa-build.XXXXXXXX)
    export HOME
    trap "rm -rf -- \"$HOME\"" EXIT
    node scripts/security/assert-build-secret-isolation-536.cjs
    node scripts/verify-public-runtime-config.mjs
    node scripts/verify-dependency-lifecycle-scripts.cjs
    npm ci --ignore-scripts
    npm rebuild unrs-resolver --ignore-scripts=false
    # npm ignore-scripts also skips automatic prebuild hooks.
    npm run prebuild
    npm run build
  '
