// preflight.config.mjs
// Copy into your project root, customize for this project's needs.
// All four sections are optional — remove what doesn't apply.

export default {
  // Environment variables (read from .env.local at project root)
  env: {
    // key: { prefix?, suffix?, minLen?, pattern? }
    NEXT_PUBLIC_SUPABASE_URL:      { prefix: 'https://', suffix: '.supabase.co', minLen: 30 },
    NEXT_PUBLIC_SUPABASE_ANON_KEY: { prefix: 'eyJ', minLen: 100 },
    SUPABASE_SERVICE_ROLE_KEY:     { prefix: 'eyJ', minLen: 100 },
    ANTHROPIC_API_KEY:             { prefix: 'sk-ant-', minLen: 40 },
    ADMIN_PASSWORD:                { minLen: 8 },
  },

  // Required files (relative to project root)
  files: [
    'package.json',
    '.env.local',
    // 'app/layout.tsx',
    // 'src/lib/supabase-server.ts',
  ],

  // External APIs — reachability only (not full auth)
  // Use ${ENV_VAR} to inject env values into headers
  apis: [
    {
      name: 'Anthropic API',
      url: 'https://api.anthropic.com/v1/messages',
      method: 'POST',
      headers: {
        'x-api-key': '${ANTHROPIC_API_KEY}',
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      expectStatus: [400], // 400 = reachable but bad request (expected with empty body)
    },
    // {
    //   name: 'Stripe API',
    //   url: 'https://api.stripe.com/v1/charges',
    //   headers: { Authorization: 'Bearer ${STRIPE_SECRET_KEY}' },
    //   expectStatus: [200, 401],
    // },
  ],

  // Supabase tables — confirms they exist + are readable
  supabaseTables: [
    'cities',
    'neighborhoods',
    'walks',
    'stops',
    'pois',
    'signups',
  ],
};
