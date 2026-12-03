#!/usr/bin/env bash
# Ensambla index.html a partir de las piezas de src/ (sin dependencias de compilación).
set -euo pipefail
cd "$(dirname "$0")"
{
  echo '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>'
  cat src/head.html src/body.html
  echo '<script>'; cat src/meta.js; echo '</script><script>'; cat src/app.js; echo '</script>'
  echo '</body></html>'
} > index.html
echo "index.html: $(wc -c < index.html) bytes"
