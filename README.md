# Nectar Hive

Nectar Hive is a Terra Classic quest and rewards platform built around HP scoring, weekly epochs, NECT claims, and lock-based alignment.

## Current Status

The project is in active development and soft-launch preparation.

Main public surfaces:

- `index.html`
- `nect.html`
- `how-to-earn.html`
- `faq.html`
- `dashboard/dashboard.html`
- `dashboard/rewards.html`
- `dashboard/staking.html`

## Local Preview

```powershell
cd C:\ustc-hive-task
python -m http.server 8080
```

Open:

```text
http://127.0.0.1:8080
```

## Security

Runtime secrets, backend workers, contract source, and chain operation files are intentionally excluded from the public site repository.

Do not commit:

- `api/.env`
- mnemonic phrases
- Supabase service role keys
- private deployment records

## Deployment

The static site can be tested with GitHub Pages, Netlify, or Vercel. Production claim API access should be served behind a reverse proxy using `/api`.
