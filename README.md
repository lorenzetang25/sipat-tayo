# SIPAT TAYO

SIPAT TAYO is an NBA basketball dashboard built with React and Vite. The regular-season dashboard uses a dated NBA data snapshot. Local player entries are stored separately in the current browser.

## Run locally

From the repository root, run `npm.cmd run setup` once to install dependencies. Then start the site:

```powershell
npm.cmd start
```

Open the URL shown in the terminal, normally `http://127.0.0.1:3001`. Keep the terminal running and press Ctrl+C when finished. For frontend development with automatic reload, run `npm.cmd --prefix frontend run dev` in a second terminal.

## Live NBA

Live NBA requires Node.js 24 and a Sportradar key with NBA daily schedule and play-by-play access. From the repository root, copy the environment template and put the key in the resulting file.

```powershell
Copy-Item backend/.env.example backend/.env
npm.cmd start
```

Open **Live NBA** in the site. The season snapshot starts even if `backend/.env` is missing. For a public deployment, run the server on a Node-capable host and configure the key as a server environment variable. GitHub Pages can serve the season snapshot from `frontend/dist/`. Live NBA needs a Node-capable host.

The game list covers today and yesterday in NBA Eastern time. An open live matchup refreshes every 15 seconds, subject to the provider's update cadence and your plan's API allowance. The cache is in memory. The site does not store a separate archive of plays.

For upcoming matchups, Game Details shows saved season averages and uses the configured Sportradar plan for roster, game summary, and daily injury updates when available. Roster responses are cached for four hours and injury responses for five minutes. A projected lineup uses the last archived five starters when all five remain on the roster and none is reported out or doubtful. Game Summary starter flags determine confirmed lineups. The **Refresh** button rechecks the server and respects its cache.

Run `node --test backend/nba.test.mjs backend/game-data.test.mjs` to test the live integration and archived box scores without a key.

## Where to edit

- `frontend/src/pages/` contains one React component per basketball view.
- `frontend/src/components/` holds the header and shared components.
- `frontend/src/assets/style.css` contains the existing styles.
- `frontend/src/data/nba-2026-27.json` contains the teams, active rosters, regular-season schedule, and completed box-score summaries.
- `frontend/public/game-data/` holds the archived details for completed snapshot games, one JSON file per NBA game ID. The Game Details page loads a single file when opened.
- `frontend/src/data/nba-season.js` sets the season label and snapshot date.
- `frontend/src/data/nba-team-profile-2026-27.json` holds verified franchise bios and the box-score totals used by Team Profile.
- `frontend/src/features/dashboard.js` handles navigation, filtering, game details, and player editing after React mounts the page.

## Update the NBA snapshot

Use the [official NBA team directory](https://www.nba.com/teams) and each team's profile for its standings, arena, and current roster. Use the [NBA schedule](https://www.nba.com/schedule) and official box scores for game IDs, UTC tipoffs, scores, and game-day player teams. Save the updated records in the season JSON before changing the last-updated date.

Team and player IDs come from the NBA. Season averages are calculated from completed regular-season box scores across all teams a player represented. Keep each historical performer's game-day team ID when updating an active roster. Use `null` for unavailable stats. Add `playoffRound` to confirmed postseason games only.

Game Details uses the [official NBA box scores and play-by-play](https://www.nba.com/schedule) for the archived snapshot. True shooting percentage is calculated from points, field-goal attempts, and free-throw attempts as `PTS / (2 × (FGA + 0.44 × FTA))`. For games outside the archive, the configured Live NBA feed supplies the score, clock, and available plays. The page displays unavailable team or player stats as missing.

Each archived play is stored in a compact row ordered as ID, period, clock, team ID, player ID, type, subtype, description, away score, and home score. The file is chronological, and the UI reverses it for the newest-first feed.

The Team Profile data stores game lines in away/home order. Each line contains field goals, three-pointers, and free throws (made then attempted), followed by assists, turnovers, blocks, steals, and rebounds. Player totals store games, seconds, points, rebounds, assists, steals, blocks, and the three shooting pairs. Profile split percentages use total makes divided by total attempts.
