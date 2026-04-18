# Nectar Hive Deployment

This project is now structured as:

- static frontend
- reverse-proxied claim API
- Supabase backend
- Terra Classic CW20 + lock + escrow contracts

## Recommended Production Topology

Use a reverse proxy in front of the static site and the claim API.

- public site: `https://your-domain`
- public API path: `https://your-domain/api/*`
- internal claim API: `http://api:8787`

The frontend is already configured to use:

- local preview: `http://127.0.0.1:8787`
- production: `/api`

Relevant files:

- [nginx.conf](C:/ustc-hive-task/nginx.conf)
- [docker-compose.yml](C:/ustc-hive-task/docker-compose.yml)
- [api/Dockerfile](C:/ustc-hive-task/api/Dockerfile)
- [netlify.toml](C:/ustc-hive-task/netlify.toml)
- [vercel.json](C:/ustc-hive-task/vercel.json)

## Local Preview

### Static site

```powershell
cd C:\ustc-hive-task
python -m http.server 8080
```

### Claim API

```powershell
cd C:\ustc-hive-task\api
node claim-allocation.js
```

### Health check

```powershell
cd C:\ustc-hive-task\api
node smoke-test.js
```

## Docker Production Path

The included compose file now assumes:

- `frontend` is Nginx
- `api` is a Node container running `claim-allocation.js`
- the API is not exposed directly to the internet
- Nginx proxies `/api/` internally

Bring it up with:

```powershell
docker compose up --build -d
```

## Required API Environment

Use:

- [api/.env.example](C:/ustc-hive-task/api/.env.example)

Important values:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `TERRA_LCD_URL`
- `TERRA_CHAIN_ID`
- `NECT_LOCKER_ADDRESS`
- `NECT_REWARDS_ESCROW_ADDRESS`
- `CLAIM_API_ALLOWED_ORIGINS`
- `CLAIM_API_RATE_LIMIT_WINDOW_MS`
- `CLAIM_API_RATE_LIMIT_MAX`
- `CLAIM_API_BODY_LIMIT_BYTES`

## Security Notes

- Do not expose `8787` directly on production.
- Use the same domain and proxy the API through `/api`.
- Keep admin/auth/dashboard routes marked `no-store`.
- The claim API now validates:
  - request origin
  - request rate
  - request body size
  - claim report tx hash against Terra LCD

## Multisig Handover

For owner migration away from a single wallet, use:

- [MULTISIG-HANDOVER.md](C:/ustc-hive-task/MULTISIG-HANDOVER.md)

Generate ready-to-use JSON with:

```powershell
cd C:\ustc-hive-task\api
npm.cmd run multisig:handover -- terra1REPLACE_WITH_MULTISIG
```
