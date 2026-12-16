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

## Digital card catalog and deck covers

Version 0.9 automatically loads a reviewed Alysion GG reference snapshot: 631 released cards and 106 unreleased entries, checked December 16, 2026. Cards include original English effect channels, digital pack membership, stats, traits and exact published image paths. This covers the complete source reference; the independent live-client total remains unverified. Unreleased entries and paper thumbnail fallbacks stay labeled and separate from the current pool.

Home, active and saved decks, and published source lists now show the defining Digimon as their cover. Automatic selection prefers the deck name over a level-seven tech. Choose another Digimon using **Decks → Deck cover**; this changes only presentation and is preserved in deck backups.

The catalog searches original effects and traits as well as names/IDs, combines independent filters, and paginates at 60 cards. Imports preserve newer local data and personal decks; quota failures cannot report a successful catalog replacement. Details, source limits and checks are in [CARD_CATALOG.md](CARD_CATALOG.md).

```sh
npm run refresh:catalog
```

The three-request catalog refresh checks robots access, validates the complete source response, records source hashes and retains the prior snapshot on failure or disappearance of a released card. The daily/manual Actions workflow proposes card and deck snapshots as a PR and retains an artifact. GitHub's setting allowing Actions to create pull requests must be enabled for automatic PR creation. Standard hosted Ubuntu runners are used; no paid services or API keys are introduced.

Card Nexus remains available for individual lookups. Its search API does not provide a full catalog; the app does not circumvent this. Card text/art are not covered by the deck archive's CC BY 4.0 license.

## Storage recovery

The first v0.7 load saves the exact original payload at `alysion-lab-v1-before-v0.7` before updating it. Import/restore operations save the prior primary payload at `alysion-lab-v1-backup`. If loading or backup fails, the primary payload is preserved and automatic writes are blocked. The Data Center exports original and previous payloads for recovery.

Each browser retains its own decks. GitHub Pages does not add account authentication or cross-device synchronization.

## Analytical scope

**Simulation → Deckvarianten testen** compares two to four active, saved or reference decks against the same draw target. Choose level targets or two disjoint card-ID groups, a fixed seed and an explicit redraw assumption. The app shows seeded paired Monte Carlo results, Wilson intervals and independent exact draw probabilities. Trials run locally in cancellable batches. Decks and workspace storage remain unchanged; export the report to keep its decklists, card metadata, pool, seed and assumptions. Details are in [DRAW_TESTS.md](DRAW_TESTS.md).

The tournament archive now includes 44 published LDCC Swiss pairings, reconciled against all 23 standings records. The event view separates placements from confirmed playoff cuts, computes observed matchup results from pairings only, and filters opponents from the selected archetype's perspective. Imports support additional source-attributed digital events and separate historical physical archives, with strict BO1/BO3, unit and pool identity. Full cut conversion remains unavailable until its field and qualification evidence is complete. Details and the JSON contract are in [TOURNAMENT_IMPORT.md](TOURNAMENT_IMPORT.md).

BO1, BO3, mixed/unknown formats and game/match units stay separate. Historical source snapshots remain dated. Seeded Monte Carlo resamples an external matchup-probability matrix for its exact reference list and pool. It is not a rules-engine duel simulator.

The prioritized roadmap, acceptance criteria and remaining engine, source-ingestion and optimization work are in [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). Independent live-client completeness, digital-specific art for all cards, engine-based win rates, automatic deck optimization and a populated historical Japanese archive remain pending.


## Dashboard and published deck library

Home now provides direct routes to decks, cards, tournament evidence, meta analysis, draw tests and backups. Published decks adds the credited Card Nexus source archive, evidence/rank/format/pool filters, original-source details, editable imports, published-code resolution and exact variant comparison exports. See [DECK_LIBRARY.md](DECK_LIBRARY.md) for source licensing, structural checks and remaining limits. New dashboard/library/navigation labels are English; older screens still contain German UI text. Original card effects are not translated.

## Personal preparation

Home adds bilingual personal match plans and a played-match journal. Plans retain exact deck/pool/format snapshots; revisions preserve the original text for linked matches. BO1 and BO3 self-reported match results stay separate by exact list and opponent, with reversible archives and validated backup transfer. Storage migration saves the exact pre-journal payload before adding fields. See [PERSONAL_PREPARATION.md](PERSONAL_PREPARATION.md).
