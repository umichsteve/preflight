#!/usr/bin/env bash
# Preflight installer
# Run from a project root: curl -sL https://raw.githubusercontent.com/umichsteve/preflight/main/install.sh | bash

set -e

REPO_URL="https://raw.githubusercontent.com/umichsteve/preflight/main"

mkdir -p scripts
echo "→ fetching preflight.mjs..."
curl -sL "$REPO_URL/preflight.mjs" -o scripts/preflight.mjs
chmod +x scripts/preflight.mjs

if [ ! -f "preflight.config.mjs" ]; then
  echo "→ fetching preflight.config.example.mjs → preflight.config.mjs..."
  curl -sL "$REPO_URL/preflight.config.example.mjs" -o preflight.config.mjs
else
  echo "→ preflight.config.mjs already exists, leaving it alone"
fi

# Wire into npm scripts if package.json exists
if [ -f "package.json" ] && command -v npm >/dev/null 2>&1; then
  echo "→ wiring npm scripts..."
  npm pkg set scripts.check="node scripts/preflight.mjs" >/dev/null
  npm pkg set scripts.predev="node scripts/preflight.mjs" >/dev/null
  echo "   added: npm run check (manual)"
  echo "   added: predev hook (runs automatically before npm run dev)"
fi

echo ""
echo "✅ Preflight installed."
echo ""
echo "Next steps:"
echo "  1. Edit preflight.config.mjs — declare what this project needs"
echo "  2. Run: npm run check"
echo ""
