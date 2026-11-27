# Deployment

- **Production**: Coolify. Domain: `immanuel-cafe.de`.
  Coolify app `immanuel-cafe` (uuid `vwwow4ccg0soso8sw04s4ooc`) builds from `Immanuel-Detmold/cafe`, branch `main`; inspect via the coolify MCP (`diagnose_app immanuel-cafe.de`). The MCP token is read-only for logs.
- **Supabase edge functions and migrations** are not part of this deploy; see `docs/SUPABASE.md`. **Pi5 server** (printing/TTS) is a separate repo and deploy; see `docs/PI5_SERVER.md`.
- **Dev previews**: Netlify (PR/branch previews only — not production).
- **Build**: `pnpm build` → `tsc && vite build` (runs per-workspace via the root `build` script).
- **Env vars** (both environments need these set): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Local-only env var**: `VITE_USE_REAL_PI=true` in `.env.local` makes `localhost` talk to the real Pi5 instead of `localhost:8080` (see `docs/PI5_SERVER.md`). Never set it in Coolify; prod ignores it anyway because it isn't on localhost.
- **Optional env var**: `VITE_GOOGLE_PAY_MERCHANT_ID` — enables the direct Google Pay button on the Menükarte checkout (`MenuWalletButtons.tsx`). Not a secret (it's baked into the client bundle by Vite regardless — same as the Supabase publishable key), so plain env var, not a Docker Build Secret. Google Pay direct integration needs the domain registered and approved under **Google Pay API → Integrations → Integrate with your website** in the Google Pay & Wallet Console (domain `immanuel-cafe.de`, approved 2026-08-24); Apple Pay direct needs the domain in SumUp's dashboard → **Einstellungen → Für Entwickler → Zahlungs-Wallets** and the `/.well-known/apple-developer-merchantid-domain-association` file (already in `packages/frontend/public/.well-known/`). Apple Pay only shows in Safari with a card in Wallet.
- Vite base path is `/cafe` — keep this in mind if a deployment target changes the serving path.

If you find deployment config (Netlify config, Coolify config/webhooks, CI) while working, note the exact file paths here so future sessions don't have to search for them again.
