# Scripts

Helpers for launching the exhibition and keeping the team posters up to date.

| File                        | Runs on                       | What it does                                                                    |
| --------------------------- | ----------------------------- | ------------------------------------------------------------------------------- |
| `updateTeams.sh`            | Your computer                 | Pulls each team's latest poster from their fork and pushes it to `origin/main`. |
| `updateFromRemote.ps1`      | Exhibition computer (Windows) | Pulls `origin/main` so the exhibition shows the latest posters.                 |
| `Start_Exhibition_2027.bat` | Exhibition computer (Windows) | Launches the exhibition.                                                        |

## How the poster-sync workflow works

Each team keeps their own copy of the project and works only on their own
poster. Their work is gathered into one central repository, which the
exhibition then displays. Updates flow in one direction:

```
team copies ──(gather)──▶ central repository ──(pull)──▶ exhibition
```

- **Students** work on their own copy and push their poster. They only change
  their own team folder, never the shared files.
- **Gathering** collects each team's latest poster folder into the central
  repository, leaving shared files untouched, then publishes it. Because teams
  work in separate folders, there are no conflicts.
- **The exhibition** pulls the central repository, so it always shows the
  latest gathered posters. It never talks to the individual team copies — it
  trusts the curated central repository.

The sections below give the concrete steps for this project.

## updateTeams.sh (run on your computer)

First, fill in each team's fork URL in the `TEAMS=( … )` block at the top of the
script. Then make it executable once:

```bash
chmod +x scripts/updateTeams.sh
```

### Filling in a team's fork URL

The team forks must be **public** in order to use the **HTTPS** URL — no SSH keys or
sign-in needed. Add an entry (e.g.
`https://github.com/annak/Reactive_Signs_2026`) to the
`TEAMS` block in the format `remote | folder | fork-url`:

```bash
#   remote | folder | fork-url
  "team1|Team1|https://github.com/maxMuster/Reactive_Signs_2026.git"
```

> If a fork is ever made **private**, use its SSH URL instead
> (`git@github.com:<user>/Reactive_Signs_2026.git`) and make sure your computer has
> SSH access to it.

### Usage

```bash
scripts/updateTeams.sh              # update all teams, commit and push
scripts/updateTeams.sh Team1        # update just one team
scripts/updateTeams.sh --no-push    # update + stage only (review before committing)
```

After it runs, the exhibition computer can pull the latest with
`updateFromRemote.ps1`.

## Automatic sync (GitHub Action)

`.github/workflows/sync-teams.yml` runs `updateTeams.sh` on GitHub every 15
minutes, so the posters are gathered without anyone running the script by hand.
It uses the same `TEAMS` list, so fill in the fork URLs first.

To run it right away, open the repository's **Actions** tab → **Sync Team
Posters** → **Run workflow** (optionally with one team folder, e.g. `Team1`).

The action only runs in this central repository, not in the team forks.
