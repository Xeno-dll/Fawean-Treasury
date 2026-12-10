<<<<<<< HEAD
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
=======
# Fawean Treasury

**Fawean Treasury — Imperial Gaming Registry** is a static Steam-library directory for registered Fawean Empire (FAW) members.

The repository is designed for GitHub Pages. The website is static HTML/CSS/vanilla JavaScript; GitHub Actions runs a Python job that retrieves publicly accessible Steam libraries and updates JSON data.

## Important privacy and hosting notes

- GitHub Pages serves this site publicly. Anyone who knows the URL can read its published pages and JSON files.
- The Steam API key belongs only in the repository's `STEAM_API_KEY` Actions secret. Never put it in JavaScript, HTML, JSON, or committed files.
- The public `data/members.json` is served by GitHub Pages. Only put public-safe member fields there. Do not add private admin notes, email addresses, passwords, or other private information.
- Use a private repository only if your GitHub plan and Pages configuration support the arrangement you need. A private source repository does not make a public Pages website private.
- Steam libraries must have public game details. The Steam API can return no games for a private library or an account with no eligible games; the API does not always let us distinguish those states. The interface labels this result `Private` (private / no visible games) rather than inventing ownership data.

## Repository layout

- `index.html` — homepage at the repository root (required for GitHub Pages).
- `members.html`, `games.html`, `common-ground.html`, `statistics.html`, `wishlist.html` — main sections.
- `member.html?id=member-id` — individual member library.
- `members/index.html` — redirect convenience route.
- `assets/css/styles.css` — visual design.
- `assets/js/app.js` — frontend rendering and filtering.
- `data/members.json` — public member registry and cached public libraries.
- `data/games.json` — aggregated public catalogue.
- `data/wishlist.json` — manually maintained wishlist.
- `scripts/update_libraries.py` — Steam API collector.
- `.github/workflows/update-libraries.yml` — daily and manual refresh workflow.

## 1. Configure the member registry

Edit `data/members.json`. Each member needs a unique stable `id`, display `name`, and SteamID64. Example:

```json
{
  "members": [
    {
      "id": "member-leaf",
      "name": "Leaf",
      "steamid64": "76561198000000000",
      "avatar": "",
      "registered": "2026-12-09"
    }
  ],
  "libraries": {}
}
```

Use the member's 17-digit SteamID64, not their custom profile URL or vanity name. The ID can be found in their Steam profile URL or through Steam's profile tools.

Administrative registration is repository-based: an administrator with write access edits this file and commits the change. There is no public signup form or website login.

**Do not put administrative notes in this public JSON file.** `data/admin/members.example.json` is a schema example only. For real private admin notes, keep a separate local file that is not committed and is not placed under the published site directory.

## 2. Create the Steam API key secret

1. Obtain a Steam Web API key from Steam's official Web API key page: https://steamcommunity.com/dev/apikey
2. Open the GitHub repository.
3. Go to **Settings → Secrets and variables → Actions**.
4. Select **New repository secret**.
5. Name it exactly `STEAM_API_KEY`.
6. Paste the key as the secret value.

The Python script reads this secret from the environment. The frontend never receives it.

## 3. Enable GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` (or your default branch) and folder `/ (root)`.
5. Save. GitHub Pages uses the root `index.html` as the homepage.
6. Wait for the Pages deployment to finish. The public URL appears in Settings → Pages.

For a project site, the URL usually has the form `https://USERNAME.github.io/REPOSITORY/`. The frontend uses relative paths so it works under a repository subpath.

## 4. Run the first library refresh

- Open **Actions → Update Steam libraries**.
- Select **Run workflow**.
- Check the job logs for each member's status.
- The workflow commits updated `data/members.json` and `data/games.json` when data changes.

The workflow also runs daily at 04:17 UTC. GitHub scheduled workflows can be delayed during high load and may be disabled after long periods of repository inactivity; use the manual trigger when needed.

The workflow requires the repository's Actions setting to permit workflows to create and approve pull requests / write repository contents. The workflow declares `contents: write`; if pushes are blocked, check **Settings → Actions → General → Workflow permissions** and allow read and write permissions.

## 5. Add or remove members

Add a member object to `data/members.json` and commit it. Use a stable, URL-safe unique `id` such as `member-leaf`. Remove a member object to deregister them. The next successful workflow run rebuilds the public library index and catalogue.

For safety, the collector writes only public-safe member fields and deliberately drops any extra fields such as `notes`. Do not treat the public registry as a private administrative database.

## 6. Edit the Imperial Wishlist

Edit `data/wishlist.json`:

```json
{
  "items": [
    {
      "title": "Game title",
      "store_url": "https://store.steampowered.com/app/APPID/",
      "interested": ["Leaf", "Din"],
      "notes": "Consider for the next group purchase."
    }
  ]
}
```

The wishlist is static and manually maintained. There is no purchase processing or payment integration.

## 7. Local preview

From the repository root, run a local static server. For example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. Do not open the HTML directly as a `file://` URL because browsers may block JSON fetch requests.

To test the Steam collector locally:

```bash
# macOS / Linux
export STEAM_API_KEY="your-key"
python scripts/update_libraries.py

# PowerShell
$env:STEAM_API_KEY="your-key"
python scripts/update_libraries.py
```

Never paste a real key into a terminal screenshot, issue, chat, or committed file.

## 8. Known limitations and future improvements

- Steam's owned-games endpoint provides app IDs, names and playtime, but not reliable publisher metadata. Publisher statistics are therefore not fabricated; the statistics page explains this.
- Private libraries and truly empty libraries may be indistinguishable through the endpoint.
- GitHub Pages cannot provide a secure admin login, private per-user data, or server-side API proxy. This project intentionally has no frontend admin panel.
- GitHub Actions is a scheduled batch process, not a live backend. Data refreshes occur after the workflow completes and Pages serves the updated JSON.
- The first version uses Steam CDN header images with a graceful fallback.
- If you later need private libraries, authenticated Steam access, member logins, or private data, use a real backend service with proper authentication and access controls. Do not attempt to hide private data in a public GitHub Pages repository.

## Demo data

The initial member and game entries are fictional placeholders to demonstrate the interface. Replace them with real member records and run the workflow before treating any displayed library as real.
>>>>>>> 1fd8e1e (Initial Commit)
