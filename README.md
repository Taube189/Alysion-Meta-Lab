# ALYSION META LAB

An iPhone-first Alysion deck and analysis app, served from the self-contained `index.html`. The existing deck workflows, local decks and `alysion-lab-v1` storage key are preserved.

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

## Catalog coverage

The Data Center reports source coverage for local known cards and the selected pool, broken down by arbitrary set IDs (including empty sets and unresolved membership). Its denominator is the local catalog; the full digital catalog size remains unknown. Counts distinguish a documented digital source, reviewed English effect fields, documented digital pack membership, dated digital image provenance and engine support. Reviewed empty effect fields are distinct from missing data. Text imported without those source fields remains unreviewed.

The card catalog's independent quality filter finds missing sources, effect checks, pack evidence, image provenance and missing/stale retrieval dates (over 30 days). Generated image candidates and physical fallback art do not count as documented digital images. Image provenance is not proof of rendering or permission. No image files or new image URLs are added by the source adapter.

Export the quality report as JSON without deck contents. Digital lookups and snapshot imports retain newer local retrieval dates and reject mixed-game, future-dated or malformed batches before changing cards. Effect text keeps line breaks and its original language.

## Storage recovery

The first v0.7 load saves the exact original payload at `alysion-lab-v1-before-v0.7` before updating it. Import/restore operations save the prior primary payload at `alysion-lab-v1-backup`. If loading or backup fails, the primary payload is preserved and automatic writes are blocked. The Data Center exports original and previous payloads for recovery.

Each browser retains its own decks. GitHub Pages does not add account authentication or cross-device synchronization.

## Analytical scope

**Simulation → Deckvarianten testen** compares two to four active, saved or reference decks against the same draw target. Choose level targets or two disjoint card-ID groups, a fixed seed and an explicit redraw assumption. The app shows seeded paired Monte Carlo results, Wilson intervals and independent exact draw probabilities. Trials run locally in cancellable batches. Decks and workspace storage remain unchanged; export the report to keep its decklists, card metadata, pool, seed and assumptions. Details are in [DRAW_TESTS.md](DRAW_TESTS.md).

The tournament archive now includes 44 published LDCC Swiss pairings, reconciled against all 23 standings records. The event view separates placements from confirmed playoff cuts, computes observed matchup results from pairings only, and filters opponents from the selected archetype's perspective. Imports support additional source-attributed digital events and separate historical physical archives, with strict BO1/BO3, unit and pool identity. Full cut conversion remains unavailable until its field and qualification evidence is complete. Details and the JSON contract are in [TOURNAMENT_IMPORT.md](TOURNAMENT_IMPORT.md).

BO1, BO3, mixed/unknown formats and game/match units stay separate. Historical source snapshots remain dated. Seeded Monte Carlo resamples an external matchup-probability matrix for its exact reference list and pool. It is not a rules-engine duel simulator.

The prioritized roadmap, acceptance criteria and remaining engine, source-ingestion and optimization work are in [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). Full card coverage, documented images, engine-based win rates, automatic deck optimization and a populated historical Japanese archive remain pending.


## Dashboard and published deck library

Home now provides direct routes to decks, cards, tournament evidence, meta analysis, draw tests and backups. Published decks adds the credited Card Nexus source archive, evidence/rank/format/pool filters, original-source details, editable imports, published-code resolution and exact variant comparison exports. See [DECK_LIBRARY.md](DECK_LIBRARY.md) for source licensing, structural checks and remaining limits. New dashboard/library/navigation labels are English; older screens still contain German UI text. Original card effects are not translated.

## Personal preparation

Home adds bilingual personal match plans and a played-match journal. Plans retain exact deck/pool/format snapshots; revisions preserve the original text for linked matches. BO1 and BO3 self-reported match results stay separate by exact list and opponent, with reversible archives and validated backup transfer. Storage migration saves the exact pre-journal payload before adding fields. See [PERSONAL_PREPARATION.md](PERSONAL_PREPARATION.md).
