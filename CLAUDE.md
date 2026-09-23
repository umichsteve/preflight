# preflight

Pre-dev health checks for Node/Next.js projects — catches placeholder env values, missing files, unreachable APIs, and missing Supabase tables before `npm run dev` starts.

## Stack

- Single-file Node ESM script (`preflight.mjs`), Node builtins only — no package.json, no dependencies
- Deploy: runs locally (vendored into consumer projects via `install.sh`, which adds `npm run check` and a `predev` hook)
- Install into a project: `curl -sL https://raw.githubusercontent.com/umichsteve/preflight/main/install.sh | bash`

## Conventions

- Cloud-only workflow: no local dev servers or venvs; verify via preview deploys (where applicable).
- Per-project behavior is configured in the consumer's `preflight.config.mjs` (optional sections: env, files, apis, supabaseTables); keep `preflight.config.example.mjs` in sync when adding checks.
- Consumers get the script by curl, not npm — keep it dependency-free and copy-paste portable.

## Non-goals

- Don't add frameworks, build steps, or dependencies not already present without asking.
- Don't turn this into an npm package — distribution is curl + copy by design.

## Handoff protocol

If `HANDOFF.md` exists at the repo root: read it before anything else, treat its "Done when" as acceptance criteria and "Non-goals" as hard boundaries, run its Verify steps, and delete the file in the final commit. Format and full rules: `.claude/skills/pr-handoff/SKILL.md`.

## Goal tracking (all sessions)
- First action in any session: write the goal and "Done when" in one line each. Freeze that wording.
- End every handoff and every major message with:
  GOAL: <frozen> | STEP n of 4 (Plan, Build, Ship, Goal confirmed) | NEXT: <one action>
- If the work departs from the goal, add DRIFT: what changed and why, and ask before continuing a side quest longer than one PR.
- Merged or deployed is step 3. Step 4 needs evidence: live URL check, real transaction, or measured number.
- Final handoff includes one line: BOARD UPDATE: <workstream> | step n | next action | evidence if any.
