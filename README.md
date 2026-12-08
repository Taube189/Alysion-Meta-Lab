# ALYSION META LAB

An iPhone-first Alysion deck and analysis app, served from the self-contained `index.html`. The current German UI, local decks and `alysion-lab-v1` storage key are preserved.

## Checks

Requires Node.js 22 or newer.

```sh
npm ci
npm run check
npm test
npx playwright install chromium
npm run test:browser
```

Unit regressions use mocked storage, DOM and network. Browser tests exercise the normal UI with external images/network blocked. Chromium and Playwright WebKit run in Actions. Real iPhone Safari and live image rendering require a separate check.

## Digital card updates

The Data Center can resolve an individual card from the documented free Card Nexus API or load the committed partial `card-snapshot.json`. These imports back up the existing browser state before replacing fields. Main, inherited and security effects keep their original English wording and source attribution. Provider ID aliases are matched without renaming saved deck keys.

```sh
npm run check:sources
node scripts/refresh-cards.mjs --limit 8
```

The script verifies Card Nexus robots access, observes the no-key rate limit and validates all requested cards before replacing the snapshot. Its source report includes response hashes. A network or parsing failure retains the previous file. This is a rotating refresh of known IDs, not complete catalog discovery. API details and terms are at [Card Nexus](https://cardnexus.app/developers) and [DigimonCard.io](https://digimoncard.io/api-documentation). The latter prohibits hotlinking its images; this adapter adds no hosted image links.

The daily/manual Actions workflow proposes changes as a PR and retains an artifact. GitHub's setting allowing Actions to create pull requests must be enabled for automatic PR creation. Standard hosted Ubuntu runners are used; no paid services or API keys are introduced.

## Storage recovery

The first v0.7 load saves the exact original payload at `alysion-lab-v1-before-v0.7` before updating it. Import/restore operations save the prior primary payload at `alysion-lab-v1-backup`. If loading or backup fails, the primary payload is preserved and automatic writes are blocked. The Data Center exports original and previous payloads for recovery.

Each browser retains its own decks. GitHub Pages does not add account authentication or cross-device synchronization.

## Analytical scope

BO1, BO3, mixed/unknown formats and game/match units stay separate. Historical source snapshots remain dated. Seeded Monte Carlo resamples an external matchup-probability matrix for its exact reference list and pool. It is not a rules-engine duel simulator.

The prioritized roadmap, acceptance criteria and remaining engine, tournament and optimization work are in [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). Card effects and images are incomplete; engine-based win rates and automatic deck optimization remain pending.

