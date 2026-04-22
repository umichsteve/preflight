# Preflight

Pre-dev health checks for any Node/Next.js project. Catches the bugs you'd otherwise spend an hour debugging — placeholder env values, missing files, unreachable APIs, missing DB tables — before `npm run dev` even starts.

## Install in a new project

From the project root:

```bash
curl -sL https://raw.githubusercontent.com/umichsteve/preflight/main/install.sh | bash
```

That drops in:
- `scripts/preflight.mjs` — the check runner
- `preflight.config.mjs` — editable config (what to check for *this* project)
- Adds `npm run check` and a `predev` hook to package.json

## Configure

Edit `preflight.config.mjs`. Four optional sections:

- `env` — env vars in `.env.local` (prefix/suffix/minLen/pattern validation + placeholder detection)
- `files` — required files at project root
- `apis` — external APIs for reachability
- `supabaseTables` — Supabase tables that must exist

Delete any section you don't need.

## Run

```bash
npm run check      # manual
npm run dev        # automatic (runs preflight first, blocks dev server on failure)
```

## What it catches

- `SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here` — placeholder not replaced
- `ANTHROPIC_API_KEY=sk-antsomething` — wrong prefix (missing `-`)
- Missing `.env.local` entries
- Tables not yet created in Supabase
- Unreachable external APIs (wrong URL, network down, expired key)

## Why

Every minute spent debugging a stale/placeholder env value is a minute not spent shipping. Preflight makes those bugs loud and fast.
