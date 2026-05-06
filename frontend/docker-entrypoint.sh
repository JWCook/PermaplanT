#!/bin/sh
set -e

# Generate runtime config from environment variables.
# This allows a single frontend image to be configured per-deployment
# without rebuilding, by overriding the baked-in VITE_* build-time values.
cat > /usr/share/nginx/html/config.js <<EOF
window.__APP_CONFIG__ = {
  baseApiUrl: "${BASE_API_URL:-}",
  nextcloudUri: "${NEXTCLOUD_URI:-}"
};
EOF

exec nginx -g 'daemon off;'
