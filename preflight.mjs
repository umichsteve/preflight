#!/usr/bin/env node
/**
 * Preflight — runs health checks before a project's dev server starts.
 * Config lives in preflight.config.mjs at the project root.
 * Repo: https://github.com/umichsteve/preflight
 */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, 'preflight.config.mjs');
const ENV_PATH = path.join(ROOT, '.env.local');

// ---------- helpers ----------
const c = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  dim: '\x1b[2m',
  bold: '\x1b[1m',
};
const ok = (s) => `${c.green}✅${c.reset} ${s}`;
const fail = (s) => `${c.red}❌${c.reset} ${s}`;
const warn = (s) => `${c.yellow}⚠️ ${c.reset} ${s}`;
const dim = (s) => `${c.dim}${s}${c.reset}`;

const PLACEHOLDER_PATTERNS = [
  /^your[-_]/i, /placeholder/i, /changeme/i, /^xxx+/i,
  /[-_]here$/i, /example\.com/i, /^replace/i, /^todo/i,
  /^<.+>$/, /^\.\.\.$/,
];

// ---------- load .env.local ----------
function loadEnv() {
  if (!fs.existsSync(ENV_PATH)) return null;
  const env = fs.readFileSync(ENV_PATH, 'utf8');
  const parsed = {};
  for (const line of env.split('\n')) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m) parsed[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return parsed;
}

// ---------- check: env vars ----------
async function checkEnv(rules, env) {
  const results = [];
  for (const [key, r] of Object.entries(rules || {})) {
    const val = env?.[key];
    if (!val) { results.push({ ok: false, msg: `${key}: MISSING` }); continue; }
    if (PLACEHOLDER_PATTERNS.some((p) => p.test(val))) {
      results.push({ ok: false, msg: `${key}: PLACEHOLDER value ("${val.slice(0,25)}${val.length>25?'...':''}")` });
      continue;
    }
    if (r.prefix && !val.startsWith(r.prefix)) {
      results.push({ ok: false, msg: `${key}: wrong prefix (want "${r.prefix}...", got "${val.slice(0,15)}...")` });
      continue;
    }
    if (r.suffix && !val.endsWith(r.suffix)) {
      results.push({ ok: false, msg: `${key}: wrong suffix (want "...${r.suffix}")` });
      continue;
    }
    if (r.minLen && val.length < r.minLen) {
      results.push({ ok: false, msg: `${key}: too short (${val.length} chars, need ≥ ${r.minLen})` });
      continue;
    }
    if (r.pattern && !r.pattern.test(val)) {
      results.push({ ok: false, msg: `${key}: doesn't match expected pattern` });
      continue;
    }
    results.push({ ok: true, msg: `${key}: ok ${dim(`(${val.length} chars, starts "${val.slice(0,Math.min(12,val.length))}${val.length>12?'...':''}")`)}` });
  }
  return results;
}

// ---------- check: files exist ----------
function checkFiles(files) {
  return (files || []).map((f) => {
    const full = path.join(ROOT, f);
    return fs.existsSync(full)
      ? { ok: true, msg: `file: ${f}` }
      : { ok: false, msg: `file missing: ${f}` };
  });
}

// ---------- check: API reachability ----------
async function checkApis(apis, env) {
  const results = [];
  for (const api of apis || []) {
    const { name, url, method = 'GET', headers = {}, expectStatus = [200, 401] } = api;
    // substitute ${ENV_VAR} in headers
    const resolvedHeaders = {};
    for (const [k, v] of Object.entries(headers)) {
      resolvedHeaders[k] = typeof v === 'string'
        ? v.replace(/\$\{([A-Z_][A-Z0-9_]*)\}/g, (_, key) => env?.[key] || '')
        : v;
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, { method, headers: resolvedHeaders, signal: controller.signal });
      clearTimeout(timeout);
      if (expectStatus.includes(res.status)) {
        results.push({ ok: true, msg: `api: ${name} reachable ${dim(`(HTTP ${res.status})`)}` });
      } else {
        results.push({ ok: false, msg: `api: ${name} unexpected status ${res.status} (expected one of ${expectStatus.join(', ')})` });
      }
    } catch (err) {
      results.push({ ok: false, msg: `api: ${name} unreachable (${err.message})` });
    }
  }
  return results;
}

// ---------- check: Supabase tables ----------
async function checkSupabaseTables(tables, env) {
  if (!tables?.length) return [];
  const url = env?.NEXT_PUBLIC_SUPABASE_URL;
  const key = env?.SUPABASE_SERVICE_ROLE_KEY || env?.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [{ ok: false, msg: `tables: can't check — missing SUPABASE URL or key in env` }];

  const results = [];
  for (const table of tables) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${url}/rest/v1/${table}?select=*&limit=0`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        results.push({ ok: true, msg: `table: ${table} exists` });
      } else {
        const body = await res.text();
        results.push({ ok: false, msg: `table: ${table} check failed (${res.status}) ${dim(body.slice(0,80))}` });
      }
    } catch (err) {
      results.push({ ok: false, msg: `table: ${table} unreachable (${err.message})` });
    }
  }
  return results;
}

// ---------- main ----------
(async () => {
  console.log(`\n${c.bold}${c.blue}=== Preflight check ===${c.reset}\n`);

  if (!fs.existsSync(CONFIG_PATH)) {
    console.log(fail(`preflight.config.mjs not found at project root.`));
    console.log(dim(`   Create one with required env vars, files, APIs, tables to check.`));
    process.exit(1);
  }

  let config;
  try {
    const mod = await import(pathToFileURL(CONFIG_PATH).href);
    config = mod.default;
  } catch (err) {
    console.log(fail(`failed to load preflight.config.mjs: ${err.message}`));
    process.exit(1);
  }

  const env = loadEnv();
  if (!env && config.env) {
    console.log(fail(`.env.local not found but env checks are configured.`));
    process.exit(1);
  }

  const allResults = [];

  if (config.env) {
    console.log(c.bold + 'Environment variables' + c.reset);
    const r = await checkEnv(config.env, env);
    r.forEach((x) => console.log('  ' + (x.ok ? ok(x.msg) : fail(x.msg))));
    allResults.push(...r);
    console.log();
  }

  if (config.files) {
    console.log(c.bold + 'Files' + c.reset);
    const r = checkFiles(config.files);
    r.forEach((x) => console.log('  ' + (x.ok ? ok(x.msg) : fail(x.msg))));
    allResults.push(...r);
    console.log();
  }

  if (config.apis) {
    console.log(c.bold + 'APIs' + c.reset);
    const r = await checkApis(config.apis, env);
    r.forEach((x) => console.log('  ' + (x.ok ? ok(x.msg) : fail(x.msg))));
    allResults.push(...r);
    console.log();
  }

  if (config.supabaseTables) {
    console.log(c.bold + 'Supabase tables' + c.reset);
    const r = await checkSupabaseTables(config.supabaseTables, env);
    r.forEach((x) => console.log('  ' + (x.ok ? ok(x.msg) : fail(x.msg))));
    allResults.push(...r);
    console.log();
  }

  const failed = allResults.filter((x) => !x.ok).length;
  if (failed > 0) {
    console.log(`${c.red}${c.bold}💥 ${failed} check(s) failed. Fix before running dev server.${c.reset}\n`);
    process.exit(1);
  }
  console.log(`${c.green}${c.bold}🎉 All preflight checks passed.${c.reset}\n`);
})();
