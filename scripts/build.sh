#!/usr/bin/env bash
# Vercel build step: copy the site into dist/ and download the Unsplash photos
# into dist/img so the live site serves its own copies (no hotlinking).
set -u
rm -rf dist
mkdir -p dist/img
cp ./*.html styles.css main.js og.png robots.txt sitemap.xml dist/ 2>/dev/null || true
[ -d blog ] && cp -r blog dist/
[ -d money ] && cp -r money dist/
[ -d train ] && cp -r train dist/
[ -d mind ] && cp -r mind dist/
[ -d body ] && cp -r body dist/
[ -d fitness ] && cp -r fitness dist/
[ -d looks ] && cp -r looks dist/
while read -r name id; do
  [ -z "${name:-}" ] && continue
  for spec in sm:800 lg:1400; do
    size="${spec%%:*}"; width="${spec#*:}"
    out="dist/img/${name}-${size}.jpg"
    if ! curl -fsSL --retry 3 --max-time 60 \
        "https://images.unsplash.com/${id}?w=${width}&q=62&fm=jpg&fit=crop" -o "$out"; then
      echo "WARN: could not download ${name} (${size}); using fallback"
      cp img-fallback.jpg "$out"
    fi
  done
done < images.txt
echo "Built: $(find dist -type f | wc -l) files"
