# ALYSION META LAB development plan

Baseline reviewed on 2026-12-08 at commit a68066aca4a52a54e702ec67bd5148274f44e3a2.

## Original baseline (December 8, 2026)

The app is a self-contained index.html with sets.json, localStorage key alysion-lab-v1, a small card catalog, reference decklists, one archived tournament and an external matchup matrix. BO1 and BO3 filters exist. A draw sampler and an external-probability Monte Carlo model exist. There is no validated duel engine, full catalog ingestion, automated optimizer, or continuous integration. The AGENTS.md mentions update-sets.py and a workflow that are absent from this revision.

The GitHub repository is public. This app stores user decks on each browser, with manual backup transfer. It is a different implementation from the earlier private Sites companion. This milestone adds neither accounts nor a change to hosting/access.

## Priority 1 — Protect the baseline and analytical integrity

- Keep the existing layout, navigation and storage key. Automatically back up the existing payload before upgrade/restore and preserve malformed or incompatible storage for recovery.
- Validate imports atomically. Reject malformed counts and URLs without partially changing decks, cards, sets or analytical records.
- Separate format, unit, evidence type, pool and historical date in records and deduplication. Retain dated external snapshots and explicitly mark missing formats/units.
- Correct the initial card metadata that guesses digital types or overwrites imported fields.
- Gate reference-probability modeling by exact list and pool. Add a reproducible seed and identify it as a probability model built from an external matrix.
- Add native Node regression tests and browser tests in GitHub Actions. Cover storage compatibility, imports, BO1/BO3 separation, arbitrary sets, deck limits and navigation.
- Deliver a tested pull request with changes and remaining limitations.

## Priority 2 — Source-attributed digital catalog and refresh

- Inventory official digital rules, Card Nexus's documented free API and original card data providers. Inspect robots and terms before activating each automated adapter.
- Use a digital identity independent of printed card numbers. Store explicit digital booster memberships, original names/effects, image provenance, source URLs and source date. Missing data stays missing.
- Prefer complete published datasets or an approved catalog endpoint. The Card Nexus search endpoint requires a query and returns at most 20 results, and explicitly does not provide a full catalog. Do not treat query sampling as proof of completeness.
- Refresh permitted sources in bounded requests, validate the entire response, retain previous data on failure and open a reviewable update PR. Keep a dated source report, change summary and content hashes. Scheduled workflows have a manual trigger and read-only defaults.
- Add data quality counters for coverage of effects, digital pack membership, image URLs and engine support. Source-provided future dates or changed layouts are review items.
- Confirm image access separately in real Safari; do not claim remote images passed when browser tests block external requests.

## Priority 3 — Tournament archives and deck variants

- Use event records with region, game, exact pool, BO1/BO3, game/match unit, date, entrants, complete/incomplete field status and source.
- Compute field shares and conversion from actual entrants and explicit cut membership. Display ties and unknown archetypes; separate standings from playoff cuts.
- Compute matchup results only from pairing-level results. Preserve byes/draws and avoid deriving head-to-head rates from player standings.
- Archive Japanese physical-game results under their original region, pool and date. Use them as explicitly labeled historical comparisons for digital forecasts.
- Compare exact deck fingerprints and quantities within eligible cohorts. Strategic effect explanations require digital text and distinguish observed match evidence from hypotheses.

## Priority 4 — Validated rules engine

- Define a deterministic state machine, legal actions, zones, memory, turn order, draw/deck-out, breeding, digivolution, suspension, combat/security, triggered/inherited effects and timing/priority.
- Establish fixtures from official digital rules. Implement and test effects per supported card.
- Report supported cards and effects for every matchup. Refuse simulations with unresolved rules or unsupported cards.
- Add replay logs and deterministic seeds. Validate BO1 games before building BO3 match rules from confirmed tournament policy.

## Priority 5 — Meta simulation, optimization and forecasts

- Run our engine in seeded Monte Carlo experiments with exact deck fingerprints, strategy versions, confidence intervals and published meta weights.
- Show coverage when any opponent is unmapped or unsupported. Do not extrapolate between digital pools.
- Optimize legal candidate lists using reproducible mutations, paired seeds and a separate evaluation sample. Report uncertainty and generalization limits.
- Forecast only documented future pools. Keep historical physical results, external simulation, actual results and our engine experiments separately labeled.
- Release each validated increment as a PR. Merging and production rollout follow repository checks.

## Cost and acceptance

Use static hosting, local computation, public-source snapshots and standard free Actions runners for this public repository. No paid APIs, hosted databases or new subscriptions. Apply timeouts, small scheduled workloads and no secrets in browser code.

A milestone is complete when its normal UI entry points work, prior saved decks survive, relevant tests pass and its PR includes validation and known gaps. A roadmap entry alone is not an implemented feature.

## Implemented increments

- PR #1: guarded workspace upgrades, atomic imports, format/unit provenance, deterministic exact-list probability resampling, initial digital source adapter and Actions.
- Catalog follow-up in PR #1: expand the snapshot from eight to all 66 currently known IDs, while retaining the explicit partial-catalog label. Add local/selected-pool coverage, per-set counts, independent quality filters and an exportable source-quality report. Separate reviewed empty effects from missing text; reject future/mixed digital batches and preserve newer local card records.
- Full catalog discovery, documented digital images and a validated rules engine are still pending. Image candidates are not counted as evidence, and engine support stays zero. Daily source refresh becomes scheduled after the workflow is merged into the default branch; automatic PR creation still depends on repository Actions settings.
- Tournament follow-up in PR #1: add all 44 published LDCC pairings and reconcile every player's W/L record. Introduce validated, persistent event archives with exact game/format/unit/pool/date/source identity, field completeness, explicit playoff qualification and observed pairing-level matchups. Add archetype perspective selection, safe JSON import/export and storage migration backup. Physical archives remain separate; no Japanese tournament results or additional live event ingestion are claimed.
- 2026-12-16: add a local deck draw comparison with two to four variants, common seeded draw positions, level/custom-ID targets, an explicit optional redraw model, exact hypergeometric checks and Wilson sampling intervals. Export complete experimental inputs and results. Batches can be cancelled; altered decks, metadata, pools or targets invalidate results. This measures draw consistency and does not implement duel simulation or meta-weighted deck optimization.


- 2026-12-16: add the requested Home dashboard and a source-attributed published deck library. The reviewed Card Nexus archive contains 613 lists (577 structurally complete); provider rank flags, unknown formats and partial lists stay separate. Add safe editable copies, documented code resolution, exact quantity comparisons and bounded licensed source refresh in Actions. This does not complete the card catalog, English migration, accounts or duel engine.

- 2026-12-16: add personal match plans with separate EN/DE text and immutable revisions, plus a self-reported match journal with frozen deck/pool/format identity, opponent/context grouping, BO1/BO3 separation, reversible archive and atomic import/export. Keep these records outside public tournament results. Add exact pre-upgrade storage backup and persist-before-commit quota protection. Make Home compact and global pool controls English; older analytical/deck screens still need the remaining English migration.

- 2026-12-16 (v0.9): replace the partial 66-card refresh with a reviewed complete Alysion GG reference snapshot: 631 released cards and 106 unreleased entries, original effect channels, explicit digital membership, exact image paths and a three-request validated refresh. Automatically load without replacing decks or newer local sources. Add source coverage reporting, availability/effect filters, pagination, alias-safe lookup and copy limits. Add boss-Digimon covers on Home, active/saved/source decks and a persistent manual active-deck override. Reference completeness remains distinct from independent live-client validation; 435 released cards use labeled paper thumbnails. See CARD_CATALOG.md.
