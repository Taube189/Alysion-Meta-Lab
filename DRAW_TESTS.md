# Reproducible deck draw tests

Open **Simulation → Deckvarianten testen**. Select two to four variants from the active deck, saved decks and reference lists. The first selected entry in the displayed list is the comparison baseline. Candidate decks are copied for computation; the app does not edit their lists.

Choose a target:

- At least one level-3 Digimon.
- At least one level-3 and one level-4 Digimon.
- At least one level-3, level-4 and level-5 Digimon.
- Two custom groups of main-deck card IDs with minimum quantities. Both groups must be satisfied. Alternatives within a group are pooled; groups may not overlap, including normalized aliases. IDs are separated by spaces, commas or semicolons. Known cards absent from a candidate contribute zero copies.

The structural check requires 50 known main-deck cards, zero to five Digi-Eggs, at most four copies per ID and the selected pool/starter setting. Unknown types, unresolved Digimon levels, contradictory Tamer/Option levels, explicit physical-game records and out-of-pool cards block a comparison. This is not a complete restriction or game-legality check. The local card metadata determines the classification and is included in exports.

## Sampling and exact values

The main deck is sorted by normalized card ID and expanded to 50 slots. Digi-Eggs do not occupy main-deck slots. Each trial uses a seeded partial Fisher–Yates shuffle to select distinct positions without replacement. All candidates use the same positions. A second independent position sample is generated every trial, including when not needed, preserving the initial-sample sequence across redraw settings.

The optional redraw assumption returns the entire failed hand to the deck, reshuffles it and draws once more only when the chosen target was missed. It is an experimental assumption, not a claim about the official digital mulligan rule. Hand sizes above five are additional draw scenarios. Card effects, resource costs, evolution legality, security, opponents and play sequences are outside this model; cards drawn together are not automatically playable.

Disjoint target groups allow an independent exact calculation: sum the multivariate hypergeometric terms over all group counts meeting their minimums. If a single hand succeeds with probability p, the selected full-hand redraw assumption succeeds with probability 1 − (1 − p)². These exact values are determined by the list, metadata and assumptions, without Monte Carlo estimation.

The empirical success count is a target-hit count, not a game win count. Its nominal 95% Wilson interval describes sampling uncertainty under the chosen draw model. It does not cover uncertainty in metadata, strategic choices, game rules or future metagames.

## Comparing variants

The report includes the empirical and exact differences from the first candidate in percentage points. It also counts trial pairs where only the candidate succeeded, only the baseline succeeded, and their total disagreements. Common random positions preserve each candidate's correct marginal distribution, but do not guarantee variance reduction for every list change. No deck is ranked by inferred competitive win rate.

Two identical lists must produce identical paired outcomes. Reordering candidates preserves their individual sampled hit counts and reverses the paired difference where appropriate. Changing the pool, list, target, card metadata or other test settings invalidates a prior result. Computation yields every 500 trials and can be cancelled; leaving the comparison screen also ends an unfinished run.

## Storage and export

The JSON report contains `schema`, `algorithm: draw-comparison-v1`, `scope: draw-only`, creation time, pool and set provenance, starter setting, validated configuration, exact decklist fingerprints, per-card input metadata, counts, estimates, intervals, exact probabilities, redraw counts and paired differences.

Reports remain in memory during the current page session. Use **Versuch und Ergebnisse exportieren** to keep one. The browser does not upload the report, decklists or card metadata. Existing browser workspace storage and saved decks remain unchanged by a test. There is no cloud synchronization of personal decks or experiments.

## Verification

Regression tests compare exact results with independently written complement/inclusion–exclusion formulas and threshold cases. They check repeated seeds, reordered/identical candidates, redraw monotonicity, absent targets, egg separation, invalid inputs, Wilson boundary behavior, bounded generator progress and stale-result rejection. Browser tests exercise the normal UI, saved variants, text-field focus, custom goals, cancellation, navigation, JSON export and 320/390/1440px layouts in Chromium and WebKit.
