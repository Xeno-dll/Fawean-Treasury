# Fawean Treasury — Imperial Gaming Registry

Static site (HTML/CSS/vanilla JS) on GitHub Pages. A GitHub Action runs `scripts/update_libraries.py` daily, fetches **public** Steam libraries, commits JSON to `site/data/`, and redeploys.

## Layout
- `site/` — the published website (only this folder is deployed). Pages: `index`, `members`, `member.html?m=<slug>`, `games`, `common-ground`, `statistics`, `wishlist`.
- `registry/members.json` — admin member registry (not deployed).
- `scripts/update_libraries.py` — collector. `scripts/make_sample_data.py` — regenerates placeholder data.
- `cache/appdetails.json` — Steam Store metadata cache (publishers/genres).
- `.github/workflows/update-libraries.yml` — schedule + manual trigger + deploy.

## Setup
1. Create a **public** GitHub repo, push this folder to `main`.
2. Get a Steam Web API key: https://steamcommunity.com/dev/apikey
3. Repo → Settings → Secrets and variables → Actions → **New repository secret**: `STEAM_API_KEY` = your key. (Only secret needed.)
4. Settings → Pages → Source: **GitHub Actions**.
5. Settings → Actions → General → Workflow permissions: **Read and write**.
6. Edit `registry/members.json` (fields: `username`, `steamid64`, optional `avatar`, `notes`, `registered`, `library_visibility` = `public`/`hidden`).
7. Actions → "Update libraries and deploy" → **Run workflow**. Site URL appears in the run summary.

The schedule is the `cron` line in the workflow. Pushes touching `site/` or `registry/` redeploy without calling Steam.

## Data behaviour
- Statuses: `available`, `private` (profile or game details not public — nothing is inferred), `error` (request failed; previous library file is kept, member is excluded from calculations until fixed), `pending` (not yet processed).
- An empty result is never allowed to overwrite a previously non-empty library.
- Publisher/genre data comes from the rate-limited Steam Store API: `MAX_DETAILS_PER_RUN` (default 150) new games per run, cached 30 days. Statistics fill in over a few runs.
- Wishlist: edit `site/data/wishlist.json` (`interested` uses member slugs, e.g. `"leaf"`).
- The site ships with **placeholder sample data** (banner shown). The first successful run replaces it.

## Local preview
`python scripts/make_sample_data.py && cd site && python -m http.server 8000` (fetch() needs HTTP, not file://).

## Limitations
- **Notes are not private in a public repo.** They are never copied to the site, but anyone reading the repository can see `registry/members.json`. Keep sensitive notes elsewhere. (Pages on private repos needs a paid plan.)
- No server: individual libraries are `member.html?m=slug`, not separate folder URLs.
- The Steam key lives only in Actions Secrets; the script never logs request URLs. Steam cover images load directly from Steam's CDN, with a fallback if missing.

## Game values
The dashboard totals use the current **US** Steam Store price (`cc=us`) from the Store API, stored in cents in `games.json`. Free games count as 0; games the Store returns no price for are left out and the dashboard says how many were priced.
