# Fretlore

Skálák, akkordok, fordítások és arpeggiók egy nagy, valósághűen arányos gitár-fretboardon. Böngészőben fut, backend nélkül.

A teljes terv: [FRETLORE_PLAN.md](FRETLORE_PLAN.md).

## Fejlesztés

Kell hozzá Node 24+ és pnpm (`npm i -g pnpm`).

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

| Parancs         | Mit csinál                                                                           |
| --------------- | ------------------------------------------------------------------------------------ |
| `pnpm lint`     | Prettier + ESLint                                                                    |
| `pnpm check`    | Típusellenőrzés (`.svelte` fájlokban is)                                             |
| `pnpm test`     | Unit tesztek (Vitest)                                                                |
| `pnpm test:e2e` | Smoke tesztek (Playwright; első alkalommal: `pnpm exec playwright install chromium`) |
| `pnpm build`    | Statikus build a `build/` mappába                                                    |

## Deploy

Minden push után a GitHub Actions lefuttatja az ellenőrzéseket, és ha zöldek, feltölti a buildet a Cloudflare Pagesre (`fretlore` projekt):

- `main` → éles oldal (`https://fretlore.pages.dev`, vagy amit a Cloudflare kioszt)
- bármely más branch → saját preview URL (`https://<branch>.fretlore.pages.dev`)

A pontos URL a workflow futás összefoglalójában (Summary) látszik.

Kell hozzá két repository secret (GitHub → Settings → Secrets and variables → Actions):

| Secret                  | Honnan                                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------- |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare dashboard → Workers & Pages, jobb oldalt az Account ID                                     |
| `CLOUDFLARE_API_TOKEN`  | My Profile → API Tokens → Create Token → Custom token, jogosultság: Account · Cloudflare Pages · Edit |

Secretek nélkül a deploy lépés figyelmeztetéssel kimarad, a CI ettől még zöld.
